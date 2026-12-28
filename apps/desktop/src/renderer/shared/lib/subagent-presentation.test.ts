import type { TFunction } from "i18next";
import { describe, expect, it } from "vitest";
import { subagentErrorPresentation, subagentObjective, subagentUsageLabel } from "./subagent-presentation";

const t = ((key: string, values?: Record<string, unknown>) =>
	values ? `${key}:${String(values.tokens)}:${String(values.cost)}` : key) as TFunction<"chat">;

describe("subagent presentation", () => {
	it("shows the structured objective instead of the entire delegated contract", () => {
		expect(
			subagentObjective("<history>old</history>\n<objective>Verify the API behavior.</objective>\n<scope>x</scope>"),
		).toBe("Verify the API behavior.");
		expect(subagentObjective("Legacy plain task")).toBe("Legacy plain task");
	});

	it("formats aggregate usage only when there is observable consumption", () => {
		// 源里 tokens/cost 用 Intl 的宿主默认 locale（`undefined`）格式化，分隔符、缩写和货币符号位置都随系统语言变，
		// 所以只锁量值：1100+200 合并成 1.3K（或 1300），成本取到 0.004 这三位小数。
		expect(
			subagentUsageLabel({ input: 1_100, output: 200, cacheRead: 0, cacheWrite: 0, costTotal: 0.004 }, t),
		).toMatch(/^activityPanel\.subagents\.usage:(1[.,]3\s?[^\s:]+|1[.,]?300):[^:]*0[.,]004[^:]*$/u);
		expect(subagentUsageLabel({ input: 0, output: 0, cacheRead: 0, cacheWrite: 0, costTotal: 0 }, t)).toBe("");
	});

	it("classifies and clips unsafe raw errors before rendering", () => {
		expect(subagentErrorPresentation("Permission denied while opening file", t)).toMatchObject({
			label: "activityPanel.subagents.errorPermission",
		});
		expect(subagentErrorPresentation("network timeout", t)).toMatchObject({
			label: "activityPanel.subagents.errorConnection",
		});
		expect(subagentErrorPresentation("x".repeat(500), t)?.detail).toHaveLength(360);
	});
});
