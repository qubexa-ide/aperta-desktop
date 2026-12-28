import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
	language: "en" as "en",
	probe: vi.fn(async () => ({ ok: true as boolean, error: undefined as string | undefined })),
	signalCli: { path: undefined as string | undefined, installHint: "brew install signal-cli" },
}));

vi.mock("electron", () => ({
	app: { getSystemLocale: () => "en-US", getLocale: () => "en-US" },
	ipcMain: { handle: vi.fn(), removeHandler: vi.fn() },
}));
vi.mock("../config/desktop-config-store.js", () => ({ readConfigSync: () => ({ language: mocks.language }) }));
vi.mock("../logger.js", () => ({
	getAppLogger: () => ({ info: vi.fn(), warn: vi.fn(), error: vi.fn(), debug: vi.fn() }),
}));
vi.mock("../ipc/fs.js", () => ({ DEFAULT_IM_CONVERSATION_CWD: "/tmp/im" }));
vi.mock("../models/probe.js", () => ({ probeModelProvider: mocks.probe }));
vi.mock("./signal-cli-locator.js", () => ({ detectSignalCli: () => mocks.signalCli }));
vi.mock("./binary-resolver.js", () => ({ resolveImGatewayBinary: () => "/tmp/not-used" }));
vi.mock("./sidecar-manager.js", () => ({
	SidecarManager: class {
		start = vi.fn();
		stop = vi.fn();
		isRunning = () => false;
	},
}));

import { applyLanguagePreference, initAppLanguage } from "../i18n/index.js";
import { ImHost } from "./index.js";

const HAN = /[\u4e00-\u9fff]/;
const MODEL = { provider: "proxy", model: "claude" };

describe("ImHost errors follow the app language", () => {
	let host: ImHost;

	beforeEach(() => {
		mocks.probe.mockReset();
		mocks.signalCli = { path: undefined, installHint: "brew install signal-cli" };
		initAppLanguage();
		applyLanguagePreference("en");
		host = new ImHost();
	});

	it("asks for a chat model before enabling, in English", async () => {
		const result = await host.setConfig({ enabled: true, transport: "whatsapp" });

		expect(result).toEqual({ ok: false, error: 'Please select a model for IM bridge in "Chat Model" first' });
		expect(mocks.probe.mock.calls).toEqual([]);
	});

	it("wraps a failed model probe, with and without a reason, in English", async () => {
		mocks.probe.mockResolvedValueOnce({ ok: false, error: "provider is unreachable: boom" });
		const withReason = await host.setConfig({ enabled: true, transport: "whatsapp", agentModel: MODEL });

		mocks.probe.mockResolvedValueOnce({ ok: false, error: undefined });
		const withoutReason = await host.setConfig({ enabled: true, transport: "whatsapp", agentModel: MODEL });

		expect(withReason).toEqual({
			ok: false,
			error: "Model connectivity check failed: provider is unreachable: boom",
		});
		expect(withoutReason).toEqual({ ok: false, error: "Model connectivity check failed: Unknown error" });
	});

	it("forwards the same error from every bind entry point that flips the config", async () => {
		const results = [await host.startWechatBind(), await host.startWhatsappBind(), await host.startFeishuBind()];

		expect(results).toEqual(
			Array(3).fill({ ok: false, error: 'Please select a model for IM bridge in "Chat Model" first' }),
		);
	});

	it("uses the switch-failed fallback for every bind flow", async () => {
		vi.spyOn(host, "setConfig").mockResolvedValue({ ok: false });
		mocks.signalCli = { path: "/usr/local/bin/signal-cli", installHint: "" };

		expect([
			await host.startWechatBind(),
			await host.startWhatsappBind(),
			await host.startFeishuBind(),
			await host.startSignalBind(),
		]).toEqual([
			{ ok: false, error: "Failed to switch to WeChat" },
			{ ok: false, error: "Failed to switch to WhatsApp" },
			{ ok: false, error: "Failed to switch to Feishu" },
			{ ok: false, error: "Failed to switch to Signal" },
		]);
	});

	it("reports a missing signal-cli with its install hint, in English", async () => {
		const result = await host.startSignalBind();

		expect(result).toEqual({
			ok: false,
			error: "signal-cli was not found. Install it first: brew install signal-cli",
		});
	});

	it("reports missing legacy credentials in English", async () => {
		const result = await host.importLegacy({ hasLegacyData: true });

		expect(result).toEqual({ ok: false, error: "App ID / App Secret not found in the old config" });
	});

	it("never leaks Chinese into any English result", async () => {
		mocks.probe.mockResolvedValue({ ok: false, error: undefined });
		const results = [
			await host.setConfig({ enabled: true, transport: "whatsapp" }),
			await host.setConfig({ enabled: true, transport: "whatsapp", agentModel: MODEL }),
			await host.startWechatBind(),
			await host.startSignalBind(),
			await host.importLegacy({ hasLegacyData: true }),
		];

		expect(results.filter((result) => HAN.test(result.error ?? ""))).toEqual([]);
	});
});
