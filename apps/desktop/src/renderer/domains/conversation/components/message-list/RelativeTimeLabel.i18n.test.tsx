// @vitest-environment jsdom

import { ensureI18nReady } from "@shared/i18n";
import { cleanup, render } from "@testing-library/react";
import { formatRelativeTime } from "@aperta-org/theme-ui/chat/MessageActions";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { RelativeTimeLabel } from "./MessageActions";

// 真实的 i18n 与真实的 RelativeTimeLabel（app 包装层 + theme-ui 组件）；
// 只用假定时器固定「现在」，这是时间这个进程外边界。
const NOW = Date.UTC(2026, 11, 17, 12, 0, 0);
const MIN = 60_000;

beforeEach(async () => {
	vi.useFakeTimers();
	vi.setSystemTime(NOW);
	Object.defineProperty(window, "vetta", {
		configurable: true,
		value: { i18n: { initialState: { preference: "en", language: "en" }, onLanguageChanged: () => () => {} } },
	});
	// catalog 是按需异步载入的，渲染前必须先就绪，否则第一帧拿不到语言。
	await ensureI18nReady();
});

afterEach(() => {
	cleanup();
	vi.useRealTimers();
});

function labelText(minutesAgo: number): string {
	const { container } = render(<RelativeTimeLabel endedAt={NOW - minutesAgo * MIN} />);
	return container.textContent ?? "";
}

describe("how long ago a reply ended is written in English", () => {
	it("uses the short English form for minutes, hours and days", () => {
		expect(labelText(5)).toBe("5m ago");
		cleanup();
		expect(labelText(59)).toBe("59m ago");
		cleanup();
		expect(labelText(60 + 35)).toBe("1h ago");
		cleanup();
		expect(labelText(60)).toBe("1h ago");
		cleanup();
		expect(labelText(3 * 60)).toBe("3h ago");
		cleanup();
		expect(labelText(2 * 24 * 60)).toBe("2d ago");
	});

	it("shows nothing for a reply that ended less than five minutes ago", () => {
		expect(labelText(4)).toBe("");
	});

	it("keeps theme-ui's own default wording for callers that pass no locale (theme-ui public API)", () => {
		expect(formatRelativeTime(NOW - 95 * MIN, NOW)).toBe("1小时35分钟前");
		expect(formatRelativeTime(NOW - 5 * MIN, NOW)).toBe("5分钟前");
		expect(formatRelativeTime(NOW - 4 * MIN, NOW)).toBeNull();
	});
});
