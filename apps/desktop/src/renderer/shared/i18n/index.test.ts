// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { LanguageState } from "@/shared/i18n/config";

describe("renderer i18n lazy locale loading", () => {
	beforeEach(() => {
		vi.resetModules();
		vi.clearAllMocks();
	});

	afterEach(() => {
		vi.unstubAllGlobals();
		vi.restoreAllMocks();
	});

	it("ensureI18nReady loads the active language bundle and translates immediately", async () => {
		let onChangedListener: ((state: LanguageState) => void) | undefined;
		vi.stubGlobal("vetta", {
			i18n: {
				initialState: { preference: "en", language: "en" },
				onLanguageChanged: (listener: (state: LanguageState) => void) => {
					onChangedListener = listener;
					return () => {};
				},
			},
		});

		const { ensureI18nReady, i18n, isLocaleBundleLoaded } = await import("./index");
		await ensureI18nReady();

		expect(isLocaleBundleLoaded("en")).toBe(true);
		expect(i18n.language).toBe("en");
		expect(i18n.t("abilities:status.builtin")).toBe("Built-in");
		expect(document.documentElement.lang).toBe("en");
		// 主进程语言广播的订阅链路保留：解析出的语言恒为英文，因此不会再触发切换。
		expect(onChangedListener).toBeTypeOf("function");
	});

	it("resolves a legacy zh initial state to English instead of an unsupported catalog", async () => {
		vi.stubGlobal("vetta", {
			i18n: {
				// 旧 desktop-config 里残留的 zh 偏好：不再是合法取值，读取路径回落到默认英文（ADR-0194）。
				initialState: { preference: "zh", language: "zh" },
				onLanguageChanged: () => () => {},
			},
		});

		const { ensureI18nReady, i18n, isLocaleBundleLoaded, readInitialLanguage } = await import("./index");

		expect(readInitialLanguage()).toBe("en");
		await ensureI18nReady();

		expect(isLocaleBundleLoaded("en")).toBe(true);
		expect(i18n.t("abilities:status.builtin")).toBe("Built-in");
	});

	// 放在最后：i18next 实例跨用例复用，这里会把它切到不受支持的语言。
	it("keeps serving English from the fallback catalog when an unsupported language reaches i18next", async () => {
		vi.stubGlobal("vetta", {
			i18n: {
				initialState: { preference: "en", language: "en" },
				onLanguageChanged: () => () => {},
			},
		});

		const { ensureI18nReady, i18n } = await import("./index");
		await ensureI18nReady();
		await i18n.changeLanguage("zh");

		// 不再为已删除的 zh catalog 触发按需加载，缺译直接回落英文而不是露出原始 key。
		expect(i18n.hasResourceBundle("zh", "abilities")).toBe(false);
		expect(i18n.t("abilities:status.builtin")).toBe("Built-in");
	});
});
