import type { SettingsTab } from "@shared/store/atoms";

export type SettingsTabLabelKey =
	| "tabUsage"
	| "tabGeneral"
	| "tabLauncher"
	| "tabAppearance"
	| "tabContext"
	| "tabSwarm"
	| "tabModels"
	| "tabIm"
	| "tabWebhook"
	| "tabSpaces"
	| "tabArchive"
	| "tabShortcuts"
	| "tabAppshot"
	| "tabEnvironment"
	| "tabStorage"
	| "tabExtensions"
	| "tabKnowledge"
	| "tabPet"
	| "tabPermissions"
	| "tabRemote"
	| "tabSshHosts"
	| "tabExperimental"
	| "tabAbout";

export interface SettingsTabRegistration {
	key: SettingsTab;
	label: string;
	labelKey: SettingsTabLabelKey;
	icon: string;
	/** 图标底衬的 token 类；侧栏把它当图标底色，图标本身用白前景压在上面。 */
	iconBackgroundClass: string;
	/** 侧栏分组；缺省表示不归组，始终排在所有分组之后。 */
	group?: SettingsTabGroupKey;
	macOnly?: boolean;
	windowsOnly?: boolean;
	/** 侧栏标签显示 BETA 徽标 */
	beta?: boolean;
}

export type SettingsTabGroupKey = "app" | "agent" | "connection" | "data";

export type SettingsTabGroupLabelKey = "navGroupApp" | "navGroupAgent" | "navGroupConnection" | "navGroupData";

export interface SettingsTabGroupRegistration {
	key: SettingsTabGroupKey;
	labelKey: SettingsTabGroupLabelKey;
}

/** 侧栏分组及分组顺序；组内顺序由 SETTINGS_TABS 的注册顺序决定。 */
export const SETTINGS_TAB_GROUPS: readonly SettingsTabGroupRegistration[] = [
	{ key: "app", labelKey: "navGroupApp" },
	{ key: "agent", labelKey: "navGroupAgent" },
	{ key: "connection", labelKey: "navGroupConnection" },
	{ key: "data", labelKey: "navGroupData" },
] as const;

export interface SettingsSectionRegistration {
	id: string;
	tab: SettingsTab;
	title: string;
	titleKey?: string;
}

