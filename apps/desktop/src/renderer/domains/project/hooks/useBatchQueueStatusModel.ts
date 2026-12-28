import type { BatchProject, BatchTask } from "@shared/store/atoms";
import { batchQueuedTaskIdsAtom, confirmDialogAtom, openSessionFnRef } from "@shared/store/atoms";
import type { BatchQueueStatusViewProps, BatchQueueTaskItemView } from "@aperta-org/theme-ui/project";
import type { TFunction } from "i18next";
import { useAtomValue, useSetAtom } from "jotai";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useBatchTasks } from "../../batch-tasks/hooks/useBatchTasks";

type ProjectT = TFunction<"project">;

function statusLabel(status: BatchTask["status"], hasSession: boolean, t: ProjectT): string {
	switch (status) {
		case "pending":
			return hasSession ? t("batchQueue.statusWaiting") : t("batchQueue.statusNotStarted");
		case "running":
			return t("batchQueue.statusRunning");
		case "completed":
			return t("batchQueue.statusCompleted");
		case "failed":
			return t("batchQueue.statusFailed");
		case "paused":
			return t("batchQueue.statusPaused");
	}
}

function relativeTime(timestamp: number, t: ProjectT): string {
	const minutes = Math.floor((Date.now() - timestamp) / 60_000);
	if (minutes < 1) return t("batchQueue.justNow");
	if (minutes < 60) return t("batchQueue.minutesAgo", { n: minutes });
	const hours = Math.floor(minutes / 60);
	if (hours < 24) return t("batchQueue.hoursAgo", { n: hours });
	const days = Math.floor(hours / 24);
	if (days < 7) return t("batchQueue.daysAgo", { n: days });
	return t("batchQueue.weeksAgo", { n: Math.floor(days / 7) });
}

function truncateError(error: string, maxLength: number = 60): string {
	if (error.length <= maxLength) return error;
	return `${error.slice(0, maxLength)}...`;
}

