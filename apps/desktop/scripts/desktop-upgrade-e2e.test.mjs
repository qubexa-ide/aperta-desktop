import assert from "node:assert/strict";
import { test } from "node:test";
import { artifactMatches, baselineArtifactName, compareVersions, metadataFile } from "./desktop-upgrade-e2e.mjs";

test("selects the Windows metadata used by electron-updater", () => {
	assert.equal(metadataFile(), "latest.yml");
});

test("compares semantic desktop versions", () => {
	assert.equal(compareVersions("0.5.47", "0.5.46") > 0, true);
	assert.equal(compareVersions("1.0.0", "1.0.0"), 0);
	assert.equal(compareVersions("1.0.0", "1.1.0") < 0, true);
});

test("uses stable Windows artifact names for baseline installation", () => {
	const stableArtifactPattern = /^Aperta-0\.5\.46-win-x64\.exe$/;
	const name = baselineArtifactName("0.5.46");
	assert.match(name, stableArtifactPattern);
	assert.equal(artifactMatches(name), true);
	// 已下线的平台产物名不会再被当成升级基线，否则 CI 会去下载不存在的安装包。
	for (const artifactName of ["Aperta-0.5.46-mac.zip", "Aperta-0.5.46.AppImage", "Aperta-0.5.46.tar.gz"]) {
		assert.equal(artifactMatches(artifactName), false, artifactName);
	}
});