export const SETTINGS_TABS: readonly SettingsTabRegistration[] = [
	// 分组顺序 = 侧栏顺序：应用 → Agent → 连接 → 数据与系统 → 不归组的尾段。
	{
		key: "usage",
		label: "Usage",
		labelKey: "tabUsage",
		icon: "icon-[solar--chart-2-linear]",
		iconBackgroundClass: "bg-settings-icon-4",
		group: "app",
	},
	{
		key: "general",
		label: "General",
		labelKey: "tabGeneral",
		icon: "icon-[mdi--cog-outline]",
		iconBackgroundClass: "bg-settings-icon-1",
		group: "app",
	},
	// ⌘T 面板没有常驻入口，放在靠前的位置让人能发现它。
	{
		key: "launcher",
		label: "Launcher",
		labelKey: "tabLauncher",
		icon: "icon-[solar--rocket-2-linear]",
		iconBackgroundClass: "bg-settings-icon-7",
		group: "app",
	},
	{
		key: "appearance",
		label: "Appearance",
		labelKey: "tabAppearance",
		icon: "icon-[mdi--palette-outline]",
		iconBackgroundClass: "bg-settings-icon-8",
		group: "app",
	},
	{
		key: "shortcuts",
		label: "Shortcuts",
		labelKey: "tabShortcuts",
		icon: "icon-[mdi--keyboard-outline]",
		iconBackgroundClass: "bg-settings-icon-2",
		group: "app",
	},
	{
		key: "appshot",
		label: "App Snapshot",
		labelKey: "tabAppshot",
		icon: "icon-[mdi--monitor-screenshot]",
		iconBackgroundClass: "bg-settings-icon-3",
		group: "app",
		macOnly: true,
	},
	{
		key: "pet",
		label: "Aperta Vivi",
		labelKey: "tabPet",
		icon: "icon-[mdi--paw-outline]",
		iconBackgroundClass: "bg-settings-icon-6",
		group: "app",
	},
	{
		key: "about",
		label: "About Aperta",
		labelKey: "tabAbout",
		icon: "icon-[mdi--information-outline]",
		iconBackgroundClass: "bg-settings-icon-4",
		group: "app",
	},
	{
		key: "context",
		label: "Agent",
		labelKey: "tabContext",
		icon: "icon-[mdi--robot-outline]",
		iconBackgroundClass: "bg-settings-icon-1",
		group: "agent",
	},
	{
		key: "swarm",
		label: "Swarm mode",
		labelKey: "tabSwarm",
		icon: "icon-[mdi--hexagon-multiple-outline]",
		iconBackgroundClass: "bg-settings-icon-6",
		group: "agent",
	},
	{
		key: "models",
		label: "Models",
		labelKey: "tabModels",
		icon: "icon-[mdi--brain]",
		iconBackgroundClass: "bg-settings-icon-8",
		group: "agent",
	},
	{
		key: "knowledge",
		label: "Knowledge Base",
		labelKey: "tabKnowledge",
		icon: "icon-[mdi--database-outline]",
		iconBackgroundClass: "bg-settings-icon-3",
		group: "agent",
	},
	{
		key: "permissions",
		label: "Permissions",
		labelKey: "tabPermissions",
		icon: "icon-[mdi--shield-lock-outline]",
		iconBackgroundClass: "bg-settings-icon-4",
		group: "agent",
		macOnly: true,
	},
	{
		key: "experimental",
		label: "Experimental",
		labelKey: "tabExperimental",
		icon: "icon-[solar--test-tube-linear]",
		iconBackgroundClass: "bg-settings-icon-7",
		group: "agent",
	},
	{
		key: "remote",
		label: "Remote access",
		labelKey: "tabRemote",
		icon: "icon-[solar--smartphone-rotate-angle-linear]",
		iconBackgroundClass: "bg-settings-icon-2",
		group: "connection",
	},
	{
		key: "sshHosts",
		label: "SSH hosts",
		labelKey: "tabSshHosts",
		icon: "icon-[solar--server-linear]",
		iconBackgroundClass: "bg-settings-icon-5",
		group: "connection",
	},
	// MCP 管理已迁至侧栏「扩展 → 连接器」
	{
		key: "im",
		label: "Claw",
		labelKey: "tabIm",
		icon: "icon-[mdi--message-text-outline]",
		iconBackgroundClass: "bg-settings-icon-7",
		group: "connection",
	},
	{
		key: "webhook",
		label: "Webhook",
		labelKey: "tabWebhook",
		icon: "icon-[mdi--webhook]",
		iconBackgroundClass: "bg-settings-icon-6",
		group: "connection",
	},
	{
		key: "storage",
		label: "Storage",
		labelKey: "tabStorage",
		icon: "icon-[solar--ssd-square-linear]",
		iconBackgroundClass: "bg-settings-icon-6",
		group: "data",
	},
	{
		key: "environment",
		label: "Environment",
		labelKey: "tabEnvironment",
		icon: "icon-[mdi--package-variant-closed]",
		iconBackgroundClass: "bg-settings-icon-5",
		group: "data",
	},
	{
		key: "spaces",
		label: "Workspaces",
		labelKey: "tabSpaces",
		icon: "icon-[solar--widget-linear]",
		iconBackgroundClass: "bg-settings-icon-1",
		group: "data",
	},
	{
		key: "archive",
		label: "Archived",
		labelKey: "tabArchive",
		icon: "icon-[mdi--archive-outline]",
		iconBackgroundClass: "bg-settings-icon-3",
		group: "data",
	},
	{
		key: "extensions",
		label: "More options",
		labelKey: "tabExtensions",
		icon: "icon-[solar--menu-dots-circle-linear]",
		iconBackgroundClass: "bg-settings-icon-2",
	},
] as const;