export function useBatchQueueStatusModel(project: BatchProject): BatchQueueStatusViewProps {
	const { t } = useTranslation("project");
	const { t: tc } = useTranslation("common");
	const setConfirm = useSetAtom(confirmDialogAtom);
	const { runTask, retryTask, stopTask, batchStart, batchStop, batchReset } = useBatchTasks();
	const [searchQuery, setSearchQuery] = useState("");
	const normalizedQuery = searchQuery.trim().toLowerCase();
	const queuedTaskIds = useAtomValue(batchQueuedTaskIdsAtom);
	const tasks = project.tasks;
	const cancelLabel = tc("actions.cancel");

	const filteredTasks = useMemo(
		() =>
			(normalizedQuery ? tasks.filter((task) => task.name.toLowerCase().includes(normalizedQuery)) : tasks).map(
				(task): BatchQueueTaskItemView => {
					const isQueued = queuedTaskIds.has(task.id);
					const hasSession = Boolean(task.sessionId);
					return {
						id: task.id,
						name: task.name,
						status: task.status,
						statusLabel: isQueued ? t("batchQueue.statusWaiting") : statusLabel(task.status, hasSession, t),
						timeLabel: task.sessionId ? relativeTime(task.updatedAt, t) : null,
						error: task.error ?? null,
						truncatedError: task.error ? truncateError(task.error) : null,
						hasSessionPath: Boolean(task.sessionPath),
						isQueued,
					};
				},
			),
		[normalizedQuery, queuedTaskIds, t, tasks],
	);

	const total = tasks.length;
	const completed = tasks.filter((task) => task.status === "completed").length;
	const running = tasks.filter((task) => task.status === "running").length;
	const failed = tasks.filter((task) => task.status === "failed").length;
	const neverExecuted = tasks.filter((task) => task.status === "pending" && !task.sessionId).length;
	const nonCompleted = total - completed;
	const progress = total > 0 ? Math.round((completed / total) * 100) : 0;
	const hasQueued = tasks.some((task) => queuedTaskIds.has(task.id));
	const isBatchActive = running > 0 || hasQueued;

	const taskById = useMemo(() => new Map(tasks.map((task) => [task.id, task])), [tasks]);

	return {
		completed,
		failed,
		filteredTasks,
		isBatchActive,
		labels: {
			progressTitle: t("batchQueue.progressTitle"),
			progressFraction: t("batchQueue.progressFraction", { completed, total }),
			running: t("batchQueue.statusRunning"),
			completed: t("batchQueue.statusCompleted"),
			failed: t("batchQueue.statusFailed"),
			neverExecuted: t("batchQueue.statusNotStarted"),
			stop: t("batchQueue.stop"),
			start: t("batchQueue.start", { n: neverExecuted }),
			reset: t("batchQueue.reset"),
			queueTitle: t("batchQueue.queueTitle"),
			matchCount: t("batchQueue.matchCount", { matched: filteredTasks.length, total: tasks.length }),
			searchPlaceholder: t("batchQueue.searchPlaceholder"),
			clearSearch: t("batchQueue.clearSearch"),
			noMatch: t("batchQueue.noMatch", { query: searchQuery }),
			noTasks: t("batchQueue.noTasks"),
			goToSession: t("batchQueue.goToSession"),
			cancelQueued: t("batchQueue.cancelQueued"),
			run: t("batchQueue.run"),
			retry: t("batchQueue.retry"),
			rerun: t("batchQueue.rerun"),
		},
		neverExecuted,
		progress,
		running,
		searchQuery,
		total,
		onBatchStart: () => {
			if (neverExecuted === 0) return;
			setConfirm({
				title: t("batchQueue.startConfirmTitle"),
				message: t("batchQueue.startConfirmMessage", { n: neverExecuted }),
				confirmLabel: t("batchQueue.startAction"),
				onConfirm: async () => {
					await batchStart(project.id);
				},
			});
		},
		onBatchStop: () => {
			if (nonCompleted === 0) return;
			setConfirm({
				title: t("batchQueue.stopConfirmTitle"),
				message: [
					t("batchQueue.stopConfirmMessage", { running, kept: nonCompleted }),
					"",
					t("batchQueue.stopConfirmKept"),
					t("batchQueue.stopConfirmIrreversible"),
				].join("\n"),
				confirmLabel: t("batchQueue.stop"),
				cancelLabel,
				variant: "danger",
				onConfirm: async () => {
					await batchStop(project.id);
				},
			});
		},
		onBatchReset: () => {
			setConfirm({
				title: t("batchQueue.resetConfirmTitle"),
				message: t("batchQueue.resetConfirmMessage", { n: total }),
				confirmLabel: t("batchQueue.reset"),
				cancelLabel,
				variant: "danger",
				onConfirm: async () => {
					await batchReset(project.id);
				},
			});
		},
		onCancelQueued: (taskId) => {
			void stopTask(project.id, taskId);
		},
		onClearSearch: () => setSearchQuery(""),
		onGoToSession: (taskId) => {
			const task = taskById.get(taskId);
			if (task?.sessionPath && openSessionFnRef.current) {
				void openSessionFnRef.current(task.cwd, task.sessionPath, task.executionMode);
			}
		},
		onRetry: (taskId) => {
			const task = taskById.get(taskId);
			if (!task) return;
			const isCompleted = task.status === "completed";
			setConfirm({
				title: isCompleted
					? t("batchQueue.rerunConfirmTitle", { name: task.name })
					: t("batchQueue.retryConfirmTitle", { name: task.name }),
				message: isCompleted ? t("batchQueue.rerunConfirmMessage") : t("batchQueue.retryConfirmMessage"),
				confirmLabel: isCompleted ? t("batchQueue.rerun") : t("batchQueue.retry"),
				cancelLabel,
				variant: isCompleted ? undefined : "danger",
				onConfirm: async () => {
					await retryTask(project.id, task.id);
				},
			});
		},
		onRun: (taskId) => {
			void runTask(project.id, taskId);
		},
		onSearchChange: setSearchQuery,
	};
}
