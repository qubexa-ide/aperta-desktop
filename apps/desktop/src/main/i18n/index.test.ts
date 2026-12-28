import { describe, expect, it, vi } from "vitest";

vi.mock("electron", () => ({
	app: {
		getSystemLocale: () => "zh-CN",
		getLocale: () => "zh-CN",
	},
}));

vi.mock("../config/desktop-config-store.js", () => ({
	readConfigSync: () => ({ language: "en" }),
}));

import { applyLanguagePreference, initAppLanguage, mainT, onAppLanguageChanged } from "./index.js";

describe("main i18n minimal resource bundle", () => {
	// 系统 locale 是中文，主进程的原生菜单和通知也只能是英文：没有中文 catalog 可加载。
	it("resolves every namespace used by the main process from the English catalog", () => {
		initAppLanguage();
		expect(mainT("tray.showWindow")).toBe("Show Window");
		expect(mainT("automation:notify.noEndpoint")).not.toBe("notify.noEndpoint");
		expect(mainT("automation:notify.claw.send_failed", { detail: "boom" })).toContain("boom");
		expect(mainT("common:manageApproval.webhook.botSuffix")).not.toBe("manageApproval.webhook.botSuffix");
		expect(mainT("settings:whTestTitle")).not.toBe("whTestTitle");
		expect(mainT("settings:whTestText", { time: "12:00" })).toContain("12:00");
	});

	// 只剩一种界面语言：切换偏好不会再改变解析结果，监听方不该被叫醒。
	it("does not notify listeners when a preference change keeps the resolved language", () => {
		initAppLanguage();
		const notified: string[] = [];
		const unsubscribe = onAppLanguageChanged((language) => notified.push(language));
		try {
			applyLanguagePreference("system");
			applyLanguagePreference("en");
			expect(notified).toEqual([]);
		} finally {
			unsubscribe();
		}
	});
});
