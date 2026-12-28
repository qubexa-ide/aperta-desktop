import { execFile } from "node:child_process";
import { app, Menu, nativeImage, nativeTheme, Tray } from "electron";
import { mainT } from "./i18n/index.js";
import { getAppLogger } from "./logger.js";
import { getMainWindow, showMainWindow, trayIconPaths } from "./window-manager.js";

const log = getAppLogger("tray");

const isWindows = process.platform === "win32";

let tray: Tray | null = null;
let hideToTrayOnClose = true;

export function getHideToTrayOnClose(): boolean {
	return hideToTrayOnClose;
}

export function setHideToTrayOnClose(value: boolean): void {
	hideToTrayOnClose = value;
	rebuildTrayContextMenu();
}

export function getTray(): Tray | null {
	return tray;
}

function buildTrayMenu(): Electron.Menu {
	const mainWindow = getMainWindow();
	const isVisible = mainWindow?.isVisible() ?? false;
	const toggleItem = {
		label: isVisible ? mainT("tray.hideWindow") : mainT("tray.showWindow"),
		click: () => {
			const win = getMainWindow();
			if (!win) return;
			if (win.isVisible()) {
				win.hide();
			} else {
				showMainWindow();
			}
			rebuildTrayContextMenu();
		},
	};

	return Menu.buildFromTemplate([
		toggleItem,
		{
			label: hideToTrayOnClose ? mainT("tray.quit") : mainT("tray.hideToTray"),
			click: () => {
				(app as typeof app & { isQuitting?: boolean }).isQuitting = true;
				if (tray) {
					tray.destroy();
					tray = null;
				}
				app.quit();
			},
		},
	]);
}

// Windows 任务栏颜色跟随「系统模式」(SystemUsesLightTheme)，
// 它可以和「应用模式」不同，所以不能只看 nativeTheme.shouldUseDarkColors。
let winTaskbarIsDark = true; // Windows 11 默认深色任务栏

function readWinTaskbarIsDark(): Promise<boolean> {
	return new Promise((resolve) => {
		execFile(
			"reg",
			[
				"query",
				"HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Themes\\Personalize",
				"/v",
				"SystemUsesLightTheme",
			],
			{ windowsHide: true },
			(err, stdout) => {
				if (err) return resolve(nativeTheme.shouldUseDarkColors); // 读不到就退回应用主题
				const m = stdout.match(/SystemUsesLightTheme\s+REG_DWORD\s+0x([0-9a-f]+)/i);
				resolve(m ? Number.parseInt(m[1], 16) === 0 : nativeTheme.shouldUseDarkColors);
			},
		);
	});
}

// 不要 resize：会丢掉 .ico 多尺寸。非 Windows 直接给空图，createTray 据此跳过。
function loadTrayIcon(): Electron.NativeImage {
	if (!isWindows) return nativeImage.createEmpty();
	return nativeImage.createFromPath(winTaskbarIsDark ? trayIconPaths.winDarkTaskbar : trayIconPaths.winLightTaskbar);
}

async function refreshTrayIcon(): Promise<void> {
	if (!tray) return;
	const next = await readWinTaskbarIsDark();
	if (next === winTaskbarIsDark || !tray) return;
	winTaskbarIsDark = next;
	const image = loadTrayIcon();
	if (!image.isEmpty()) tray.setImage(image);
}

let themeListenerRegistered = false;

export function createTray(): void {
	if (tray) return;

	const trayIcon = loadTrayIcon();
	log.debug(`Icon loaded: platform=${process.platform}, isEmpty=${trayIcon.isEmpty()}`);
	if (trayIcon.isEmpty()) {
		log.warn("Icon not found, skipping tray creation");
		return;
	}

	tray = new Tray(trayIcon);
	log.info("Created successfully");
	tray.setToolTip("Aperta");
	tray.setContextMenu(buildTrayMenu());

	void refreshTrayIcon(); // 首次读取真实任务栏主题
	if (!themeListenerRegistered) {
		themeListenerRegistered = true;
		nativeTheme.on("updated", () => void refreshTrayIcon());
	}

	// 左键切换主窗口显隐，右键走上下文菜单。
	tray.on("click", () => {
		const win = getMainWindow();
		if (!win) return;
		if (win.isVisible()) {
			win.hide();
		} else {
			showMainWindow();
		}
		rebuildTrayContextMenu();
	});
}

export function rebuildTrayContextMenu(): void {
	if (!tray) return;
	tray.setContextMenu(buildTrayMenu());
}
