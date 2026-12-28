import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import { describe, expect, it } from "vitest";
import { resources } from "./resources";

const packageRoot = fileURLToPath(new URL("../../..", import.meta.url));
/** 中日韩标点、汉字、兼容汉字与全角形式：界面一旦切到英文，这些只可能来自未被翻译的文案。 */
const CJK = /[\u3000-\u303f\u3400-\u9fff\uf900-\ufaff\uff00-\uffef]/;

/**
 * 允许保留非英文字面量的位置。仓库的约定是「日志、协议字段和面向模型的提示词保持既有语言」，
 * 而匹配词典与生成物不是文案；新增条目必须写清属于哪一类，否则应该进 en catalog。
 */
const ALLOWED: Record<string, string> = {
	"src/renderer/domains/plugins/runtime/plugin-official-navigation.ts":
		"插件导航匹配词典：aliases 用来匹配插件传入的页面名，不显示给用户",
	"src/renderer/domains/conversation/hooks/useCommandPanelModel.tsx": "命令面板搜索同义词，只参与匹配",
	"src/renderer/domains/settings/components/usePresetProvidersSectionModel.ts": "console 诊断，界面文案走 t()",
	"src/renderer/shared/lib/input-tokens/parse.ts": "分词正则里的中文标点字符集，属于输入解析",
	"src/renderer/shared/store/chat-atoms.ts": "console.error 诊断",
	"src/renderer/shared/store/model-catalog.ts": "console.warn 诊断",
	"src/renderer/shared/store/project-atoms.ts": "持久化用的语言无关占位名，显示走 projectDisplayName",
	"src/shared/pet-actions.ts": "动作分组与名称的结构字段，界面与原生菜单都按 id 取 pet.json 译文",
	"src/shared/pet-config.ts": "尺寸选项的结构字段，显示走 settings 的译文",
	"src/main/app-actions/search.ts": "应用内搜索同义词词典，只参与匹配",
	"src/main/batch-tasks/batch-task-executor.ts": "发给模型的批量任务上下文与恢复指令",
	"src/main/batch-tasks/batch-task-service.ts": "恢复任务时发给模型的指令文本",
	"src/main/ipc/project-clone.ts": "克隆失败原因按 error.code 在渲染进程取文案，这里只作诊断回退",
	"src/main/models/presets/sync.ts": "日志",
	"src/main/models/model-settings-host.ts": "日志",
	"src/main/models/model-credential-store.ts": "日志",
	"src/main/models/magpie-handover.ts": "日志",
	"src/main/agent-modes/modes-data.ts": "模型系统提示词",
	"src/main/agent-runtime/host-services.ts": "日志",
	"src/main/cli/agent-rpc-command.ts": "CLI 输出",
	"src/main/knowledge/knowledge-round-controller.ts": "日志",
	"src/main/knowledge/poller.ts": "日志",
	"src/main/media-generation/custom-image-provider-manager.ts": "日志",
	"src/main/plugins/plugin-package.ts": "日志",
	"src/main/plugins/plugin-system-catalog.ts": "日志",
	"src/main/ssh/askpass-assets.ts": "写出的 askpass 脚本内容，注释与提示模板",
	"src/main/uiohook-supervisor.ts": "日志",
	"src/main/agent-team-retirement/agent-team-retirement.ts": "日志前缀",
	"src/main/agent-team-retirement/legacy-agent-team-fixture.testing.ts": "测试夹具数据",
	"src/main/capabilities/integrations/plugin/test/helpers/capability-outputs.ts": "测试夹具数据",
};

interface Hit {
	file: string;
	line: number;
	text: string;
}

function sourceFiles(directory: string): string[] {
	const found: string[] = [];
	for (const entry of readdirSync(directory)) {
		const path = join(directory, entry);
		if (statSync(path).isDirectory()) found.push(...sourceFiles(path));
		else if (/\.(ts|tsx)$/.test(entry) && !entry.includes(".test.")) found.push(path);
	}
	return found;
}

function cjkLiterals(path: string): Hit[] {
	const source = readFileSync(path, "utf8");
	if (!CJK.test(source)) return [];
	const file = ts.createSourceFile(path, source, ts.ScriptTarget.Latest, true);
	const hits: Hit[] = [];
	const push = (node: ts.Node, text: string) => {
		if (!CJK.test(text)) return;
		hits.push({
			file: relative(packageRoot, path).replace(/\\/g, "/"),
			line: file.getLineAndCharacterOfPosition(node.getStart(file)).line + 1,
			text: text.replace(/\s+/g, " ").trim().slice(0, 80),
		});
	};
	const visit = (node: ts.Node): void => {
		if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) push(node, node.text);
		else if (ts.isJsxText(node)) push(node, node.text);
		else if (ts.isTemplateExpression(node)) push(node, node.getText(file));
		ts.forEachChild(node, visit);
	};
	visit(file);
	return hits;
}

describe("英文界面不残留其他语言的文案", () => {
	const offenders = ["src/renderer", "src/main", "src/shared"].flatMap((dir) =>
		sourceFiles(join(packageRoot, dir)).flatMap(cjkLiterals),
	);

	it("源码里的字面量文案都已进入 en catalog", () => {
		const unexpected = offenders.filter((hit) => !ALLOWED[hit.file]);
		expect(
			unexpected.map((hit) => `${hit.file}:${hit.line} ${hit.text}`),
			"界面文案必须走 i18n；确属日志、模型提示词或匹配词典的，写进本文件的 ALLOWED 并说明理由",
		).toEqual([]);
	});

	it("ALLOWED 里的位置仍然真的有非英文字面量", () => {
		expect([...new Set(offenders.map((hit) => hit.file))].sort()).toEqual(Object.keys(ALLOWED).sort());
	});

	it("en catalog 自身只有英文文案", () => {
		expect(JSON.stringify(resources.en)).not.toMatch(CJK);
	});
});
