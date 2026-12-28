import { describe, expect, it } from "vitest";
import { selectReleaseNoteBody } from "./release-note-body";

const BILINGUAL = [
	"# Aperta 0.6.14",
	"<!-- release-status: released 2026-11-02 -->",
	"",
	"## English",
	"",
	"### New",
	"",
	"- Plugins can reuse the host's keycaps.",
	"",
	"## 中文",
	"",
	"### 新增",
	"",
	"- 插件可以复用宿主的快捷键键帽。",
	"",
	"**Full Changelog**: https://github.com/qubexa-ide/aperta-desktop/compare/v0.6.13...v0.6.14",
	"",
].join("\n");

describe("selectReleaseNoteBody", () => {
	it("只留英文段，中文段、标题与 Full Changelog 都不进正文", () => {
		expect(selectReleaseNoteBody(BILINGUAL)).toBe("### New\n\n- Plugins can reuse the host's keycaps.");
	});

	it("兼容 CRLF", () => {
		expect(selectReleaseNoteBody(BILINGUAL.replace(/\n/g, "\r\n"))).toBe(
			"### New\n\n- Plugins can reuse the host's keycaps.",
		);
	});

	it("语言分段标题大小写不敏感", () => {
		expect(selectReleaseNoteBody("## english\n\n- Lowercase heading.\n")).toBe("- Lowercase heading.");
	});

	// 0.6.13 之前的说明是单语正文，应用内照旧整段显示。
	it("没有语言分段时原样返回", () => {
		const legacy = "# Aperta 0.5.70\n<!-- release-status: released 2026-10-29 -->\n\n## 新增\n\n- 一条\n";
		expect(selectReleaseNoteBody(legacy)).toBe(legacy);
	});

	it("缺英文段时回落到另一段，而不是显示空白", () => {
		const chineseOnly = "## 中文\n\n### 新增\n\n- 只有中文。\n";
		expect(selectReleaseNoteBody(chineseOnly)).toBe("### 新增\n\n- 只有中文。");
	});
});
