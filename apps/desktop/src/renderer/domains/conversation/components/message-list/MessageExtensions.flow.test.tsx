// @vitest-environment jsdom
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { createConversationUserMessage } from "@shared/conversation";
import { RendererMarkdownScope } from "@shared/components/RendererMarkdownScope";
import {
	activeSessionAtom,
	activeSessionStreamingAtom,
	appshotAttachmentAtom,
	chatMessagesAtom,
	confirmDialogAtom,
	inputValueAtom,
	isConversationBusyAtom,
	mentionedFilesAtom,
	openSessionFnRef,
	pendingMessageEditAtom,
	pendingSessionCreationAtom,
	pendingSessionOpenAtom,
} from "@shared/store/atoms";
import { getDefaultStore } from "jotai";
import { assignSpace, spaceOf, spacesAtom } from "@shared/store/spaces";
import { toastsAtom } from "@shared/store/toast-atoms";
import { initI18n } from "@shared/i18n";
import { type ReactNode, useMemo } from "react";
import { beforeEach, afterEach, describe, expect, it, vi } from "vitest";
import { createConversationFeed, ConversationFeedContext } from "../../conversation-view/feed";
import { ConversationMessageScope } from "../../conversation-view/message-scope";
import { sessionUserMessageCommands } from "../../session-conversation/session-user-message-commands";
import { SessionUserMessage } from "../../session-conversation/SessionUserMessage";
import { MessageItem } from "./MessageItem";

const markdown = {
	theme: "light" as const,
	labels: { copy: "Copy", copied: "Copied" },
	getFileIconClass: () => "",
	onOpenFile: () => undefined,
	onOpenUrl: () => undefined,
};
const store = getDefaultStore();
const session = { cwd: "C:/repo", sessionPath: "C:/a.jsonl", runtimeId: "runtime-a" };
const message = createConversationUserMessage({ id: "user", entryId: "entry-a", text: "Original message" });
const forkSession = vi.fn(async () => ({ path: "C:/fork.jsonl" }));
const deleteMessage = vi.fn(async () => undefined);
const getFullHistory = vi.fn(async () => []);
const openSession = vi.fn(async () => undefined);

function Scope({ children }: { children: ReactNode }) {
	return <RendererMarkdownScope value={markdown}>{children}</RendererMarkdownScope>;
}

/** The session's user message template inside the active session's feed, as the session view mounts it. */
function SessionUserRow({ abort, isLastUserMessage = true }: { abort?: () => void; isLastUserMessage?: boolean }) {
	const feed = useMemo(
		() =>
			createConversationFeed({
				key: session.sessionPath,
				items: chatMessagesAtom,
				streaming: isConversationBusyAtom,
				workspace: { id: session.cwd, cwd: session.cwd, runtimeIds: [session.runtimeId] },
				capabilities: { userMessageCommands: sessionUserMessageCommands, ...(abort ? { abort } : {}) },
			}),
		[abort],
	);
	return (
		<ConversationFeedContext.Provider value={feed}>
			<ConversationMessageScope row={{ message, index: 0, isTail: isLastUserMessage, isLastUserMessage }}>
				<SessionUserMessage />
			</ConversationMessageScope>
		</ConversationFeedContext.Provider>
	);
}

beforeEach(() => {
	initI18n();
	vi.stubGlobal(
		"ResizeObserver",
		class {
			observe() {}
			disconnect() {}
		},
	);
	Object.defineProperty(window, "vetta", {
		configurable: true,
		value: {
			skills: { list: async () => [], onChanged: () => () => undefined },
			abilities: { listOpenMarketplaces: async () => ({ abilities: [] }) },
			clipboard: { writeUserMessage: async () => undefined },
			session: { forkSession, deleteMessage, getFullHistory },
		},
	});
	forkSession.mockClear();
	deleteMessage.mockClear();
	getFullHistory.mockClear();
	openSession.mockClear();
	store.set(activeSessionAtom, session);
	store.set(activeSessionStreamingAtom, false);
	store.set(pendingSessionCreationAtom, null);
	store.set(pendingSessionOpenAtom, null);
	store.set(inputValueAtom, "");
	store.set(mentionedFilesAtom, []);
	store.set(appshotAttachmentAtom, null);
	store.set(pendingMessageEditAtom, null);
	store.set(confirmDialogAtom, null);
	store.set(toastsAtom, []);
	store.set(chatMessagesAtom, [message]);
	openSessionFnRef.current = openSession;
});
afterEach(() => {
	vi.unstubAllGlobals();
	openSessionFnRef.current = null;
});

