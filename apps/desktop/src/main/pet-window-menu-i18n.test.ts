import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { VETTA_HOME_ENV } from "@aperta/action-rpc";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

// 语言偏好走真实的 desktop-config-store，落在临时 VETTA_HOME 里；桌宠配置与日志也都落在同一个临时目录。
// 只替换 Electron 这个进程外边界：用一个会登记事件处理器的假 BrowserWindow，
// 再从真实的 createPetWindow 走到真实的右键菜单，截获交给 Menu.buildFromTemplate 的模板。
const state = vi.hoisted(() => ({
	windowHandlers: new Map<string, (...args: unknown[]) => void>(),
	contentsHandlers: new Map<string, (...args: unknown[]) => void>(),
	template: [] as Array<Record<string, unknown>>,
	alwaysOnTop: false,
	packaged: false,
}));

vi.mock("electron", () => {
	const makeWindow = () => {
		const win: Record<string, unknown> = {
			isDestroyed: () => false,
			isVisible: () => false,
			isAlwaysOnTop: () => state.alwaysOnTop,
			getBounds: () => ({ x: 0, y: 0, width: 200, height: 200 }),
			setAlwaysOnTop: vi.fn(),
			setVisibleOnAllWorkspaces: vi.fn(),
			setIgnoreMouseEvents: vi.fn(),
			setBounds: vi.fn(),
			showInactive: vi.fn(),
			show: vi.fn(),
			on: (event: string, handler: (...args: unknown[]) => void) => state.windowHandlers.set(event, handler),
			once: vi.fn(),
			loadURL: vi.fn(async () => {}),
			webContents: {
				setWindowOpenHandler: vi.fn(),
				on: (event: string, handler: (...args: unknown[]) => void) => state.contentsHandlers.set(event, handler),
				send: vi.fn(),
				openDevTools: vi.fn(),
				isDestroyed: () => false,
			},
		};
		return win;
	};
	return {
		app: {
			getSystemLocale: () => "en-US",
			getLocale: () => "en-US",
			get isPackaged() {
				return state.packaged;
			},
			getAppPath: () => "/tmp",
			getPath: () => "/tmp",
		},
		BrowserWindow: vi.fn().mockImplementation(makeWindow),
		Menu: {
			buildFromTemplate: (template: Array<Record<string, unknown>>) => {
				state.template = template;
				return { popup: vi.fn() };
			},
		},
		screen: {
			on: vi.fn(),
			getPrimaryDisplay: () => ({
				workArea: { x: 0, y: 0, width: 1440, height: 900 },
				bounds: { x: 0, y: 0, width: 1440, height: 900 },
			}),
			getAllDisplays: () => [],
			getCursorScreenPoint: () => ({ x: 0, y: 0 }),
			getDisplayNearestPoint: () => ({ workArea: { x: 0, y: 0, width: 1440, height: 900 } }),
		},
		ipcMain: { handle: vi.fn(), on: vi.fn(), removeHandler: vi.fn() },
		protocol: {},
		net: {},
		nativeImage: {},
	};
});

const HAN = /[\u4e00-\u9fff]/;
const roots: string[] = [];
const previousHome = process.env[VETTA_HOME_ENV];

type Pet = typeof import("./pet-window.js");

// 模块加载时 app.isPackaged 必须为 false（打包态会去读只有真实 Electron 才有的 process.resourcesPath），
// 菜单里 isDevToolsAllowed() 是在弹出时才读它，所以在弹出前再切到用例想要的状态。
let pendingPackaged = true;

