import assert from "node:assert/strict";
import test from "node:test";
import { resolveBuildResourceFilters } from "./build-resource-filters.mjs";

test("Windows packages include both the app icon and native drag icon", () => {
	assert.deepEqual(resolveBuildResourceFilters(new Set(["win32"])), [
		"pet/**/*",
		"app-icons/*.png",
		"icon.ico",
		"icon.png",
		"tray/win/*.ico",
		"askpass/*.exe",
	]);
});

test("Windows ships the askpass forwarder that SSH_ASKPASS points at", () => {
	// ssh.exe 用 CreateProcess 直接启动 SSH_ASKPASS，只有真 .exe 才过得去；
	// 少了它，密码登录在 Windows 上必然失败。
	assert.ok(resolveBuildResourceFilters(new Set(["win32"])).includes("askpass/*.exe"));
});

test("only the Windows family adds icon and launcher resources", () => {
	// macOS/Linux 打包已经下线：这些平台再进来也只能拿到跨平台共享资源。
	const shared = ["pet/**/*", "app-icons/*.png"];
	for (const families of [new Set(), new Set(["darwin"]), new Set(["linux"]), new Set(["darwin", "linux"])]) {
		assert.deepEqual(resolveBuildResourceFilters(families), shared);
	}
});
