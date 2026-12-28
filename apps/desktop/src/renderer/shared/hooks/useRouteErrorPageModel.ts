import type { ErrorComponentProps } from "@tanstack/react-router";
import type { RouteErrorPageViewProps } from "@aperta-org/theme-ui/overlays";
import { useEffect, useMemo } from "react";
import { useTranslation } from "react-i18next";

export function useRouteErrorPageModel({
	error,
	reset,
}: ErrorComponentProps): Omit<RouteErrorPageViewProps, "homeAction"> {
	const { t } = useTranslation("common");
	const message = error instanceof Error ? error.message : String(error);

	useEffect(() => {
		console.error("[router error]", error);
	}, [error]);

	return useMemo(
		() => ({
			labels: {
				bannerTitle: t("appShell.routeError.bannerTitle"),
				home: t("appShell.routeError.home"),
				pageTitle: t("appShell.routeError.pageTitle"),
				retry: t("appShell.routeError.retry"),
				retryPage: t("appShell.routeError.retryPage"),
				suggestion: t("appShell.routeError.suggestion"),
			},
			message,
			onRetry: reset,
		}),
		[message, reset, t],
	);
}
