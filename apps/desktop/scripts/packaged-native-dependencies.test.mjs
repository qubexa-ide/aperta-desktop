import assert from "node:assert/strict";
import test from "node:test";
import {
	isForeignPrebuild,
	resolveMainBundleExternals,
	resolvePackagedNativeDependencies,
} from "./packaged-native-dependencies.mjs";

test("stages sherpa only for Windows targets", () => {
	const windows = resolvePackagedNativeDependencies(new Set(["win32"]));
	assert.ok(windows.required.includes("sherpa-onnx-win-x64"));
	assert.ok(windows.asarUnpack.includes("node_modules/sherpa-onnx-win-x64/**/*"));

	// 只有 win32 目标会带上 sherpa；这个 fork 也只出 win32 产物。
	const empty = resolvePackagedNativeDependencies(new Set());
	assert.ok(!empty.required.includes("sherpa-onnx-win-x64"));
	assert.ok(!empty.asarUnpack.some((pattern) => pattern.includes("sherpa")));
});

test("omits sherpa from a speech-disabled Windows artifact", () => {
	const windows = resolvePackagedNativeDependencies(new Set(["win32"]), { speechInputEnabled: false });
	assert.ok(!windows.required.includes("sherpa-onnx-win-x64"));
	assert.ok(!windows.asarUnpack.some((pattern) => pattern.includes("sherpa")));
});

test("stages the node-pty wrapper and only Windows binary packages", () => {
	// 壳是纯 JS；二进制包按 OS 分，带上别的系统的 .node 只是把体积塞进安装包。
	const expected = ["@lydell/node-pty-win32-x64", "@lydell/node-pty-win32-arm64"];
	const foreign = ["@lydell/node-pty-darwin-arm64", "@lydell/node-pty-darwin-x64", "@lydell/node-pty-linux-x64"];
	const result = resolvePackagedNativeDependencies(new Set(["win32"]));

	assert.ok(result.required.includes("@lydell/node-pty"), "产物缺少 node-pty 壳");
	for (const dep of expected) {
		assert.ok(result.optional.includes(dep), `产物缺少 ${dep}`);
		assert.ok(result.asarUnpack.includes(`node_modules/${dep}/**/*`), `${dep} 的 pty.node 没有被 unpack`);
	}
	for (const dep of foreign) {
		assert.ok(!result.optional.includes(dep), `产物带上了别的系统的 ${dep}`);
		assert.ok(!result.asarUnpack.includes(`node_modules/${dep}/**/*`), `产物 unpack 了别的系统的 ${dep}`);
	}
});

test("stages every dependency the main bundle marks external", () => {
	// staging 漏掉任何一个 external 都是「打包后应用起不来」级别的故障（ws 曾如此），
	// 所以两个消费者必须来自同一份定义。
	const externals = resolveMainBundleExternals();
	const staged = new Set(
		["win32"].flatMap((platform) => {
			const result = resolvePackagedNativeDependencies(new Set([platform]));
			return [...result.required, ...result.optional];
		}),
	);
	for (const dep of externals) {
		assert.ok(staged.has(dep), `${dep} 被标成 external 却没有任何平台会 stage 它`);
	}
});

test("keeps ws and koffi in the artifact", () => {
	for (const platform of ["win32"]) {
		const result = resolvePackagedNativeDependencies(new Set([platform]));
		assert.ok(result.required.includes("ws"), `${platform} 产物缺少 ws`);
		// 缺了 koffi，手机远程桌面在这个系统上只能看、不能操作。
		assert.ok(result.required.includes("koffi"), `${platform} 产物缺少 koffi`);
		assert.ok(result.asarUnpack.includes("node_modules/koffi/**/*"), `${platform} 的 koffi.node 没有被 unpack`);
	}
});

test("ships only the Windows koffi binaries", () => {
	const win32 = new Set(["win32"]);
	for (const kept of ["", "index.js", "build", "build/koffi", "build/koffi/win32_x64/koffi.node", "build\\koffi\\win32_arm64"]) {
		assert.equal(isForeignPrebuild("koffi", kept, win32), false, kept);
	}
	for (const dropped of [
		"build/koffi/darwin_arm64/koffi.node",
		"build/koffi/linux_x64/koffi.node",
		"build\\koffi\\musl_x64",
	]) {
		assert.equal(isForeignPrebuild("koffi", dropped, win32), true, dropped);
	}
	assert.equal(isForeignPrebuild("ws", "build/koffi/darwin_arm64", win32), false);
});

test("keeps platform-specific packages external regardless of build target", () => {
	// bundle 只构建一份：按平台过滤 external 会把原生模块打进 bundle 直接构建失败。
	const externals = resolveMainBundleExternals();
	assert.ok(externals.includes("koffi"));
	assert.ok(externals.includes("sherpa-onnx-win-x64"));
	assert.ok(!resolveMainBundleExternals({ speechInputEnabled: false }).includes("sherpa-onnx-win-x64"));
});
