// @vitest-environment jsdom
import type { BatchProject, BatchTask } from "@shared/store/atoms";
import { batchQueuedTaskIdsAtom, confirmDialogAtom } from "@shared/store/atoms";
import { act, renderHook } from "@testing-library/react";
import i18next from "i18next";
import { createStore, Provider } from "jotai";
import type { ReactNode } from "react";
import { I18nextProvider } from "react-i18next";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { resources } from "../../../../shared/i18n/resources";
import { useBatchQueueStatusModel } from "./useBatchQueueStatusModel";

const batchActions = {
	batchReset: vi.fn(),
	batchStart: vi.fn(),
	batchStop: vi.fn(),
	retryTask: vi.fn(),
	runTask: vi.fn(),
	stopTask: vi.fn(),
};

vi.mock("../../batch-tasks/hooks/useBatchTasks", () => ({ useBatchTasks: () => batchActions }));

const i18n = i18next.createInstance();
const NOW = Date.now();
let store: ReturnType<typeof createStore>;

const wrapper = ({ children }: { children: ReactNode }) => (
	<Provider store={store}>
		<I18nextProvider i18n={i18n}>{children}</I18nextProvider>
	</Provider>
);

function makeTask(id: string, status: BatchTask["status"], extra: Partial<BatchTask> = {}): BatchTask {
	return {
		id,
		name: `task-${id}`,
		cwd: "/p",
		sourcePath: `/p/${id}`,
		status,
		createdAt: 1,
		updatedAt: NOW - 45 * 60_000,
		...extra,
	};
}

const mix = [
	makeTask("a", "pending"),
	makeTask("b", "running", { sessionId: "s-b" }),
	makeTask("c", "completed", { sessionId: "s-c", sessionPath: "/p/c.jsonl" }),
	makeTask("d", "failed", { sessionId: "s-d", error: "boom".repeat(30) }),
	makeTask("e", "paused", { sessionId: "s-e" }),
];

function renderModel(tasks: BatchTask[] = mix) {
	store.set(batchQueuedTaskIdsAtom, new Set(["b"]));
	const project: BatchProject = {
		id: "/p",
		name: "p",
		prompt: "",
		concurrency: 2,
		tasks,
		createdAt: 1,
		updatedAt: 1,
	};
	return renderHook(() => useBatchQueueStatusModel(project), { wrapper });
}

describe("batch queue status model", () => {
	beforeEach(async () => {
		vi.clearAllMocks();
		store = createStore();
		await i18n.init({ resources, lng: "en", interpolation: { escapeValue: false } });
	});

	it("renders the queue view model from the English catalog", () => {
		const { result } = renderModel();

		expect(result.current.labels).toMatchObject({
			progressTitle: "Execution progress",
			progressFraction: "1 of 5 tasks done",
			running: "Running",
			neverExecuted: "Not started",
			start: "Start (1)",
			queueTitle: "Task queue",
			matchCount: "5/5 match",
			searchPlaceholder: "Search task titles…",
			goToSession: "Open session",
			cancelQueued: "Cancel queued",
			rerun: "Run again",
		});
		expect(result.current.filteredTasks.map((item) => item.statusLabel)).toEqual([
			"Not started",
			"Waiting",
			"Completed",
			"Failed",
			"Paused",
		]);
		expect(result.current.filteredTasks.map((item) => item.timeLabel)).toEqual([
			null,
			"45 min ago",
			"45 min ago",
			"45 min ago",
			"45 min ago",
		]);
		expect(result.current.filteredTasks[3].truncatedError).toHaveLength(63);
	});

	// 队列视图此前整块写死中文；缺键会让 i18next 回吐 key，写死会让界面出现中文，两种都要拦下。
	it("leaks no untranslated text or missing catalog keys", () => {
		const { result } = renderModel();
		const serialized = JSON.stringify(result.current, (_key, value) =>
			typeof value === "function" ? "[fn]" : value,
		);
		expect(serialized).not.toMatch(/[\u3000-\u303f\u3400-\u9fff\uf900-\ufaff\uff00-\uffef]/);
		expect(serialized).not.toContain("batchQueue.");

		act(() => result.current.onSearchChange("task-d"));
		expect(result.current.labels.noMatch).toBe("No tasks match “task-d”");
		expect(result.current.labels.matchCount).toBe("1/5 match");
	});

	it("asks before stopping, and the confirmed action still reaches the batch service", async () => {
		const { result } = renderModel();
		act(() => result.current.onBatchStop());

		const dialog = store.get(confirmDialogAtom);
		expect(dialog).not.toBeNull();
		expect(dialog?.title).toBe("Stop and reset tasks?");
		expect(dialog?.message.split("\n")).toEqual([
			"Interrupts every running task (1), and clears the session, artifacts and status of every task except “Completed” (4), resetting them to “Not started”.",
			"",
			"Kept: session, artifacts and status of completed tasks.",
			"Completed tasks are kept; this cannot be undone.",
		]);
		expect(dialog).toMatchObject({ confirmLabel: "Stop", cancelLabel: "Cancel", variant: "danger" });

		await act(async () => {
			await dialog?.onConfirm(false);
		});
		expect(batchActions.batchStop).toHaveBeenCalledWith("/p");
	});

	it("keeps the start, reset and retry dialogs on the same catalog", async () => {
		const { result } = renderModel();

		act(() => result.current.onBatchStart());
		expect(store.get(confirmDialogAtom)).toMatchObject({
			title: "Start pending tasks?",
			message: "Runs the 1 “Not started” tasks in order, up to the concurrency limit. Continue?",
			confirmLabel: "Start",
		});

		act(() => result.current.onBatchReset());
		expect(store.get(confirmDialogAtom)).toMatchObject({
			title: "Reset all tasks?",
			message:
				"Deletes the sessions and files of every task, completed ones included, then runs all 5 tasks again. This cannot be undone. Continue?",
			confirmLabel: "Reset",
			cancelLabel: "Cancel",
		});

		act(() => result.current.onRetry("c"));
		expect(store.get(confirmDialogAtom)).toMatchObject({
			title: "Run task “task-c” again?",
			confirmLabel: "Run again",
			variant: undefined,
		});

		act(() => result.current.onRetry("d"));
		const retry = store.get(confirmDialogAtom);
		expect(retry?.title).toBe("Retry task “task-d”?");
		expect(retry?.message).toBe(
			"Deletes this task's session and files, then runs it again. This cannot be undone. Continue?",
		);
		await act(async () => {
			await retry?.onConfirm(false);
		});
		expect(batchActions.retryTask).toHaveBeenCalledWith("/p", "d");

		act(() => result.current.onRun("a"));
		expect(batchActions.runTask).toHaveBeenCalledWith("/p", "a");
		act(() => result.current.onCancelQueued("b"));
		expect(batchActions.stopTask).toHaveBeenCalledWith("/p", "b");
	});

	it("offers nothing to start once every task has run", () => {
		const { result } = renderModel([makeTask("c", "completed", { sessionId: "s" })]);
		act(() => result.current.onBatchStart());
		expect(store.get(confirmDialogAtom)).toBeNull();
		expect(batchActions.batchStart).not.toHaveBeenCalled();
	});
});