export const SETTINGS_SECTIONS = [
	{ tab: "usage", id: "usage-overview", title: "Overview", titleKey: "section_usage-overview" },
	{ tab: "usage", id: "usage-trend", title: "Usage trend", titleKey: "section_usage-trend" },
	{ tab: "usage", id: "usage-models", title: "By model", titleKey: "section_usage-models" },
	{ tab: "usage", id: "usage-heatmap", title: "Daily activity", titleKey: "section_usage-heatmap" },
	{ tab: "general", id: "general-basics", title: "Basics", titleKey: "section_general-basics" },
	{ tab: "general", id: "general-notifications", title: "Notifications", titleKey: "section_general-notifications" },
	{
		tab: "general",
		id: "general-sandbox",
		title: "Folders the sandbox can access",
		titleKey: "section_general-sandbox",
	},
	{ tab: "general", id: "general-network", title: "Network proxy", titleKey: "section_general-network" },
	{ tab: "general", id: "general-app", title: "App", titleKey: "section_general-app" },
	{ tab: "general", id: "general-developer", title: "Developer", titleKey: "section_general-developer" },
	{ tab: "about", id: "about-version", title: "Version", titleKey: "section_about-version" },
	{ tab: "about", id: "about-community", title: "Community & links", titleKey: "section_about-community" },
	{ tab: "launcher", id: "launcher-features", title: "What it does", titleKey: "section_launcher-features" },
	{ tab: "launcher", id: "launcher-shortcut", title: "Shortcut", titleKey: "section_launcher-shortcut" },
	{ tab: "remote", id: "remote-devices", title: "Paired phones", titleKey: "section_remote-devices" },
	{ tab: "remote", id: "remote-pairing", title: "Add a phone", titleKey: "section_remote-pairing" },
	{ tab: "remote", id: "remote-cloud", title: "Away from home", titleKey: "section_remote-cloud" },
	{ tab: "sshHosts", id: "ssh-hosts-list", title: "Host list", titleKey: "section_ssh-hosts-list" },
	{ tab: "appearance", id: "appearance-mode", title: "Appearance Mode", titleKey: "section_appearance-mode" },
	{ tab: "appearance", id: "appearance-ui-theme", title: "Interface theme", titleKey: "section_appearance-ui-theme" },
	{ tab: "appearance", id: "appearance-theme", title: "Theme colors", titleKey: "section_appearance-theme" },
	{ tab: "appearance", id: "appearance-ui-zoom", title: "Interface Size", titleKey: "section_appearance-ui-zoom" },
	{
		tab: "appearance",
		id: "appearance-chat-background",
		title: "Chat appearance",
		titleKey: "section_appearance-chat-background",
	},
	{ tab: "appearance", id: "appearance-ornament", title: "Ornament", titleKey: "section_appearance-ornament" },
	{ tab: "appearance", id: "appearance-texture", title: "Texture", titleKey: "section_appearance-texture" },
	{ tab: "appearance", id: "appearance-app-icon", title: "App Icon", titleKey: "section_appearance-app-icon" },
	{ tab: "appearance", id: "appearance-language", title: "Language", titleKey: "section_appearance-language" },
	{ tab: "models", id: "models-thinking", title: "Thinking Mode", titleKey: "section_models-thinking" },
	{ tab: "models", id: "models-default", title: "Default model", titleKey: "section_models-default" },
	{
		tab: "models",
		id: "models-preset-providers",
		title: "Preset Providers",
		titleKey: "section_models-preset-providers",
	},
	{ tab: "models", id: "models-providers", title: "Providers", titleKey: "section_models-providers" },
	{ tab: "models", id: "models-transport", title: "OpenAI Responses transport", titleKey: "section_models-transport" },
	{ tab: "mcp", id: "mcp-builtin-list", title: "Recommended MCP", titleKey: "section_mcp-builtin-list" },
	{
		tab: "mcp",
		id: "mcp-builtin-available",
		title: "Available recommended MCP",
		titleKey: "section_mcp-builtin-available",
	},
	{ tab: "mcp", id: "mcp-server-list", title: "Custom MCP", titleKey: "section_mcp-server-list" },
	{
		tab: "mcp",
		id: "mcp-server-list-builtin",
		title: "Added MCP",
		titleKey: "section_mcp-server-list-builtin",
	},
	{ tab: "mcp", id: "mcp-json", title: "Edit JSON", titleKey: "section_mcp-json" },
	{ tab: "environment", id: "environment-runtime", title: "Runtime", titleKey: "section_environment-runtime" },
	{ tab: "environment", id: "environment-tools", title: "Developer tools", titleKey: "section_environment-tools" },
	{ tab: "environment", id: "environment-mirrors", title: "Mirrors", titleKey: "section_environment-mirrors" },
	{ tab: "storage", id: "storage-overview", title: "Overview", titleKey: "section_storage-overview" },
	{ tab: "storage", id: "storage-clean", title: "Clean up", titleKey: "section_storage-clean" },
	{
		tab: "storage",
		id: "storage-worktree-cleanup",
		title: "Clean up worktrees automatically",
		titleKey: "section_storage-worktree-cleanup",
	},
	{ tab: "storage", id: "storage-largest", title: "Largest chats and projects", titleKey: "section_storage-largest" },
	{
		tab: "permissions",
		id: "permissions-system",
		title: "System Permissions",
		titleKey: "section_permissions-system",
	},
	{ tab: "im", id: "imbridge-basics", title: "Basics", titleKey: "section_imbridge-basics" },
	{ tab: "im", id: "imbridge-channels", title: "Message Channels", titleKey: "section_imbridge-channels" },
	{ tab: "im", id: "imbridge-status", title: "Status & Logs", titleKey: "section_imbridge-status" },
	{ tab: "im", id: "imbridge-logs", title: "Live Logs", titleKey: "section_imbridge-logs" },
	{ tab: "webhook", id: "webhook-channels", title: "Channel List", titleKey: "section_webhook-channels" },
	{ tab: "shortcuts", id: "shortcuts-global", title: "Global Shortcuts", titleKey: "section_shortcuts-global" },
	{ tab: "appshot", id: "appshot-gesture", title: "Trigger Shortcut", titleKey: "section_appshot-gesture" },
	{ tab: "appshot", id: "appshot-permissions", title: "Permissions", titleKey: "section_appshot-permissions" },
	{ tab: "spaces", id: "workspaces", title: "Workspaces", titleKey: "section_workspaces" },
	{ tab: "archive", id: "archived-list", title: "Archived List", titleKey: "section_archived-list" },
	{ tab: "context", id: "agent-enhancements", title: "Enhancements", titleKey: "section_agent-enhancements" },
	{ tab: "context", id: "agent-personalization", title: "Personalization", titleKey: "section_agent-personalization" },
	{ tab: "context", id: "agent-images", title: "Images", titleKey: "section_agent-images" },
	{ tab: "context", id: "agent-runtime", title: "Runtime", titleKey: "section_agent-runtime" },
	{ tab: "swarm", id: "swarm-mode", title: "Swarm mode", titleKey: "section_swarm-mode" },
	{ tab: "swarm", id: "swarm-workers", title: "Workers", titleKey: "section_swarm-workers" },
	{ tab: "swarm", id: "swarm-safety", title: "Safety", titleKey: "section_swarm-safety" },
	{
		tab: "knowledge",
		id: "knowledge-processing",
		title: "Background Processing",
		titleKey: "section_knowledge-processing",
	},
	{ tab: "knowledge", id: "knowledge-actions", title: "Manual Actions", titleKey: "section_knowledge-actions" },
	{
		tab: "experimental",
		id: "experimental-features",
		title: "Experimental features",
		titleKey: "section_experimental-features",
	},
	{ tab: "pet", id: "pet-display", title: "Display & Window", titleKey: "section_pet-display" },
	{ tab: "pet", id: "pet-behavior", title: "Behavior", titleKey: "section_pet-behavior" },
	{ tab: "pet", id: "pet-actions", title: "Actions", titleKey: "section_pet-actions" },
	{ tab: "pet", id: "pet-decoration", title: "Decorations", titleKey: "section_pet-decoration" },
	{ tab: "pet", id: "pet-developer", title: "Developer", titleKey: "section_pet-developer" },
] as const satisfies readonly SettingsSectionRegistration[];

