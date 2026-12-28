import { BrandMark } from "@/components/brand-mark";
import { getDocsMessages, type DocsLanguage } from "@/lib/i18n";
import { site } from "@/lib/site";
import type { BaseLayoutProps } from "fumadocs-ui/layouts/shared";

const DiscussionsGlyph = (
	<svg viewBox="0 0 16 16" fill="currentColor" width="16" height="16" aria-hidden="true">
		<path d="M8 0c4.42 0 8 3.13 8 7 0 3.87-3.58 7-8 7a9.6 9.6 0 0 1-2.6-.36L0 16l1.35-4.05A6.7 6.7 0 0 1 0 7c0-3.87 3.58-7 8-7Z" />
	</svg>
);

export function baseOptions(language: DocsLanguage): BaseLayoutProps {
	const text = getDocsMessages(language);

	return {
		nav: {
			title: <BrandMark language={language} />,
			url: "/",
			transparentMode: "none",
		},
		githubUrl: site.githubUrl,
		links: [
			{
				type: "icon",
				url: site.discordUrl,
				text: "Discussions",
				label: "Discussions",
				icon: DiscussionsGlyph,
				external: true,
			},
			{
				text: text.downloadApp,
				url: site.downloadUrl,
				external: true,
			},
		],
	};
}
