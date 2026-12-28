import assert from "node:assert/strict";
import test from "node:test";
import {
	createOpenSourceBuildEnvironment,
	validateDesktopBuildEnvironment,
} from "./desktop-build-environment.mjs";

const windowsEnv = {
	VETTA_UPDATE_PROVIDER: "generic",
	VETTA_VENDOR_PLATFORM: "win32-x64",
};

const openSourceEnv = createOpenSourceBuildEnvironment({
	VETTA_VENDOR_PLATFORM: "win32-x64",
});

test("accepts a Windows build with a generic updater", () => {
	const config = validateDesktopBuildEnvironment({ env: windowsEnv, platform: "win32", arch: "x64" });
	assert.equal(config.updateConfig.provider, "generic");
	assert.deepEqual(config.platformTags, ["win32-x64"]);
});

test("creates deterministic open-source defaults while preserving fork coordinates", () => {
	const env = createOpenSourceBuildEnvironment({
		VETTA_SERVER_URL: "https://commercial.example.com",
		VETTA_UPDATE_GITHUB_OWNER: "example",
		VETTA_UPDATE_GITHUB_REPO: "example-desktop",
		VETTA_OPEN_MARKETPLACE_REPOSITORY: "example/marketplace",
	});
	assert.equal(env.VETTA_CLOUD_ENABLED, undefined);
	assert.equal(env.VETTA_SERVER_URL, "");
	assert.equal(env.VETTA_UPDATE_PROVIDER, "github");
	assert.equal(env.VETTA_UPDATE_GITHUB_OWNER, "example");
	assert.equal(env.VETTA_OPEN_MARKETPLACE_REPOSITORY, "example/marketplace");
});

test("accepts an open-source Windows build", () => {
	const config = validateDesktopBuildEnvironment({ env: openSourceEnv, platform: "win32", arch: "x64" });
	assert.equal(config.updateConfig.provider, "github");
	assert.deepEqual(config.platformTags, ["win32-x64"]);
});

test("rejects macOS and Linux platform tags", () => {
	for (const tag of ["darwin-arm64", "darwin-x64", "linux-x64", "linux-arm64"]) {
		assert.throws(
			() => validateDesktopBuildEnvironment({ env: { ...openSourceEnv, VETTA_VENDOR_PLATFORM: tag } }),
			(error) => {
				assert.match(error.message, new RegExp(`unsupported platform "${tag}"`));
				assert.doesNotMatch(error.message, /APPLE_|MACOS_/);
				return true;
			},
		);
	}
});

test("does not supply a hard-coded marketplace in open-source build environments", () => {
	assert.equal(createOpenSourceBuildEnvironment({}).VETTA_OPEN_MARKETPLACE_REPOSITORY, undefined);
	assert.equal(createOpenSourceBuildEnvironment({ VETTA_OPEN_MARKETPLACE_REPOSITORY: "" }).VETTA_OPEN_MARKETPLACE_REPOSITORY, "");
});

test("validates GitHub source overrides", () => {
	for (const env of [windowsEnv, openSourceEnv]) {
		assert.doesNotThrow(() => validateDesktopBuildEnvironment({ env: { ...env, VETTA_OPEN_MARKETPLACE_REPOSITORY: "example/catalog" } }));
		assert.throws(() => validateDesktopBuildEnvironment({ env: { ...env, VETTA_OPEN_MARKETPLACE_REPOSITORY: "https://invalid.example/catalog" } }), /VETTA_OPEN_MARKETPLACE_REPOSITORY/);
		assert.doesNotThrow(() => validateDesktopBuildEnvironment({ env: { ...env, VETTA_OPEN_MARKETPLACE_REPOSITORY: "" } }));
	}
});

test("rejects removed server urls and reports all independent problems", () => {
	assert.throws(
		() =>
			validateDesktopBuildEnvironment({
				env: {
					VETTA_SERVER_URL: "https://api.example.com/api/v1",
					VETTA_SHOW_UI_THEME: "yes",
					VETTA_VENDOR_PLATFORM: "win32-ia32",
				},
			}),
		(error) => {
			assert.match(error.message, /VETTA_SERVER_URL is no longer supported/);
			assert.match(error.message, /VETTA_SHOW_UI_THEME/);
			assert.match(error.message, /win32-ia32/);
			return true;
		},
	);
});

test("rejects server urls in any build", () => {
	for (const env of [windowsEnv, openSourceEnv]) {
		assert.throws(
			() => validateDesktopBuildEnvironment({ env: { ...env, VETTA_SERVER_URL: "https://api.example.com" } }),
			/VETTA_SERVER_URL is no longer supported/,
		);
		assert.throws(
			() => validateDesktopBuildEnvironment({ env: { ...env, VETTA_SITE_URL: "https://www.example.com" } }),
			/VETTA_SITE_URL is no longer supported/,
		);
	}
});

test("requires a secure production updater and valid GitHub coordinates", () => {
	assert.throws(
		() =>
			validateDesktopBuildEnvironment({
				env: { ...windowsEnv, VETTA_UPDATE_URL: "http://releases.example.com/desktop/stable" },
			}),
		/VETTA_UPDATE_URL must use https/,
	);
	assert.throws(
		() =>
			validateDesktopBuildEnvironment({
				env: { ...openSourceEnv, VETTA_UPDATE_GITHUB_OWNER: "invalid/owner" },
			}),
		/VETTA_UPDATE_GITHUB_OWNER/,
	);
});

test("rejects removed PostHog and Sentry settings without exposing values", () => {
	for (const key of ["VETTA_POSTHOG_KEY", "VETTA_SENTRY_DSN", "VETTA_SENTRY_AUTH_TOKEN"]) {
		assert.throws(
			() => validateDesktopBuildEnvironment({ env: { ...windowsEnv, [key]: "do-not-print" } }),
			(error) => {
				assert.match(error.message, new RegExp(`${key} is no longer supported`));
				assert.doesNotMatch(error.message, /do-not-print/);
				return true;
			},
		);
	}
});
