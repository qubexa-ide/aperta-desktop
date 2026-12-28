// @vitest-environment jsdom
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { SandboxDirectories, SandboxDirectoryProblem } from "@/shared/sandbox-directories";
import enCommon from "../../../../shared/i18n/locales/en/common.json";
import en from "../../../../shared/i18n/locales/en/settings.json";
import { SandboxDirectoriesSection } from "./SandboxDirectoriesSection";

vi.mock("react-i18next", () => {
	const lookup = (key: string): string => {
		const [source, path] = key.startsWith("common:") ? [enCommon, key.slice(7)] : [en, key];
		let node: unknown = source;
		for (const part of path.split(".")) node = (node as Record<string, unknown> | undefined)?.[part];
		return typeof node === "string" ? node : key;
	};
	const t = (key: string, options?: Record<string, unknown>) =>
		lookup(key).replace(/\{\{(\w+)\}\}/g, (_match, name: string) => String(options?.[name]));
	return { useTranslation: () => ({ t }) };
});

/** 主进程的内存替身：保存按字段合并，重新打开设置页读到的就是保存结果。 */
function installMain(options: { stored?: SandboxDirectories; picked?: string; problem?: SandboxDirectoryProblem } = {}) {
	const state = { stored: options.stored ?? { readable: [], writable: [] } };
	(window as unknown as { vetta: unknown }).vetta = {
		config: {
			get: async () => ({ sandboxDirectories: state.stored }),
			set: async (patch: { sandboxDirectories: Partial<SandboxDirectories> }) => {
				state.stored = { ...state.stored, ...patch.sandboxDirectories };
			},
			checkSandboxDirectory: async () => options.problem ?? null,
		},
		dialog: { selectFolder: async () => options.picked ?? null },
	};
	return state;
}

afterEach(cleanup);

describe("沙箱可访问的目录", () => {
	it("选文件夹、保存、重新打开仍在，再删除", async () => {
		const main = installMain({ picked: "D:\\data\\memory" });
		const page = render(<SandboxDirectoriesSection />);

		await userEvent.click(screen.getByRole("button", { name: "Add a read and write folder" }));
		await userEvent.click(screen.getByRole("button", { name: "Select Folder" }));
		await userEvent.click(screen.getByRole("button", { name: "Save" }));
		await waitFor(() => expect(main.stored).toEqual({ readable: [], writable: ["D:\\data\\memory"] }));

		page.unmount();
		render(<SandboxDirectoriesSection />);
		const list = await screen.findByRole("list", { name: "Read and write" });
		expect(within(list).getByText("D:\\data\\memory")).toBeTruthy();
		expect(screen.queryByRole("list", { name: "Read only" })).toBeNull();

		await userEvent.click(screen.getByRole("button", { name: "Remove D:\\data\\memory" }));
		await waitFor(() => expect(main.stored.writable).toEqual([]));
	});

	it("目录不安全时说明原因、保留输入，不保存", async () => {
		const main = installMain({ problem: "too-broad" });
		render(<SandboxDirectoriesSection />);

		await userEvent.click(screen.getByRole("button", { name: "Add a read-only folder" }));
		await userEvent.type(screen.getByRole("textbox", { name: "Add a read-only folder" }), "/{Enter}");

		expect((await screen.findByRole("alert")).textContent).toContain("Too broad");
		expect((screen.getByRole("textbox", { name: "Add a read-only folder" }) as HTMLInputElement).value).toBe("/");
		expect(main.stored).toEqual({ readable: [], writable: [] });
	});

	it("同一个目录不能同时出现在两组里", async () => {
		const main = installMain({ stored: { readable: ["/data"], writable: [] } });
		render(<SandboxDirectoriesSection />);
		await screen.findByText("/data");

		await userEvent.click(screen.getByRole("button", { name: "Add a read and write folder" }));
		await userEvent.type(screen.getByRole("textbox", { name: "Add a read and write folder" }), "/data{Enter}");

		expect((await screen.findByRole("alert")).textContent).toContain("already in the list");
		expect(main.stored.writable).toEqual([]);
	});
});