async function loadPet(options: { alwaysOnTop?: boolean; packaged?: boolean } = {}): Promise<Pet> {
	const home = mkdtempSync(join(tmpdir(), "vetta-pet-i18n-"));
	roots.push(home);
	// 界面语言只剩英文（见 ADR-0194），偏好写 "en" 或 "system" 解析出的 catalog 相同。
	writeFileSync(join(home, "desktop-config.json"), JSON.stringify({ language: "en" }), "utf8");
	process.env[VETTA_HOME_ENV] = home;
	state.alwaysOnTop = options.alwaysOnTop ?? false;
	pendingPackaged = options.packaged ?? true;
	// 上一个用例可能把它切成了 true；模块（pet-window 在加载时读它）必须以非打包态加载。
	state.packaged = false;
	state.windowHandlers.clear();
	state.contentsHandlers.clear();
	state.template = [];
	vi.resetModules();
	const { initAppLanguage } = await import("./i18n/index.js");
	initAppLanguage();
	return await import("./pet-window.js");
}

function openMenu(pet: Pet): Array<Record<string, unknown>> {
	pet.createPetWindow();
	state.packaged = pendingPackaged;
	const handler = state.contentsHandlers.get("context-menu");
	if (!handler) throw new Error("the pet window did not register a context-menu handler");
	handler({ preventDefault: vi.fn() });
	return state.template;
}

const labels = (items: Array<Record<string, unknown>>): string[] =>
	items.flatMap((item) => {
		const own = typeof item.label === "string" ? [item.label] : [];
		const children = Array.isArray(item.submenu) ? labels(item.submenu as Array<Record<string, unknown>>) : [];
		return [...own, ...children];
	});

// 首次 import 要转译整个主进程模块图，每个用例又要 resetModules 重新读取随 VETTA_HOME 变化的路径，
// 所以先热身一次。pet-window 在加载时会初始化日志，因此热身之前必须先把 VETTA_HOME 指到临时目录，
// 否则这些副作用会落在用户真实的应用目录里。
beforeAll(async () => {
	const warmupHome = mkdtempSync(join(tmpdir(), "vetta-pet-i18n-warmup-"));
	roots.push(warmupHome);
	process.env[VETTA_HOME_ENV] = warmupHome;
	await import("./i18n/index.js");
	await import("./pet-window.js");
}, 60_000);

afterAll(() => {
	if (previousHome === undefined) delete process.env[VETTA_HOME_ENV];
	else process.env[VETTA_HOME_ENV] = previousHome;
	for (const root of roots) rmSync(root, { recursive: true, force: true });
});

describe("pet context menu follows the app language", () => {
	// 每个用例都要 resetModules 重新装载主进程模块图，单次就要好几秒，默认的 5 秒用例超时不够。
	it("shows the menu and all eight action names in English", async () => {
		const items = openMenu(await loadPet());

		expect(labels(items)).toEqual([
			"Actions",
			"Sleep",
			"Lift weights",
			"Type",
			"Listen to music",
			"Hula hoop",
			"Jump rope",
			"Drink tea",
			"Goodbye",
			"Random action",
			"Switch automatically",
			"Hide pet",
			"Keep on top",
			"Close pet",
		]);
	}, 30_000);

	it("adds the already translated DevTools entry only when DevTools are allowed", async () => {
		const packaged = labels(openMenu(await loadPet({ packaged: true })));
		const development = labels(openMenu(await loadPet({ packaged: false })));

		expect(packaged).not.toContain("Open Pet DevTools");
		expect(development).toContain("Open Pet DevTools");
		expect(development.filter((label) => HAN.test(label))).toEqual([]);
	}, 60_000);

	it("never leaks Chinese into the English menu", async () => {
		const found = labels(openMenu(await loadPet()));

		expect(found.length).toBeGreaterThan(10);
		expect(found.filter((label) => HAN.test(label))).toEqual([]);
	}, 30_000);

	it("flips the always-on-top label with the window state", async () => {
		const off = labels(openMenu(await loadPet({ alwaysOnTop: false })));
		const on = labels(openMenu(await loadPet({ alwaysOnTop: true })));

		expect(off).toContain("Keep on top");
		expect(on).toContain("Stop keeping on top");
		expect(on).not.toContain("Keep on top");
	}, 60_000);
});
