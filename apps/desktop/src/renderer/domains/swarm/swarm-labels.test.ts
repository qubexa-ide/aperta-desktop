import i18next from "i18next";
import { describe, expect, it } from "vitest";
import { resources } from "@/shared/i18n/resources";
import { createSwarmEndStageLabels, createSwarmLabels, createSwarmRestartStageLabels } from "./swarm-labels";

async function labelsIn() {
	const i18n = i18next.createInstance();
	await i18n.init({ lng: "en", fallbackLng: "en", resources, ns: ["swarm"], defaultNS: "swarm" });
	const t = i18n.getFixedT("en", "swarm");
	return {
		labels: createSwarmLabels(t),
		end: createSwarmEndStageLabels(t),
		restart: createSwarmRestartStageLabels(t),
	};
}

describe("swarm labels", () => {
	it("reads the copy table in English, with plurals", async () => {
		const { labels, end, restart } = await labelsIn();
		expect(labels.state).toEqual({
			working: "Working",
			waiting: "Waiting",
			idle: "Idle",
			queued: "Queued",
			blocked: "Blocked",
			retired: "Retired",
			paused: "Paused",
		});
		expect(labels.coordinator).toBe("Queen");
		expect(labels.coordinatorState).toEqual({ thinking: "Thinking", standby: "Standing by" });
		expect(labels.summary(6, 3, "$1.27")).toBe("6 workers · 3 busy · $1.27");
		expect(labels.summaryPaused(6)).toBe("Paused · 6 workers · all changes kept");
		expect(labels.retiredGroup(2)).toBe("Retired (2)");
		expect(labels.intent).toEqual({ question: "Asked", reply: "Replied", inform: "FYI" });
		expect(labels.blockedConflict(1)).toBe("Sync conflict · 1 file");
		expect(labels.blockedConflict(2)).toBe("Sync conflict · 2 files");
		expect(labels.newPosts(1)).toBe("1 new post");
		expect(labels.waitingDetail("claude -p", 12)).toBe("claude -p · 12 min");
		expect(labels.retry(1, 2)).toBe("Retry 1/2");
		expect(labels.beeName("@api", "Waiting", "claude -p · 12 min")).toBe("@api, Waiting: claude -p · 12 min");
		expect(labels.system({ kind: "landed", worker: "parser", files: 3, verdict: "none" })).toBe(
			"Queen landed @parser's changes · 3 files",
		);
		expect(labels.system({ kind: "directive", worker: "api", excerpt: "keep the old column" })).toBe(
			"You messaged @api directly: keep the old column",
		);
		expect(end.title(3)).toBe("3 workers have changes that have not landed");
		expect(end.files(3)).toBe("3 files not landed");
		expect(labels.unlanded(1)).toBe("1 file not landed");
		expect(restart.unfinished(2)).toBe("2 workers did not finish");
	});
});
