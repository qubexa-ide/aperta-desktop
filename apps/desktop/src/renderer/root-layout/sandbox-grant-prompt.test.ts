import { i18n, initI18n, loadLocaleBundle } from "@shared/i18n";
import type {
	CodingAgentSandboxAuthorizationFunctionRequest,
	CodingAgentSandboxEscalationAuthorizationFunctionRequest,
} from "@aperta/coding-agent/function-extensions";
import { beforeAll, describe, expect, it } from "vitest";
import { formatSandboxGrantPrompt } from "./sandbox-grant-prompt";

const WRITE_REQUEST: CodingAgentSandboxAuthorizationFunctionRequest = {
	requestId: "request-1",
	sessionId: "parent-session",
	title: "沙箱权限请求",
	message: "工具：write\n目标：../outside.txt",
	toolName: "write",
	capability: "file.write",
	target: "../outside.txt",
	resolvedTarget: "/outside.txt",
	sensitive: false,
};

const NETWORK_REQUEST: CodingAgentSandboxEscalationAuthorizationFunctionRequest = {
	requestId: "request-2",
	sessionId: "parent-session",
	title: "沙箱权限请求",
	message: "申请：network",
	toolName: "bash",
	capability: "network",
	command: "bun install",
	cwd: "/work/app",
	justification: "Install the dependencies in package.json",
	sensitive: false,
};

beforeAll(async () => {
	await Promise.all([loadLocaleBundle("en"), loadLocaleBundle("en")]);
	initI18n();
});

describe("sandbox grant prompt", () => {
	it("names the subagent that asked, in the UI language", () => {
		const fromSubagent = {
			...WRITE_REQUEST,
			origin: { kind: "subagent" as const, sessionId: "child-session", taskName: "review auth" },
		};

		expect(formatSandboxGrantPrompt(fromSubagent, i18n.getFixedT("en", "chat")).message).toBe(
			"Requested by subagent “review auth”\n工具：write\n目标：../outside.txt",
		);
	});

	it("shows the session's own request as the host wrote it", () => {
		expect(formatSandboxGrantPrompt(WRITE_REQUEST, i18n.getFixedT("en", "chat"))).toEqual({
			title: "沙箱权限请求",
			message: "工具：write\n目标：../outside.txt",
		});
	});

	it("asks whether a command may use the network, reason first, in the UI language", () => {
		expect(formatSandboxGrantPrompt(NETWORK_REQUEST, i18n.getFixedT("en", "chat"))).toEqual({
			title: "Let this command use the network?",
			message: [
				"Reason: Install the dependencies in package.json",
				"Command: bun install",
				"Directory: /work/app",
				"",
				"Only network access is opened; file restrictions stay. “Don't ask again this session” lets later commands in this session use the network.",
			].join("\n"),
		});
		expect(formatSandboxGrantPrompt(NETWORK_REQUEST, i18n.getFixedT("en", "chat")).title).toBe(
			"Let this command use the network?",
		);
	});

	it("says which program a session-wide unsandboxed approval covers", () => {
		const unsandboxed = {
			...NETWORK_REQUEST,
			capability: "unsandboxed" as const,
			command: 'claude -p "review" && echo done',
			justification: "claude needs its keychain login",
			program: "claude",
		};

		const prompt = formatSandboxGrantPrompt(unsandboxed, i18n.getFixedT("en", "chat"));

		expect(prompt.title).toBe("Run this command outside the sandbox?");
		expect(prompt.message).toContain('Command: claude -p "review" && echo done');
		expect(prompt.message).toContain("only covers later commands that run claude");
		expect(
			formatSandboxGrantPrompt({ ...unsandboxed, program: undefined, sensitive: true }, i18n.getFixedT("en", "chat"))
				.message,
		).toContain("it can only be allowed once");
	});

	it("names the subagent above an escalation request too", () => {
		const fromSubagent = {
			...NETWORK_REQUEST,
			origin: { kind: "subagent" as const, sessionId: "child-session", taskName: "worker 3" },
		};

		expect(formatSandboxGrantPrompt(fromSubagent, i18n.getFixedT("en", "chat")).message).toMatch(
			/^Requested by subagent “worker 3”\nReason: Install/,
		);
	});

	it("names the swarm worker that asked, as the coordinator's board does", () => {
		const fromWorker = {
			...NETWORK_REQUEST,
			origin: { kind: "swarm-worker" as const, sessionId: "worker-session", taskName: "frontend" },
		};

		expect(formatSandboxGrantPrompt(fromWorker, i18n.getFixedT("en", "chat")).message).toMatch(
			/^Requested by worker @frontend\nReason: Install/,
		);
	});
});
