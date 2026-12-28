import { existsSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({
	dark: false,
	onThemeUpdated: [] as Array<() => void>,
	shownIcon: "",
	trayCount: 0,
}));

vi.mock("electron", () => ({
	app: { getAppPath: () => process.cwd(), isPackaged: false, quit: vi.fn() },
	Menu: { buildFromTemplate: vi.fn(() => ({})) },
	nativeImage: {
		createFromPath: (path: string) => ({ path, isEmpty: () => false }),
		createEmpty: () => ({ path: "", isEmpty: () => true }),
	},
	nativeTheme: {
		get shouldUseDarkColors() {
			return state.dark;
		},
		on: (_event: string, listener: () => void) => state.onThemeUpdated.push(listener),
	},
	Tray: class {
		constructor(image: { path: string }) {
			state.trayCount += 1;
			state.shownIcon = image.path;
		}
		setImage(image: { path: string }) {
			state.shownIcon = image.path;
		}
		setToolTip() {}
		setContextMenu() {}
		on() {}
	},
}));
// 测试机没有（或不该依赖）HKCU 主题键：读取失败时逻辑退回应用主题，由 state.dark 驱动。
vi.mock("node:child_process", () => ({
	execFile: (_cmd: string, _args: string[], _opts: unknown, cb: (err: Error | null) => void) =>
		cb(new Error("no registry in tests")),
}));
vi.mock("./i18n/index.js", () => ({ mainT: (key: string) => key }));
vi.mock("./logger.js", () => ({ getAppLogger: () => ({ debug: vi.fn(), info: vi.fn(), warn: vi.fn() }) }));
vi.mock("./window-manager.js", () => ({
	getMainWindow: () => null,
	showMainWindow: vi.fn(),
	trayIconPaths: { winLightTaskbar: "light-taskbar", winDarkTaskbar: "dark-taskbar" },
}));

const originalPlatform = process.platform;

function switchTheme(dark: boolean) {
	state.dark = dark;
	for (const listener of state.onThemeUpdated) listener();
}

describe("Windows tray icon", () => {
	beforeEach(() => {
		vi.resetModules();
		state.onThemeUpdated = [];
		state.shownIcon = "";
		state.trayCount = 0;
		state.dark = false;
		Object.defineProperty(process, "platform", { value: "win32" });
	});
	afterEach(() => {
		Object.defineProperty(process, "platform", { value: originalPlatform });
	});

	it("falls back to the app theme and follows later theme changes", async () => {
		const { createTray } = await import("./tray-manager.js");
		createTray();
		// 启动默认按深色任务栏创建，随后首次读取退回应用主题（light）。
		expect(state.shownIcon).toBe("dark-taskbar");
		await vi.waitFor(() => expect(state.shownIcon).toBe("light-taskbar"));

		switchTheme(true);
		await vi.waitFor(() => expect(state.shownIcon).toBe("dark-taskbar"));

		switchTheme(false);
		await vi.waitFor(() => expect(state.shownIcon).toBe("light-taskbar"));
	});

	it("creates no tray on non-Windows platforms", async () => {
		Object.defineProperty(process, "platform", { value: "linux" });
		const { createTray } = await import("./tray-manager.js");
		createTray();
		expect(state.trayCount).toBe(0);
	});
});

it("every tray icon path points at a file in the build resources", async () => {
	const { trayIconPaths } = await vi.importActual<typeof import("./window-manager.js")>("./window-manager.js");
	for (const path of Object.values(trayIconPaths)) {
		expect(existsSync(path), path).toBe(true);
	}
});
