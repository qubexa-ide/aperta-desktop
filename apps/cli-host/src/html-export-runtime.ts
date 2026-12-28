import { getExportTemplateDir } from "@aperta/coding-agent/config";
import { createCodingAgentHtmlExportRuntime } from "@aperta/coding-agent/export-html";
import { parseCodingAgentHistoricalSessionDocument } from "@aperta/coding-agent/historical-sessions";
import { createNodeHtmlExportFileAdapters, nodeSyncTextFileSource } from "@aperta/runtime-node/host";

export function createCliCodingAgentHtmlExportRuntime() {
	return createCodingAgentHtmlExportRuntime(
		createNodeHtmlExportFileAdapters({
			templateDirectory: getExportTemplateDir(),
			readLegacySession: (path) => parseCodingAgentHistoricalSessionDocument(nodeSyncTextFileSource.read(path)),
		}),
	);
}
