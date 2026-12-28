---
status: accepted
---

# Aperta 界面只提供英文，移除中文语言选项

## 背景

仓库分叉为独立的 Aperta 后，维护方不再具备继续同步维护中文译文的能力：中文 catalog 有 12 个命名空间、约 628 KB 词条，每次改文案都要同时改两份，缺一份就在界面上露出另一种语言。用户可以把界面切成中文，但新版本的功能说明、错误文案和帮助入口此后只写英文，切换中文反而让界面半中半英。

因此决定移除中文这一界面语言选项，而不是继续维持双语 catalog。

## 决定

1. **`SUPPORTED_LANGUAGES` 只留 `en`**，`AppLanguage` 随之收窄为 `"en"`；`locales/zh/` 整棵树删除，只保留 `locales/en/`。`FALLBACK_LANGUAGE` 与 `DEFAULT_LANGUAGE` 都是 `en`。
2. **语言偏好保留 `system | en` 两个值。** 持久化字段仍是 `desktop-config.json#language`，`system` 现在恒等于 `en`。保留它而不是删掉整个字段，是为了让既有配置和既有 IPC 载荷继续可解析（ADR-0031 里 main 持有语言真相源的结构不变）。
3. **旧的 `zh` 取值按非法值处理，不迁移、不报错。** `isLanguagePreference("zh")` 返回 false，读取路径回落到默认偏好 `system`，preload 同样忽略 `--vetta-lang=zh` 并回落 IPC 初值。不写入新配置，也不提示用户。
4. **语言切换的广播链路保留。** `notifyAppLanguageChanged` 只在解析出的语言真的变化时触发，因此现在不会触发；监听方（缓存的市场条目、原生菜单、通知）不需要各自加判断。
5. **发布说明改为固定取英文段。** 函数从「按界面语言选一段」变成 `selectReleaseNoteBody(markdown)`（`src/shared/release-note-body.ts`）：文件里 `## English` 与 `## 中文` 两段仍在 GitHub Release 上同现，应用内只留英文段；没有语言分段的旧说明原样显示；只有非英文分段时退回第一段，避免更新对话框空白。
6. **插件与市场的语料不属于界面语言。** `plugin.json` 的 `locales`、市场条目的 `detail.i18n`、`categoryI18n` 是第三方与维护者自己填的内容，仍按任意 locale 解析，不做裁剪。插件没写英文时显示它自己的默认语料，这是内容缺失，不是界面语言。用户可编辑的插件注册表里缺 `defaultLocale` 时按 `en` 解析（`plugin-registry-store.ts`），与其它解析点一致，不再回落到中文。

7. **写死在源码里的界面文案一律进 catalog。** 分叉前的中文兜底串（批量任务队列、路由错误页、沙箱授权徽标、设置注册表、文件预览与插件面板、后台任务尾巴）改为读 `en` 词条：渲染进程走 `useTranslation` / `i18n.t`，主进程走 `mainT`（`src/main/i18n/index.ts`，`main` ns）。新增的 `settings.registry` 兜底串由 drift 测试与英文 catalog 对齐（`registry.test.ts`）。
8. **机械守卫拦住新的残留。** `src/shared/i18n/english-only-copy.test.ts` 用 TypeScript AST 扫 `src/main` 与 `src/renderer` 的字符串、模板与 JSX 文本，命中 CJK 即失败；只有日志、面向模型的提示词、匹配同义词词典、生成文件与测试夹具可以进 `ALLOWED`，且必须写理由，条目失效同样失败。

## 备选方案

- **保留中文选项但停止翻译**：用户切过去后界面继续混着英文，正是当前要消除的状态，放弃。
- **彻底删掉语言偏好字段与 `system` 取值**：会让既有配置文件里的字段变成非法值、preload 与 main 的初值载荷要跟着改，收益只是少一个恒等于 `en` 的分支，放弃。
- **把 `resolveAppLanguageFromLocale` 改成永远返回 `en` 的常量并删掉函数**：函数仍是「OS locale → 目录语言」的唯一映射点，将来加语言只改这里，保留。
- **顺手把发布说明文件里的中文段也删掉**：这些文件同时是 GitHub Release 正文，历史版本已发布的内容不该重写；且中文段删除后 `## 中文` 标题与编号引用会失配，放弃。

## 后果

- 界面语言设置与首次启动向导只剩「跟随系统 / English」两项，选择任一项效果相同。入口保留，是为了日后新增语言时不必重做接线。
- 主进程原生菜单与系统通知只加载 `main`/`automation`/`skills` 等英文子集，冷启动 bundle 不再包含中文 catalog。
- 移动端（`client-apple`、`client-android`）的 zh 译文本次未动，仍按仓库规则要求英文 + 简体中文双语；把这条决定延伸到移动端需要另做一轮。
- 文档站（`apps/docs-site`）仍注册 `["zh", "en"]` 两套内容树，默认语言还是 `zh`；与本决定不一致，收敛它要迁移整棵 `content/docs` 目录，单独处理。
- 主进程里仍有一批中文的 `log.*` 文本、模型提示词与搜索同义词：它们按仓库约定保持既有语言，不显示在界面上，`ALLOWED` 里逐条记了归属。克隆一类的 IPC 错误按 `error.code` 在渲染进程取文案，主进程的 message 只作诊断回退。
- 历史发布说明（0.6.13 之前）是单语中文正文，没有语言分段，应用内会原样显示中文。这是内容现状，不是语言选项残留。
