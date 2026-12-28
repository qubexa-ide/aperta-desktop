import { describe, expect, it } from "vitest";
import {
	DEFAULT_LANGUAGE,
	FALLBACK_LANGUAGE,
	isLanguagePreference,
	isSupportedLanguage,
	LANGUAGE_PREFERENCES,
	resolveAppLanguage,
	resolveAppLanguageFromLocale,
	SUPPORTED_LANGUAGES,
} from "./config";

describe("i18n config", () => {
	it("ships English only", () => {
		expect(SUPPORTED_LANGUAGES).toEqual(["en"]);
		expect(LANGUAGE_PREFERENCES).toEqual(["system", "en"]);
		expect(DEFAULT_LANGUAGE).toBe("en");
		expect(FALLBACK_LANGUAGE).toBe("en");
	});

	// 用户以前可以把界面切成中文，卸载或降级后配置里可能还留着 "zh"。
	it("rejects the removed Chinese preference instead of trusting it", () => {
		expect(isLanguagePreference("zh")).toBe(false);
		expect(isLanguagePreference("en")).toBe(true);
		expect(isLanguagePreference("system")).toBe(true);
		expect(isLanguagePreference(undefined)).toBe(false);
		expect(isSupportedLanguage("zh")).toBe(false);
		expect(isSupportedLanguage("en")).toBe(true);
	});

	it("resolves every OS locale to English", () => {
		for (const locale of ["zh-CN", "zh-Hans", "zh-TW", "ja-JP", "en-GB", "de", ""]) {
			expect(resolveAppLanguageFromLocale(locale), locale).toBe("en");
		}
		expect(resolveAppLanguageFromLocale(null)).toBe("en");
		expect(resolveAppLanguageFromLocale(undefined)).toBe("en");
	});

	it("maps a stored preference to the catalog language", () => {
		expect(resolveAppLanguage("system", "zh-CN")).toBe("en");
		expect(resolveAppLanguage("en", "ja-JP")).toBe("en");
	});
});
