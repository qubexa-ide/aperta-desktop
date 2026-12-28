import { createCodingAgentCodingToolResultPolicy } from "@aperta/coding-agent/composition";
import { createMcpToolResultPolicy, type McpToolResultPolicy } from "@aperta/runtime-mcp";
import {
	createNodeResultArtifactStorage,
	type NodeSessionArtifactStore,
	nodeResultArtifactRoots,
} from "@aperta/runtime-node/host";
import type { CodingToolResultPolicy } from "@aperta/runtime-tools";

export interface DesktopResultArtifactRuntime {
	readonly codingToolResultPolicy: CodingToolResultPolicy;
	readonly mcpToolResultPolicy: McpToolResultPolicy;
	readonly sessionArtifactCleaner: NodeSessionArtifactStore;
}

export function createDesktopResultArtifactRuntime(agentDir: string): DesktopResultArtifactRuntime {
	const storage = createNodeResultArtifactStorage(nodeResultArtifactRoots(agentDir));
	return {
		codingToolResultPolicy: createCodingAgentCodingToolResultPolicy({ artifactStore: storage.coding }),
		mcpToolResultPolicy: createMcpToolResultPolicy({ artifactStore: storage.mcp }),
		sessionArtifactCleaner: storage.cleaner,
	};
}
