import { useTranslation } from "react-i18next";
import type { ReactNode } from "react";
import { PreviewErrorBoundary as ThemePreviewErrorBoundary } from "@aperta-org/theme-ui/file-preview/PreviewErrorBoundary";

interface Props {
	resetKey?: unknown;
	children: ReactNode;
	fallback?: ReactNode;
}

/** Desktop adapter: injects the catalog copy, so the library default stays language-free. */
export function PreviewErrorBoundary({ resetKey, children, fallback }: Props): JSX.Element {
	const { t } = useTranslation("common");
	return (
		<ThemePreviewErrorBoundary
			resetKey={resetKey}
			fallback={fallback}
			errorMessage={t("filePreview.renderFailed")}
		>
			{children}
		</ThemePreviewErrorBoundary>
	);
}
