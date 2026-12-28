import assert from "node:assert/strict";
import { mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { parse } from "yaml";
import {
	parsePlatforms,
	preparePromotion,
	verifyLiveFeed,
	verifyStoredArtifacts,
} from "./promote-update-metadata-r2.mjs";

const sha = (text) => Buffer.from(text).toString("base64");
const hex = (text) => Buffer.from(text).toString("hex");

function metadata(version, files) {
	return [
		`version: ${version}`,
		"files:",
		...files.flatMap(({ url, sha512, size }) => [`  - url: ${url}`, `    sha512: ${sha512}`, `    size: ${size}`]),
		`path: ${files[0].url}`,
		`sha512: ${files[0].sha512}`,
	].join("\n");
}

async function withStagedMetadata(files, run) {
	const directory = await mkdtemp(join(tmpdir(), "vetta-promote-test-"));
	try {
		await Promise.all(Object.entries(files).map(([name, text]) => writeFile(join(directory, name), text)));
		await run(directory);
	} finally {
		await rm(directory, { recursive: true, force: true });
	}
}

const stagedWindows = {
	"latest-win-x64.yml": metadata("1.2.3", [{ url: "Aperta-1.2.3-win-x64.exe", sha512: sha("win"), size: 3 }]),
	"latest-win-arm64.yml": metadata("1.2.3", [
		{ url: "Aperta-1.2.3-win-arm64.exe", sha512: sha("win-arm"), size: 3 },
	]),
};

test("parsePlatforms deduplicates and rejects unknown platforms", () => {
	assert.deepEqual(parsePlatforms(" Windows, windows "), ["windows"]);
	assert.throws(() => parsePlatforms("mac"), /unknown platform\(s\): mac; use windows/);
	assert.throws(() => parsePlatforms("linux"), /unknown platform\(s\): linux; use windows/);
	assert.throws(() => parsePlatforms("ios"), /unknown platform/);
	assert.throws(() => parsePlatforms(" , "), /no platform selected/);
});

test("preparePromotion merges both Windows architectures and lists referenced installers", async () => {
	await withStagedMetadata(stagedWindows, async (directory) => {
		const plan = await preparePromotion({ directory, version: "1.2.3", platforms: ["windows"] });
		assert.deepEqual(
			plan.map(({ fileName, artifacts }) => [fileName, artifacts.map(({ name }) => name)]),
			[["latest.yml", ["Aperta-1.2.3-win-x64.exe", "Aperta-1.2.3-win-arm64.exe"]]],
		);
		assert.equal(plan[0].artifacts[0].sha512, hex("win"));
		const merged = parse(await readFile(join(directory, "latest.yml"), "utf8"));
		assert.equal(merged.files.length, 2);
		assert.deepEqual((await readdir(directory)).sort(), ["latest.yml"]);
	});
});

test("preparePromotion refuses to promote a feed with one architecture missing", async () => {
	const { "latest-win-arm64.yml": _omitted, ...partial } = stagedWindows;
	await withStagedMetadata(partial, async (directory) => {
		await assert.rejects(
			preparePromotion({ directory, version: "1.2.3", platforms: ["windows"] }),
			/missing latest-win-arm64\.yml/,
		);
	});
});

test("preparePromotion rejects staged metadata from another version", async () => {
	await withStagedMetadata(stagedWindows, async (directory) => {
		await assert.rejects(
			preparePromotion({ directory, version: "1.2.4", platforms: ["windows"] }),
			/has version 1\.2\.3, expected 1\.2\.4/,
		);
	});
});

test("verifyStoredArtifacts requires installers on R2 with matching sha512 and size", async () => {
	const plan = [{ fileName: "latest.yml", artifacts: [{ name: "a.exe", sha512: hex("a"), size: 1 }] }];
	await verifyStoredArtifacts(plan, async () => ({ ContentLength: 1, Metadata: { sha512: hex("a") } }));
	await assert.rejects(verifyStoredArtifacts(plan, async () => undefined), /not on R2/);
	await assert.rejects(
		verifyStoredArtifacts(plan, async () => ({ ContentLength: 1, Metadata: { sha512: hex("b") } })),
		/does not match the sha512/,
	);
	await assert.rejects(
		verifyStoredArtifacts(plan, async () => ({ ContentLength: 2, Metadata: { sha512: hex("a") } })),
		/is 2 bytes/,
	);
});

test("verifyLiveFeed retries while the CDN still serves the previous metadata", async () => {
	let calls = 0;
	const delays = [];
	const result = await verifyLiveFeed({
		updateUrl: "https://releases.example.com/desktop/stable",
		version: "1.2.3",
		metadataFiles: ["latest.yml"],
		verify: async ({ env, metadataFiles }) => {
			calls += 1;
			assert.equal(env.VETTA_UPDATE_PROVIDER, "generic");
			assert.deepEqual(metadataFiles, ["latest.yml"]);
			if (calls < 3) throw new Error("latest.yml has version 1.2.2");
			return "ok";
		},
		delay: async (milliseconds) => delays.push(milliseconds),
	});
	assert.equal(result, "ok");
	assert.deepEqual(delays, [20_000, 20_000]);

	await assert.rejects(
		verifyLiveFeed({
			updateUrl: "https://releases.example.com/desktop/stable",
			version: "1.2.3",
			metadataFiles: ["latest.yml"],
			attempts: 2,
			verify: async () => {
				throw new Error("still stale");
			},
			delay: async () => undefined,
		}),
		/still stale/,
	);
});
