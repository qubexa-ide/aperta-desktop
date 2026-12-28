import type { SidebarNavItemButton, SidebarNavigationProps } from "@aperta-org/theme-ui/sidebar";
import type { ComponentType } from "react";

export type {
	NavIndicatorBounds,
	SidebarNavItem,
} from "@aperta-org/theme-sdk/sidebar";
export type { SidebarNavItemButtonProps, SidebarNavigationProps } from "@aperta-org/theme-ui/sidebar";
export { SidebarNavItemButton, SidebarNavigation } from "@aperta-org/theme-ui/sidebar";

declare module "@aperta-org/theme-sdk" {
	interface ThemeComponentRegistry {
		readonly "sidebar.navItem"?: typeof SidebarNavItemButton;
		readonly "sidebar.navigation"?: ComponentType<SidebarNavigationProps>;
	}
}
