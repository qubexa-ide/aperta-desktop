import { join } from "node:path";
import { getAgentDir } from "@aperta/coding-agent/config";
import { createNodeLegacySessionHost } from "@aperta/runtime-node/host";

export function createDesktopHistoricalSessionHost(defaultCwd = process.cwd()) {
	return createNodeLegacySessionHost({
		defaultCwd,
		sessionsDirectory: join(getAgentDir(), "sessions"),
	});
}
