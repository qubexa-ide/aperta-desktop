// @vitest-environment jsdom
import { initI18n } from "@shared/i18n";
import { renderHook } from "@testing-library/react";
import { getDefaultStore } from "jotai";
import { beforeEach, describe, expect, it } from "vitest";

// 真实的 i18n 与真实的 useChatViewModel；只给 window.vetta 放最小桩（进程外边界）。
const atoms = await import("@shared/store/atoms");
const { useChatViewModel } = await import("./useChatViewModel.js");

const DEFAULT_CWD = "/home/me/.vetta/conversation";
const SESSION_PATH = "/sessions/not-listed-yet.jsonl";

function stubVettaWindow(): void {
	Object.defineProperty(window, "vetta", {
		configurable: true,
		value: {
			terminal: { capabilities: async () => ({ localPty: true }) },
			window: { isAlwaysOnTop: async () => false, toggleAlwaysOnTop: async () => true },
			i18n: { initialState: { preference: "en", language: "en" }, onLanguageChanged: () => () => {} },
		},
	});
}

describe("the chat header title of the default project", () => {
	beforeEach(() => {
		stubVettaWindow();
		initI18n();
		const store = getDefaultStore();
		store.set(atoms.defaultConversationCwdAtom, DEFAULT_CWD);
		// 会话还没出现在列表里（列表异步加载）：标题只能退回项目名。
		store.set(atoms.sessionsMapAtom, new Map());
		store.set(atoms.chatMessagesAtom, [] as never);
		store.set(atoms.pendingSessionOpenAtom, null);
		store.set(atoms.pendingSessionCreationAtom, null);
		store.set(atoms.pendingSessionSendAtom, null);
		store.set(atoms.promptAttachmentAtom, null);
		store.set(atoms.pageHeaderTitleAtom, null);
		store.set(atoms.activeSessionAtom, {
			runtimeId: "rt-1",
			sessionPath: SESSION_PATH,
			cwd: DEFAULT_CWD,
		} as never);
	});

	it("uses the English project label while the session list has not caught up", () => {
		renderHook(() => useChatViewModel());
		expect(getDefaultStore().get(atoms.pageHeaderTitleAtom)).toBe("Chat");
	});

	it("shows the session's own title as-is once the list has it, whatever script it is written in", () => {
		const store = getDefaultStore();
		store.set(
			atoms.sessionsMapAtom,
			new Map([
				[
					DEFAULT_CWD,
					[
						{
							id: "s-1",
							path: SESSION_PATH,
							cwd: DEFAULT_CWD,
							name: "帮我修一下登录页的崩溃",
							firstMessage: "",
							modifiedAt: 1,
						},
					],
				],
			]),
		);

		renderHook(() => useChatViewModel());

		expect(store.get(atoms.pageHeaderTitleAtom)).toBe("帮我修一下登录页的崩溃");
	});
});
