// 静态打包的 catalog 聚合（见 ADR-0031）。供需要全量语言表的入口（如 onboarding）使用；
// 主渲染进程按需动态加载单语包（locales-en）。

import { enResources } from "./locales-en.js";

export const resources = {
	en: enResources,
} as const;

export * from "./config.js";
