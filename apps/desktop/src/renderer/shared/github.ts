/** Aperta 的 GitHub 仓库首页：「点 Star」的各处入口都打开这里。 */
export const VETTA_GITHUB_URL = "https://github.com/qubexa-ide/aperta-desktop";

/**
 * 文档正文随仓库分发，在 apps/docs-site/content/docs/en 下；站点域名由部署方自己决定，
 * 所以应用内的帮助入口先指向 GitHub 渲染后的源文件，HEAD 会解析到默认分支。
 */
export const VETTA_DOCS_URL = `${VETTA_GITHUB_URL}/blob/HEAD/apps/docs-site/content/docs/en`;

/** 反馈渠道之一：Bug 模板随仓库一起分发。 */
export const VETTA_BUG_REPORT_URL = `${VETTA_GITHUB_URL}/issues/new?template=bug-report.yml`;

/** 发布列表：只带最近约 10 版说明，落后更多版本时由这里看完整记录。 */
export const VETTA_RELEASES_URL = `${VETTA_GITHUB_URL}/releases`;

/** 贡献者榜单。 */
export const VETTA_CONTRIBUTORS_URL = `${VETTA_GITHUB_URL}/graphs/contributors`;

export function openApertaGithub(): void {
	void window.vetta.shell.openExternal(VETTA_GITHUB_URL);
}
