import { LAUNCH_TIPS, openLaunchTipsReplay, selectLatestLaunchTips } from "@domains/launch-tips";
import { openApertaGithub, VETTA_CONTRIBUTORS_URL } from "@shared/github";
import { useAppIcon } from "@shared/hooks/useAppIcon";
import { useUpdateCheckerModel } from "@shared/hooks/useUpdateCheckerModel";
import { UpdateCheckerAction } from "@aperta-org/theme-ui/overlays";
import { type AboutSettingsLink, AboutSettingsView } from "@aperta-org/theme-ui/settings";
import { useTranslation } from "react-i18next";
import { useAppIconPreview } from "../useAppIconPreview";
import { SETTINGS_SECTION } from "../registry";
import { useSettingsPageHeader } from "./useSettingsPageHeader";
import { SquircleIcon } from "./SquircleIcon";

function openExternal(url: string): () => void {
	return () => void window.vetta.shell.openExternal(url);
}

export function AboutSettings(): JSX.Element {
	const { t } = useTranslation("settings");
	const { iconId } = useAppIcon();
	const iconPreview = useAppIconPreview(iconId);
	const updates = useUpdateCheckerModel();
	useSettingsPageHeader({ title: t("tabAbout") });
	const launchTips = updates.currentVersion
		? selectLatestLaunchTips(LAUNCH_TIPS, updates.currentVersion)
		: undefined;

	const links: AboutSettingsLink[] = [
		{
			id: "github",
			icon: <span aria-hidden className="icon-[mdi--github] size-4" />,
			title: t("githubStar"),
			actionLabel: t("githubStarAction"),
			onOpen: openApertaGithub,
		},
		{
			id: "contributors",
			icon: <span aria-hidden className="icon-[mdi--account-group-outline] size-4" />,
			title: t("aboutContributors"),
			actionLabel: t("aboutContributorsAction"),
			onOpen: openExternal(VETTA_CONTRIBUTORS_URL),
		},
	];

	return (
		<AboutSettingsView
			appIcon={<SquircleIcon src={iconPreview} className="size-20" />}
			appName="Aperta"
			versionText={updates.currentVersion ? t("aboutVersion", { version: updates.currentVersion }) : ""}
			labels={{
				version: t(SETTINGS_SECTION["about-version"].titleKey),
				community: t(SETTINGS_SECTION["about-community"].titleKey),
				currentVersion: t("appVersion"),
			}}
			sections={{
				version: SETTINGS_SECTION["about-version"],
				community: SETTINGS_SECTION["about-community"],
			}}
			updatesAction={
				<UpdateCheckerAction
					checking={updates.checking}
					labels={updates.labels}
					onCheck={updates.onCheck}
					onViewCurrent={updates.onViewCurrent}
					phase={updates.phase}
					progress={updates.progress}
				/>
			}
			launchTipsAction={
				launchTips
					? {
							title: t("aboutLaunchTips"),
							actionLabel: t("aboutLaunchTipsReplay"),
							onReplay: openLaunchTipsReplay,
						}
					: undefined
			}
			links={links}
		/>
	);
}
