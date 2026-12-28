import { join } from "node:path";
import { getVettaHomePath } from "@aperta/action-rpc";

export function getKnowledgeRoot(): string {
	return join(getVettaHomePath(), "knowledges");
}
