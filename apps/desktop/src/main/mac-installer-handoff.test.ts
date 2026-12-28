import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";

import {
	handOffToInstaller,
	MACOS_SHIPIT_JOB_LABEL,
	waitForInstallerHandoff,
} from "./mac-installer-handoff";

describe("waitForInstallerHandoff", () => {
	it("returns as soon as the installer job shows up", async () => {
		const probe = vi.fn().mockReturnValueOnce(false).mockReturnValueOnce(false).mockReturnValue(true);
		const sleep = vi.fn(async () => {});

		await expect(waitForInstallerHandoff({ label: "com.example.ShipIt", probe, sleep, intervalMs: 1 })).resolves.toBe(
			true,
		);
		expect(probe).toHaveBeenCalledTimes(3);
		expect(probe).toHaveBeenLastCalledWith("com.example.ShipIt");
	});

	// 等不到也必须放行：卡在这里等于应用永远不退出，而 launchd 要等目标进程退出
	// 才 spawn ShipIt——那是死锁，退出至少让下一次启动能接着装。
	it("gives up after the timeout instead of blocking the quit forever", async () => {
		let now = 0;
		vi.spyOn(Date, "now").mockImplementation(() => now);
		const probe = vi.fn().mockReturnValue(false);
		const sleep = vi.fn(async (ms: number) => {
			now += ms;
		});

		await expect(
			waitForInstallerHandoff({
				label: "com.example.ShipIt",
				probe,
				sleep,
				timeoutMs: 1_000,
				intervalMs: 250,
			}),
		).resolves.toBe(false);
		expect(probe).toHaveBeenCalled();
		vi.restoreAllMocks();
	});

	it("does not sleep when the job is already there", async () => {
		const sleep = vi.fn(async () => {});

		await expect(waitForInstallerHandoff({ label: "com.example.ShipIt", probe: () => true, sleep })).resolves.toBe(
			true,
		);
		expect(sleep).not.toHaveBeenCalled();
	});
});

describe("handOffToInstaller", () => {
	// Squirrel 只提交作业、不连 mach service，launchd 于是永远不 spawn ShipIt
	// （runs = 0、port = 0x0）。必须由我们补这一脚，否则「退出了但版本没变」。
	it("starts the job once it shows up", async () => {
		const start = vi.fn().mockReturnValue(true);

		await expect(
			handOffToInstaller({ label: "com.example.ShipIt", probe: () => true, start, sleep: async () => {} }),
		).resolves.toBe("started");
		expect(start).toHaveBeenCalledWith("com.example.ShipIt");
	});

	it("does not try to start a job that never appeared", async () => {
		const start = vi.fn();
		let now = 0;
		vi.spyOn(Date, "now").mockImplementation(() => now);

		await expect(
			handOffToInstaller({
				label: "com.example.ShipIt",
				probe: () => false,
				start,
				timeoutMs: 10,
				intervalMs: 5,
				sleep: async (ms: number) => {
					now += ms;
				},
			}),
		).resolves.toBe("job-missing");
		expect(start).not.toHaveBeenCalled();
		vi.restoreAllMocks();
	});

	it("reports a failed start instead of pretending it worked", async () => {
		await expect(
			handOffToInstaller({
				label: "com.example.ShipIt",
				probe: () => true,
				start: () => false,
				sleep: async () => {},
			}),
		).resolves.toBe("start-failed");
	});
});

// appId 与这里的 label 不一致时，交棒会一直等在一个不存在的 launchd 作业上，
// 于是每次都走「等不到也放行」分支，更新装上后下次启动仍是旧版本。
describe("MACOS_SHIPIT_JOB_LABEL", () => {
	it("pins the ShipIt job label to the appId that packaging writes", () => {
		const bundleId = MACOS_SHIPIT_JOB_LABEL.replace(/\.ShipIt$/, "");
		const root = join(import.meta.dirname, "..", "..");
		expect(readFileSync(join(root, "scripts", "prepare-pack.js"), "utf8")).toContain(`appId: "${bundleId}"`);
	});
});