export type SettingsSectionId = (typeof SETTINGS_SECTIONS)[number]["id"];
export type RegisteredSettingsSection = (typeof SETTINGS_SECTIONS)[number];

export const SETTINGS_SECTION = Object.fromEntries(SETTINGS_SECTIONS.map((section) => [section.id, section])) as {
	[K in SettingsSectionId]: Extract<RegisteredSettingsSection, { id: K }>;
};

export function getSettingsSections(): readonly SettingsSectionRegistration[] {
	return SETTINGS_SECTIONS;
}

export function getSettingsSectionsByTab(tab: SettingsTab): SettingsSectionRegistration[] {
	return SETTINGS_SECTIONS.filter((section) => section.tab === tab);
}

export function findSettingsSection(id: string): SettingsSectionRegistration | undefined {
	return SETTINGS_SECTIONS.find((section) => section.id === id);
}

export interface SettingsTabVisibilityContext {
	isMac: boolean;
	isWindows: boolean;
	/** 仅当存在实验性功能配置项时展示「实验性功能」入口；缺省隐藏。 */
	hasExperimentalFeatures?: boolean;
}

/** 标签可见性：平台与功能维度的过滤规则集中在此，便于测试与复用。 */
export function filterVisibleSettingsTabs(
	tabs: readonly SettingsTabRegistration[],
	{ isMac, isWindows, hasExperimentalFeatures = false }: SettingsTabVisibilityContext,
): readonly SettingsTabRegistration[] {
	return tabs.filter(
		(tab) =>
			(!tab.macOnly || isMac) &&
			(!tab.windowsOnly || isWindows) &&
			(tab.key !== "experimental" || hasExperimentalFeatures),
	);
}

