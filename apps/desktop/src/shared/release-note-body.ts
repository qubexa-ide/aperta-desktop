/**
 * 双语发布说明只取英文段。
 *
 * `.github/release-notes/v<版本>.md` 同时是 GitHub Release 正文和安装包里的「本版本功能」：
 * Release 页面上「## English」「## 中文」两段都显示，应用内只留英文那一段。
 * 界面已没有语言可选，所以这里不再按语言分支，只认这两个语言分段标题，
 * 用来把中文段从应用内正文里剔掉。旧版本的说明没有语言分段，原样返回，保持原有行为。
 */

/** 语言分段标题的归类：英文段进应用内正文，其他语言的段落只为剔除而识别。 */
type SectionKey = "en" | "other";

const SECTION_BY_HEADING: Record<string, SectionKey> = { english: "en", 中文: "other" };

const FOOTER = /^\*\*Full Changelog\*\*:/;

export function selectReleaseNoteBody(markdown: string): string {
	const sections: string[][] = [];
	let englishSection: string[] | undefined;
	let current: string[] | null = null;

	for (const line of markdown.replace(/\r\n/g, "\n").split("\n")) {
		const heading = /^##\s+(.+?)\s*$/.exec(line);
		const key = heading ? SECTION_BY_HEADING[heading[1].trim().toLowerCase()] : undefined;
		if (key) {
			current = [];
			sections.push(current);
			if (key === "en") englishSection = current;
			continue;
		}
		// 段外内容（标题、发布状态标记、文末 Full Changelog）不属于任何一段。
		if (!current || FOOTER.test(line)) continue;
		current.push(line);
	}

	if (sections.length === 0) return markdown;
	// 没有英文段时退回第一段：宁可显示另一种语言的正文，也不让对话框空着。
	const chosen = englishSection ?? sections[0] ?? [];
	return chosen.join("\n").trim();
}
