// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import i18next from "i18next";
import { I18nextProvider } from "react-i18next";
import { beforeAll, describe, expect, it } from "vitest";
import { resources } from "../../../../../../shared/i18n/resources";
import { BashTerminalCard } from "./BashTerminalCard";

const i18n = i18next.createInstance();

beforeAll(async () => {
	await i18n.init({ resources, lng: "en", interpolation: { escapeValue: false } });
});

function renderCard(backgroundTask?: { id: string; status: string; exitCode?: number }) {
	return render(
		<I18nextProvider i18n={i18n}>
			<BashTerminalCard
				command="bun run test"
				backgroundTask={backgroundTask}
				durationMs={1200}
				phases={undefined}
				result="done"
				startedAt={undefined}
				status={backgroundTask ? "success" : "pending"}
				isError={false}
			/>
		</I18nextProvider>,
	);
}

describe("BashTerminalCard background task tail", () => {
	it.each([
		["running", "Background task bg-1 running…"],
		["completed", "Background task bg-1 completed"],
		["killed", "Background task bg-1 stopped"],
		["failed", "Background task bg-1 failed"],
	])("describes a %s task from the English catalog", (status, expected) => {
		const { container } = renderCard({ id: "bg-1", status });
		expect(screen.getByText(expected)).toBeTruthy();
		expect(container.textContent).not.toMatch(/[\u3000-\u303f\u3400-\u9fff\uf900-\ufaff\uff00-\uffef]/);
	});

	it("keeps the exit code after the translated sentence", () => {
		renderCard({ id: "bg-2", status: "failed", exitCode: 3 });
		expect(screen.getByText(/Background task bg-2 failed \(exit 3\)/)).toBeTruthy();
	});

	it("labels a still pending command without untranslated text", () => {
		const { container } = renderCard();
		expect(screen.getByText("Running…")).toBeTruthy();
		expect(container.textContent).not.toMatch(/[\u3000-\u303f\u3400-\u9fff\uf900-\ufaff\uff00-\uffef]/);
	});
});
