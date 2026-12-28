import assert from "node:assert/strict";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import {
	assertNotDowngrade,
	collectArtifacts,
	contentTypeFor,
	readReleaseVersion,
	stagedMetadataPrefix,
	validatePublishTarget,
	verifyRemoteMetadataVersions,
} from "./publish-update-artifacts-r2.mjs";

test("contentTypeFor publishes Windows packages with package media types", () => {
	assert.equal(contentTypeFor("Aperta Setup 1.2.3.exe"), "application/vnd.microsoft.portable-executable");
	assert.equal(contentTypeFor("Aperta-1.2.3-win-x64.msi"), "application/x-msi");
	assert.equal(contentTypeFor("Aperta-1.2.3-win-x64.zip"), "application/zip");
	assert.equal(contentTypeFor("latest-win-x64.yml"), "application/yaml");
	// 未识别的扩展名仍然按二进制上传，不会静默丢掉安装包。
	assert.equal(contentTypeFor("Aperta-1.2.3-win-x64.exe.blockmap"), "application/octet-stream");
});

test("stagedMetadataPrefix keeps pending metadata out of the live update directory", () => {
	assert.equal(stagedMetadataPrefix("desktop/stable", "1.2.3"), "desktop/stable/pending/1.2.3");
	assert.equal(stagedMetadataPrefix("", "1.2.3"), "pending/1.2.3");
});

test("collectArtifacts uploads updater files and matching Windows supplements before metadata", async () => {
	const directory = await mkdtemp(join(tmpdir(), "vetta-r2-publish-"));
	try {
		await Promise.all([
			writeFile(
				join(directory, "latest.yml"),
				"version: 1.2.3\nfiles:\n  - url: Aperta%20Setup%201.2.3.exe\npath: Aperta Setup 1.2.3.exe\n",
			),
			writeFile(join(directory, "Aperta Setup 1.2.3.exe"), "installer"),
			writeFile(join(directory, "Aperta Setup 1.2.3.exe.blockmap"), "blockmap"),
			writeFile(join(directory, "Aperta-1.2.3-win-x64.msi"), "msi"),
			writeFile(join(directory, "Aperta-1.2.3-win-x64.zip"), "zip"),
			writeFile(join(directory, "Aperta Setup 1.2.2.exe"), "stale"),
			writeFile(join(directory, "Aperta-1.2.2-win-x64.msi"), "stale"),
		]);

		assert.deepEqual(await collectArtifacts(directory), [
			"Aperta Setup 1.2.3.exe",
			"Aperta Setup 1.2.3.exe.blockmap",
			"Aperta-1.2.3-win-x64.msi",
			"Aperta-1.2.3-win-x64.zip",
			"latest.yml",
		]);
	} finally {
		await rm(directory, { recursive: true, force: true });
	}
});

test("collectArtifacts ignores updater metadata this fork does not build", async () => {
	const directory = await mkdtemp(join(tmpdir(), "vetta-r2-publish-"));
	try {
		await Promise.all([
			writeFile(join(directory, "latest-linux.yml"), "version: 1.2.3\npath: Aperta-1.2.3.AppImage\n"),
			writeFile(join(directory, "latest-mac.yml"), "version: 1.2.3\npath: Aperta-1.2.3-mac.zip\n"),
			writeFile(join(directory, "Aperta-1.2.3.AppImage"), "appimage"),
		]);

		await assert.rejects(() => collectArtifacts(directory), /no electron-updater metadata found/);
	} finally {
		await rm(directory, { recursive: true, force: true });
	}
});

test("collectArtifacts rejects metadata that points to a missing artifact", async () => {
	const directory = await mkdtemp(join(tmpdir(), "vetta-r2-publish-"));
	try {
		await writeFile(join(directory, "latest-win-arm64.yml"), "version: 1.2.3\npath: Aperta-1.2.3-win-arm64.exe\n");
		await assert.rejects(() => collectArtifacts(directory), /references missing artifact/);
	} finally {
		await rm(directory, { recursive: true, force: true });
	}
});

test("readReleaseVersion requires all updater metadata to use one valid version", async () => {
	const directory = await mkdtemp(join(tmpdir(), "vetta-r2-publish-"));
	try {
		await Promise.all([
			writeFile(join(directory, "latest.yml"), "version: 1.2.3\n"),
			writeFile(join(directory, "latest-win-arm64.yml"), "version: 1.2.4\n"),
		]);
		await assert.rejects(() => readReleaseVersion(directory), /exactly one version/);
	} finally {
		await rm(directory, { recursive: true, force: true });
	}
});

test("validatePublishTarget requires URL and R2 prefixes to match", () => {
	assert.throws(
		() =>
			validatePublishTarget({
				prefix: "desktop/test",
				updateUrl: "https://releases.example.com/desktop/stable",
				releaseVersion: "1.2.3",
				packageVersion: "1.2.3",
			}),
		/does not match/,
	);
});

test("validatePublishTarget rejects QA versions on stable and allows test", () => {
	assert.throws(
		() =>
			validatePublishTarget({
				prefix: "desktop/stable",
				updateUrl: "https://releases.example.com/desktop/stable",
				releaseVersion: "1.2.4",
				packageVersion: "1.2.3",
			}),
		/refusing QA version/,
	);
	assert.doesNotThrow(() =>
		validatePublishTarget({
			prefix: "desktop/test",
			updateUrl: "https://releases.example.com/desktop/test",
			releaseVersion: "1.2.4",
			packageVersion: "1.2.3",
		}),
	);
});

test("assertNotDowngrade allows equal/newer releases and rejects older releases", () => {
	assert.doesNotThrow(() =>
		assertNotDowngrade({
			releaseVersion: "1.2.3",
			remoteVersion: "1.2.3",
			metadataFile: "latest.yml",
		}),
	);
	assert.doesNotThrow(() =>
		assertNotDowngrade({
			releaseVersion: "1.3.0",
			remoteVersion: "1.2.99",
			metadataFile: "latest.yml",
		}),
	);
	assert.throws(
		() =>
			assertNotDowngrade({
				releaseVersion: "1.2.3",
				remoteVersion: "1.2.4",
				metadataFile: "latest.yml",
			}),
		/refusing to downgrade/,
	);
});

test("verifyRemoteMetadataVersions accepts missing metadata and rejects a newer remote channel", async () => {
	const responses = new Map([
		["latest.yml", new Response("not found", { status: 404 })],
		["latest-win-arm64.yml", new Response("version: 2.0.0\n", { status: 200 })],
	]);
	const fetchImpl = async (url) => responses.get(new URL(url).pathname.split("/").at(-1));

	await assert.rejects(
		() =>
			verifyRemoteMetadataVersions({
				updateUrl: "https://releases.example.com/desktop/stable",
				metadataFiles: ["latest.yml", "latest-win-arm64.yml"],
				releaseVersion: "1.9.9",
				fetchImpl,
			}),
		/refusing to downgrade latest-win-arm64.yml from 2.0.0 to 1.9.9/,
	);
});
