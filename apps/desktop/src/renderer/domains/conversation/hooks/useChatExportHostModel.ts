import { i18n } from "@shared/i18n";
import type { ChatConversationItem } from "@shared/store/atoms";
import { type RefObject, useEffect, useRef } from "react";
import { buildChatHtmlDocument } from "../services/chat-html-export";

function nextPaint(): Promise<void> {
	return new Promise((resolve) => {
		requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
	});
}

function safeFileName(value: string): string {
	const normalized = value.trim().replace(/[<>:"/\\|?*\u0000-\u001f]/g, "_");
	return `${normalized || i18n.t("chat:chatExport.defaultSessionName")}.html`;
}

export interface ChatExportHostModel {
	rootRef: RefObject<HTMLDivElement | null>;
}

export function useChatExportHostModel({
	title,
	onFinished,
}: {
	messages: readonly ChatConversationItem[];
	title: string;
	onFinished: () => void;
}): ChatExportHostModel {
	const rootRef = useRef<HTMLDivElement>(null);

	useEffect(() => {
		let cancelled = false;
		void (async () => {
			try {
				await document.fonts.ready;
				await nextPaint();
				const root = rootRef.current;
				if (!root || cancelled) return;
				const html = await buildChatHtmlDocument(root, title);
				if (cancelled) return;
				await window.vetta.dialog.saveHtml(safeFileName(title), html);
			} catch (error) {
				console.error("[ChatExport] export failed", error);
				if (!cancelled) {
					alert(
						error instanceof Error
							? i18n.t("chat:chatExport.failedWithReason", { message: error.message })
							: i18n.t("chat:chatExport.failed"),
					);
				}
			} finally {
				if (!cancelled) onFinished();
			}
		})();
		return () => {
			cancelled = true;
		};
	}, [onFinished, title]);

	return { rootRef };
}
