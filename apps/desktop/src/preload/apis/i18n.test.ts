import type { IpcRenderer } from "electron";
import { describe, expect, it } from "vitest";
import { createI18nApi } from "./i18n.js";

function createFakeIpc(sendSyncReturn: unknown) {
	const syncChannels: string[] = [];
	const ipc = {
		sendSync: (channel: string) => {
			syncChannels.push(channel);
			return sendSyncReturn;
		},
		invoke: async () => undefined,
		on: () => undefined,
		removeListener: () => undefined,
	} as unknown as IpcRenderer;
	return { ipc, syncChannels };
}

describe("createI18nApi", () => {
	it("reads initial language and preference from argv without calling sendSync", () => {
		const { ipc, syncChannels } = createFakeIpc({ preference: "en", language: "en" });

		const { i18n } = createI18nApi(ipc, ["/path/to/electron", "--vetta-lang=en", "--vetta-lang-pref=system"]);

		expect(syncChannels).toEqual([]);
		expect(i18n.initialState).toEqual({ preference: "system", language: "en" });
		expect(i18n.initialLanguage).toBe("en");
		expect(i18n.initialLanguagePreference).toBe("system");
	});

	it("accepts --vetta-lang alone without calling sendSync", () => {
		const { ipc, syncChannels } = createFakeIpc({ preference: "en", language: "en" });

		const { i18n } = createI18nApi(ipc, ["--vetta-lang=en"]);

		expect(syncChannels).toEqual([]);
		expect(i18n.initialState).toEqual({ preference: "en", language: "en" });
	});

	it("falls back to ipc.sendSync when --vetta-lang is missing or invalid", () => {
		const missing = createFakeIpc({ preference: "system", language: "en" });
		expect(createI18nApi(missing.ipc, ["/path/to/electron"]).i18n.initialState).toEqual({
			preference: "system",
			language: "en",
		});
		expect(missing.syncChannels).toEqual(["vetta:i18n:get-initial-language"]);

		const invalid = createFakeIpc({ preference: "en", language: "en" });
		expect(createI18nApi(invalid.ipc, ["--vetta-lang=fr"]).i18n.initialState).toEqual({
			preference: "en",
			language: "en",
		});
		expect(invalid.syncChannels).toEqual(["vetta:i18n:get-initial-language"]);

		// 卸载旧版后残留的中文参数：不能报错，也不能把界面切回中文。
		const legacy = createFakeIpc({ preference: "system", language: "en" });
		expect(createI18nApi(legacy.ipc, ["--vetta-lang=zh"]).i18n.initialState).toEqual({
			preference: "system",
			language: "en",
		});
		expect(legacy.syncChannels).toEqual(["vetta:i18n:get-initial-language"]);
	});
});
