import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import test from "node:test";
import {
	resolveDefaultTargets,
	resolveElectronBuilderPublishMode,
	resolveElectronBuilderTargets,
} from "./run-electron-builder.js";
import { WINDOWS_RELEASE_TARGETS } from "./windows-packaging-contract.mjs";

test("packaging refuses platforms outside Windows", () => {
	for (const platform of ["mac", "linux"]) {
		assert.throws(() => resolveDefaultTargets(platform), /Unsupported desktop build platform/);
		assert.throws(
			() => resolveElectronBuilderTargets(platform, ["inno"]),
			/The inno target requires a Windows build/,
		);
	}
});

test("desktop package scripts expose no macOS or Linux build entries", async () => {
	const packageJson = JSON.parse(await readFile(join(import.meta.dirname, "../package.json"), "utf8"));
	const offenders = Object.keys(packageJson.scripts).filter((name) => /(?:^|:)(?:mac|linux|bwrap)(?::|$)/.test(name));
	assert.deepEqual(offenders, []);
});

test("electron-builder never publishes unless the caller explicitly opts in", () => {
	assert.equal(resolveElectronBuilderPublishMode(undefined), "never");
	assert.equal(resolveElectronBuilderPublishMode("always"), "always");
});

test("Windows release builds Inno, MSI, and ZIP without exposing Inno to electron-builder", () => {
	assert.deepEqual(resolveDefaultTargets("win"), WINDOWS_RELEASE_TARGETS);
	assert.deepEqual(resolveElectronBuilderTargets("win", WINDOWS_RELEASE_TARGETS), {
		targets: ["dir", "msi", "zip"],
		usesInno: true,
	});
	assert.throws(
		() => resolveElectronBuilderTargets("linux", ["inno"]),
		/The inno target requires a Windows build/,
	);
});

test("package scripts can build every Windows format independently", async () => {
	const packageJson = JSON.parse(await readFile(join(import.meta.dirname, "../package.json"), "utf8"));
	const scripts = packageJson.scripts;
	const expectedTargets = {
		"package:win:inno": "inno",
		"package:win:msi": "msi",
		"package:win:portable": "portable",
		"package:win:zip": "zip",
	};

	assert.match(scripts["package:win"], /--platform win$/);
	assert.equal(scripts["dist:win"], "bun run package:win");
	assert.equal(scripts["package:win:test"], "cross-env VETTA_BUILD_ENV=test bun run package:win");
	for (const [scriptName, target] of Object.entries(expectedTargets)) {
		assert.match(scripts[scriptName], new RegExp(`--platform win --target ${target}$`));
		assert.equal(scripts[`dist:${scriptName.slice("package:".length)}`], `bun run ${scriptName}`);
		assert.equal(
			scripts[`${scriptName}:test`],
			`cross-env VETTA_BUILD_ENV=test bun run ${scriptName}`,
		);
	}
	assert.equal(scripts["dist:win:test"], "bun run package:win:test");
});
