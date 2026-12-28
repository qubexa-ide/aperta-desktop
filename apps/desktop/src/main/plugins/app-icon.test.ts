// 不引 electron：只测路径解析。
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";

vi.mock("electron", () => ({ nativeImage: { createFromPath: vi.fn() } }));

import { resolveAppBundlePath } from "./app-icon";

const dirs = ["/Applications", "/System/Applications"];

describe("resolveAppBundlePath", () => {
	// 目录与包名由 node:path 拼接，断言同样走 join，否则在 Windows 上跑会拿到反斜杠。
	it("finds the bundle in the first directory that has it", () => {
		const bundle = join("/System/Applications", "Terminal.app");
		const exists = (path: string) => path === bundle;
		expect(resolveAppBundlePath("Terminal", exists, dirs)).toBe(bundle);
	});

	it("returns null when the app is not installed", () => {
		expect(resolveAppBundlePath("Zed", () => false, dirs)).toBeNull();
	});

	it("rejects names that could escape the application folders", () => {
		const exists = () => true;
		for (const name of ["../etc/passwd", "a/b", ".hidden", "", "x".repeat(65), "Zed\n"]) {
			expect(resolveAppBundlePath(name, exists, dirs)).toBeNull();
		}
	});

	it("accepts normal names with spaces and punctuation", () => {
		const exists = () => true;
		expect(resolveAppBundlePath("Visual Studio Code", exists, dirs)).toBe(
			join("/Applications", "Visual Studio Code.app"),
		);
	});
});
