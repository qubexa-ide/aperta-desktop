import assert from "node:assert/strict";
import test from "node:test";
import { DESKTOP_UPDATE_METADATA_FILES, resolveUpdateFeedBase, verifyUpdateFeed } from "./verify-update-feed.mjs";

const version = "0.5.46";
const artifacts = [`Aperta-${version}-win-x64.exe`, `Aperta-${version}-win-arm64.exe`];
const metadata = {
	"latest.yml": `version: ${version}\npath: ${artifacts[0]}\nfiles:\n${artifacts
		.map((name) => `  - url: ${name}\n    sha512: test\n`)
		.join("")}`,
};

function createFetch() {
	const calls = [];
	return {
		calls,
		fetchImpl: async (url, init) => {
			calls.push({ url, method: init.method });
			const fileName = new URL(url).pathname.split("/").at(-1);
			if (fileName in metadata) return { ok: true, status: 200, text: async () => metadata[fileName] };
			if (artifacts.includes(fileName)) return { ok: true, status: 200, text: async () => "" };
			// 线上 feed 只有本 fork 真正发布的清单与安装包，其余按 404 处理。
			return { ok: false, status: 404, text: async () => "not found" };
		},
	};
}

test("resolves provider-specific public feed bases", () => {
	assert.equal(
		resolveUpdateFeedBase({
			env: { VETTA_UPDATE_PROVIDER: "generic", VETTA_UPDATE_URL: "https://updates.example.com/desktop/stable" },
			version,
		}),
		"https://updates.example.com/desktop/stable/",
	);
	assert.equal(
		resolveUpdateFeedBase({
			env: {
				VETTA_UPDATE_PROVIDER: "github",
				VETTA_UPDATE_GITHUB_OWNER: "qubexa-ide",
				VETTA_UPDATE_GITHUB_REPO: "aperta-desktop",
			},
			version,
		}),
		"https://github.com/qubexa-ide/aperta-desktop/releases/download/v0.5.46/",
	);
});

test("accepts a Git tag version with the leading v", () => {
	assert.equal(
		resolveUpdateFeedBase({
			env: {
				VETTA_UPDATE_PROVIDER: "github",
				VETTA_UPDATE_GITHUB_OWNER: "qubexa-ide",
				VETTA_UPDATE_GITHUB_REPO: "aperta-desktop",
			},
			version: "v0.5.46",
		}),
		"https://github.com/qubexa-ide/aperta-desktop/releases/download/v0.5.46/",
	);
});

// 各架构的 latest-win-<arch>.yml 只存在于 R2 的 pending 目录，发布前会合并成单一
// latest.yml。按 mac/linux 清单去公开 feed 上找，只会让校验必然失败。
test("checks the single published manifest and everything it references", async () => {
	assert.deepEqual([...DESKTOP_UPDATE_METADATA_FILES], ["latest.yml"]);

	const fake = createFetch();
	const result = await verifyUpdateFeed({
		env: { VETTA_UPDATE_PROVIDER: "generic", VETTA_UPDATE_URL: "https://updates.example.com/desktop/stable" },
		version,
		fetchImpl: fake.fetchImpl,
		retryDelayMs: 0,
	});
	assert.deepEqual(result.metadataFiles, ["latest.yml"]);
	assert.deepEqual(result.artifacts, [
		"https://updates.example.com/desktop/stable/Aperta-0.5.46-win-x64.exe",
		"https://updates.example.com/desktop/stable/Aperta-0.5.46-win-arm64.exe",
	]);
	assert.deepEqual(
		fake.calls.map((call) => `${call.method} ${call.url.split("/").at(-1)}`),
		[
			"GET latest.yml",
			"HEAD Aperta-0.5.46-win-x64.exe",
			"HEAD Aperta-0.5.46-win-arm64.exe",
		],
	);
});

test("falls back to a ranged GET when a CDN rejects HEAD", async () => {
	const fake = createFetch();
	const fetchImpl = async (url, init) => {
		if (init.method === "HEAD") return { ok: false, status: 405, text: async () => "" };
		return fake.fetchImpl(url, init);
	};
	await verifyUpdateFeed({
		env: { VETTA_UPDATE_PROVIDER: "generic", VETTA_UPDATE_URL: "https://updates.example.com/desktop/stable" },
		version,
		metadataFiles: ["latest.yml"],
		fetchImpl,
		retryDelayMs: 0,
	});
	assert.ok(fake.calls.some((call) => call.method === "GET" && call.url.endsWith("win-arm64.exe")));
});

test("rejects a feed that serves a different release version", async () => {
	const fake = createFetch();
	await assert.rejects(
		verifyUpdateFeed({
			env: { VETTA_UPDATE_PROVIDER: "generic", VETTA_UPDATE_URL: "https://updates.example.com/desktop/stable" },
			version: "0.5.47",
			fetchImpl: fake.fetchImpl,
			retryDelayMs: 0,
		}),
		/expected 0\.5\.47/,
	);
});
