import type { UserMessage } from "@aperta/ai";
import type { ContinuationPolicyContext } from "@aperta/runtime-core/kernel";

export interface CodingAgentContinuationSource {
	collect(context: ContinuationPolicyContext): Promise<readonly UserMessage[]>;
}