export type SettingsTabGroupSectionKey = SettingsTabGroupKey | "ungrouped";

export interface SettingsTabGroupSection {
	key: SettingsTabGroupSectionKey;
	/** 分组标题文案键；不归组的尾段没有标题。 */
	labelKey?: SettingsTabGroupLabelKey;
	tabs: readonly SettingsTabRegistration[];
}

/**
 * 先按平台过滤可见性，再按分组聚拢；组间顺序取 SETTINGS_TAB_GROUPS，
 * 组内顺序取注册顺序，不归组的标签汇总成末尾一段。
 */
export function groupVisibleSettingsTabs(
	tabs: readonly SettingsTabRegistration[],
	context: SettingsTabVisibilityContext,
): readonly SettingsTabGroupSection[] {
	const visible = filterVisibleSettingsTabs(tabs, context);
	const sections: SettingsTabGroupSection[] = SETTINGS_TAB_GROUPS.map((group) => ({
		key: group.key,
		labelKey: group.labelKey,
		tabs: visible.filter((tab) => tab.group === group.key),
	})).filter((section) => section.tabs.length > 0);

	const ungrouped = visible.filter((tab) => !tab.group);
	if (ungrouped.length > 0) sections.push({ key: "ungrouped", tabs: ungrouped });
	return sections;
}
