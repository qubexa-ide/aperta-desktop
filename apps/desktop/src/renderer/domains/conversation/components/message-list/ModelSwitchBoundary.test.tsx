// @vitest-environment jsdom

import { render, screen } from "@testing-library/react";
import { createInstance } from "i18next";
import { I18nextProvider } from "react-i18next";
import { describe, expect, it } from "vitest";
import enChat from "@/shared/i18n/locales/en/chat.json";
import { ModelSwitchBoundary } from "./MessageItem";

describe("ModelSwitchBoundary", () => {
	it("shows the previous and selected provider-model identity", async () => {
		const i18n = createInstance();
		await i18n.init({
			resources: { en: { chat: enChat } },
			lng: "en",
			fallbackLng: "en",
			ns: ["chat"],
			defaultNS: "chat",
			initAsync: false,
		});
		render(
			<I18nextProvider i18n={i18n}>
				<ModelSwitchBoundary from="OpenAI (GPT-4)" to="Anthropic (Claude Sonnet 4)" />
			</I18nextProvider>,
		);
		expect(screen.getByText("Switched model from OpenAI (GPT-4) to Anthropic (Claude Sonnet 4)")).toBeTruthy();
	});
});
