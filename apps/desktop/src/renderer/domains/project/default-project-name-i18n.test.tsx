// @vitest-environment jsdom

import { i18n, initI18n } from "@shared/i18n";
import {
	DEFAULT_CONVERSATION_PROJECT_NAME,
	defaultConversationCwdAtom,
	getProjectDisplayName,
	type Project,
	projectDisplayName,
	projectsAtom,
} from "@shared/store/atoms";
import { act, cleanup, render } from "@testing-library/react";
import { createStore, Provider } from "jotai";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SessionHeaderCrumb } from "../conversation/components/SessionHeaderCrumb";
import { buildProjectEntries } from "../command-menu/lib/sources";

// 真实的 i18n 与真实的面包屑组件；只替换路由和 window.vetta 这两个进程外边界。
vi.mock("@tanstack/react-router", () => ({ useNavigate: () => () => undefined }));

const DEFAULT_CWD = "/home/me/.vetta/conversation";
// 默认「对话」项目：useProjects 虚拟注入，名字是写死的中文占位，并带 isDefault。
const defaultProject: Project = {
	cwd: DEFAULT_CWD,
	name: DEFAULT_CONVERSATION_PROJECT_NAME,
	sessionCount: 0,
	type: "normal",
	isDefault: true,
};
const userProject: Project = { cwd: "/repo", name: "Widgets", sessionCount: 1, type: "normal" };

beforeEach(() => {
	vi.stubGlobal(
		"ResizeObserver",
		class {
			observe(): void {}
			unobserve(): void {}
			disconnect(): void {}
		},
	);
	Object.defineProperty(window, "vetta", {
		configurable: true,
		value: {
			config: { get: async () => ({ projects: [], archivedProjects: [] }), onProjectsChanged: () => () => {} },
			im: { onSessionChanged: () => () => {} },
			session: { listRunning: async () => [], listSessions: async () => [], onSessionsChanged: () => () => {} },
			worktrees: { describeSession: async () => null, onChanged: () => () => {} },
			i18n: { initialState: { preference: "en", language: "en" }, onLanguageChanged: () => () => {} },
		},
	});
	initI18n();
});

afterEach(() => {
	cleanup();
	vi.unstubAllGlobals();
});

async function crumbText(): Promise<string> {
	const store = createStore();
	store.set(projectsAtom, [defaultProject, userProject]);
	store.set(defaultConversationCwdAtom, DEFAULT_CWD);
	const { container } = render(
		<Provider store={store}>
			<SessionHeaderCrumb cwd={DEFAULT_CWD} />
		</Provider>,
	);
	await act(async () => {});
	return container.textContent ?? "";
}

describe("the default conversation project is named in English", () => {
	it("shows Chat in the session header breadcrumb", async () => {
		await i18n.changeLanguage("en");

		expect(await crumbText()).toBe("Chat/");
	});

	it("does not rename user projects, even one that is called 对话", async () => {
		await i18n.changeLanguage("en");

		expect(projectDisplayName(userProject)).toBe("Widgets");
		expect(projectDisplayName({ cwd: "/x/对话", name: "对话" })).toBe("对话");
		expect(projectDisplayName({ cwd: "/x/no-name" })).toBe("no-name");
	});

	it("uses Chat for the chat title and the command menu", async () => {
		await i18n.changeLanguage("en");

		expect(getProjectDisplayName(DEFAULT_CWD, DEFAULT_CWD)).toBe("Chat");
		expect(getProjectDisplayName("/repo", DEFAULT_CWD)).toBe("repo");
		expect(buildProjectEntries([defaultProject, userProject]).map((entry) => entry.title)).toEqual([
			"Chat",
			"Widgets",
		]);
	});
});