describe("message extension workflows", () => {
	it("confirms a streaming fork against the old runtime without aborting or clearing the new composer", async () => {
		let onStopped: ((payload: { sessionId: string; running: boolean }) => void) | undefined;
		const abort = vi.fn(async (runtimeId: string) => onStopped?.({ sessionId: runtimeId, running: false }));
		Object.assign(window.vetta.session, {
			abort,
			onRunningChanged: (listener: typeof onStopped) => {
				onStopped = listener;
				return () => {
					onStopped = undefined;
				};
			},
		});
		const onAbortEdit = vi.fn();
		store.set(activeSessionStreamingAtom, true);
		const view = render(
			<Scope>
				<SessionUserRow abort={onAbortEdit} />
			</Scope>,
		);
		fireEvent.click(screen.getByRole("button", { name: "Fork to new session" }));
		const confirmation = store.get(confirmDialogAtom);
		expect(confirmation).not.toBeNull();
		act(() => {
			store.set(activeSessionAtom, { ...session, runtimeId: "runtime-b", sessionPath: "C:/b.jsonl" });
			store.set(inputValueAtom, "New draft");
			store.set(pendingMessageEditAtom, { entryId: "entry-b", mode: "replace" });
		});
		view.unmount();
		await act(async () => {
			await confirmation?.onConfirm(false);
		});
		await waitFor(() => expect(forkSession).toHaveBeenCalledWith("runtime-a", "entry-a"));
		expect(abort).toHaveBeenCalledWith("runtime-a");
		expect(onAbortEdit).not.toHaveBeenCalled();
		expect(openSession).not.toHaveBeenCalled();
		expect(store.get(inputValueAtom)).toBe("New draft");
		expect(store.get(pendingMessageEditAtom)).toEqual({ entryId: "entry-b", mode: "replace" });
	});

	it("stages an edit without changing history, then forks through the session extension", async () => {
		render(
			<Scope>
				<SessionUserRow />
			</Scope>,
		);
		fireEvent.click(screen.getByRole("button", { name: "Edit" }));
		await waitFor(() => expect(store.get(inputValueAtom)).toBe("Original message"));
		expect(store.get(pendingMessageEditAtom)).toEqual({ entryId: "entry-a", mode: "replace" });
		expect(store.get(chatMessagesAtom)).toEqual([message]);
		fireEvent.click(screen.getByRole("button", { name: "Fork to new session" }));
		await waitFor(() => expect(openSession).toHaveBeenCalledWith("C:/repo", "C:/fork.jsonl"));
		expect(forkSession).toHaveBeenCalledWith("runtime-a", "entry-a");
	});

	it("edits an earlier message as a new branch without touching history until send", async () => {
		render(
			<Scope>
				<SessionUserRow isLastUserMessage={false} />
			</Scope>,
		);
		const editButton = screen.getByRole("button", { name: "Edit" });
		fireEvent.click(editButton);
		await waitFor(() => expect(store.get(inputValueAtom)).toBe("Original message"));
		expect(store.get(pendingMessageEditAtom)).toEqual({ entryId: "entry-a", mode: "branch" });
		expect(store.get(chatMessagesAtom)).toEqual([message]);
		await waitFor(() =>
			expect(editButton.getAttribute("title")).toBe(
				"Editing an earlier message — send to answer again from here; the later conversation stays as another version",
			),
		);
	});

	it("read-only composition exposes content and copy but no session mutations", () => {
		render(
			<Scope>
				<MessageItem message={message} isStreaming={false} isTailMessage />
			</Scope>,
		);
		expect(screen.getByText("Original message")).toBeTruthy();
		expect(screen.queryByRole("button", { name: "Edit" })).toBeNull();
		expect(screen.queryByRole("button", { name: "Fork to new session" })).toBeNull();
		expect(forkSession).not.toHaveBeenCalled();
	});

	it("binds confirmed deletion to the original session without replacing the newly opened transcript", async () => {
		const view = render(
			<Scope>
				<SessionUserRow />
			</Scope>,
		);
		fireEvent.contextMenu(screen.getByText("Original message"));
		fireEvent.click(screen.getByRole("button", { name: "Delete" }));
		const confirmation = store.get(confirmDialogAtom);
		expect(confirmation).not.toBeNull();
		const other = createConversationUserMessage({ id: "other", text: "Other session" });
		act(() => {
			store.set(activeSessionAtom, { ...session, runtimeId: "runtime-b", sessionPath: "C:/b.jsonl" });
			store.set(chatMessagesAtom, [other]);
		});
		view.unmount();
		await act(async () => {
			await confirmation?.onConfirm(false);
		});
		await waitFor(() => expect(deleteMessage).toHaveBeenCalledWith("runtime-a", "entry-a"));
		expect(store.get(chatMessagesAtom)).toEqual([other]);
	});

	it("waits for abort IPC to settle even when onRunningChanged(false) arrives earlier", async () => {
		const timeline: string[] = [];
		let onStopped: ((payload: { sessionId: string; running: boolean }) => void) | undefined;
		let finishAbort!: () => void;
		const abort = (runtimeId: string) =>
			new Promise<void>((resolve) => {
				timeline.push(`abort:start:${runtimeId}`);
				onStopped?.({ sessionId: runtimeId, running: false });
				finishAbort = () => {
					timeline.push(`abort:done:${runtimeId}`);
					resolve();
				};
			});
		const opened: Array<{ cwd: string; path?: string }> = [];
		openSessionFnRef.current = async (cwd, path) => {
			opened.push({ cwd, path });
		};
		Object.assign(window.vetta.session, {
			abort,
			forkSession: async (runtimeId: string, entryId: string) => {
				timeline.push(`fork:${runtimeId}:${entryId}`);
				return { path: "C:/fork.jsonl" };
			},
			onRunningChanged: (listener: typeof onStopped) => {
				onStopped = listener;
				return () => {
					onStopped = undefined;
				};
			},
		});
		store.set(activeSessionStreamingAtom, true);
		render(
			<Scope>
				<SessionUserRow />
			</Scope>,
		);
		fireEvent.click(screen.getByRole("button", { name: "Fork to new session" }));
		const confirmation = store.get(confirmDialogAtom);
		expect(confirmation).not.toBeNull();
		act(() => {
			void confirmation?.onConfirm(false);
		});
		await waitFor(() => expect(timeline).toEqual(["abort:start:runtime-a"]));
		await Promise.resolve();
		expect(timeline).toEqual(["abort:start:runtime-a"]);

		await act(async () => {
			finishAbort();
		});
		await waitFor(() => expect(opened).toEqual([{ cwd: "C:/repo", path: "C:/fork.jsonl" }]));
		expect(timeline).toEqual(["abort:start:runtime-a", "abort:done:runtime-a", "fork:runtime-a:entry-a"]);
	});

	it("preserves the source conversation's non-main Space when opening a fork", async () => {
		const initial = store.get(spacesAtom);
		const withSpace = {
			...initial,
			spaces: [
				...initial.spaces,
				{ id: "space-work", name: "Work", icon: { kind: "solar" as const, value: "folder" as const } },
			],
		};
		const withSource = assignSpace(withSpace, { kind: "conversation", key: session.sessionPath }, "space-work");
		store.set(spacesAtom, withSource);
		const opened: Array<{ cwd: string; path?: string }> = [];
		openSessionFnRef.current = async (cwd, path) => {
			opened.push({ cwd, path });
		};

		render(
			<Scope>
				<SessionUserRow />
			</Scope>,
		);
		fireEvent.click(screen.getByRole("button", { name: "Fork to new session" }));
		await waitFor(() => expect(opened).toEqual([{ cwd: "C:/repo", path: "C:/fork.jsonl" }]));

		expect(spaceOf(store.get(spacesAtom), { kind: "conversation", key: "C:/fork.jsonl" })).toBe("space-work");
		store.set(spacesAtom, initial);
	});

	it("surfaces an error toast when forking fails instead of failing silently", async () => {
		const opened: Array<{ cwd: string; path?: string }> = [];
		openSessionFnRef.current = async (cwd, path) => {
			opened.push({ cwd, path });
		};
		forkSession.mockRejectedValueOnce(new Error("Entry missing"));
		render(
			<Scope>
				<SessionUserRow />
			</Scope>,
		);
		fireEvent.click(screen.getByRole("button", { name: "Fork to new session" }));

		await waitFor(() =>
			expect(store.get(toastsAtom)).toContainEqual(
				expect.objectContaining({ variant: "error", message: "Failed to fork session. Please try again." }),
			),
		);
		expect(opened).toEqual([]);
	});

	it("keeps a created fork and reports only the failure to open it", async () => {
		openSessionFnRef.current = async () => {
			throw new Error("open failed");
		};
		render(
			<Scope>
				<SessionUserRow />
			</Scope>,
		);
		fireEvent.click(screen.getByRole("button", { name: "Fork to new session" }));

		await waitFor(() =>
			expect(store.get(toastsAtom)).toContainEqual(
				expect.objectContaining({ variant: "error", message: "The fork was created, but it could not be opened." }),
			),
		);
		expect(store.get(toastsAtom)).not.toContainEqual(
			expect.objectContaining({ message: "Failed to fork session. Please try again." }),
		);
	});

	it("surfaces an error toast when deleting a message fails", async () => {
		deleteMessage.mockRejectedValueOnce(new Error("delete failed"));
		render(
			<Scope>
				<SessionUserRow />
			</Scope>,
		);
		fireEvent.contextMenu(screen.getByText("Original message"));
		fireEvent.click(screen.getByRole("button", { name: "Delete" }));
		const confirmation = store.get(confirmDialogAtom);
		expect(confirmation).not.toBeNull();
		await act(async () => {
			await confirmation?.onConfirm(false);
		});

		await waitFor(() =>
			expect(store.get(toastsAtom)).toContainEqual(
				expect.objectContaining({ variant: "error", message: "Something went wrong. Please try again." }),
			),
		);
	});
});
