---
status: accepted
---

# 工作区包标识从 @vetta 迁移到 @aperta

> 本 ADR **部分取代 [ADR-0195](./0195-aperta-standalone-release-identity.md) 第 7 条**：其中「保留 `@vetta/*`
> workspace 包名」这一项已迁到 `@aperta/*`。第 7 条其余兼容边界（`VETTA_*` 环境变量、`localStorage`
> `vetta.desktop-spaces.*` 键、`VETTA_HOME`、落盘与网络契约）仍然有效。

## 背景

ADR-0195 已把可见品牌与安装身份统一到 Aperta，但把 `@vetta/*` workspace 包名作为「纯内部标识」保留。
仓库独立成 Aperta 之后，monorepo 内 3600 多个文件仍以 `@vetta/`、`@vetta-org/` 作为包标识，与品牌不一致。
用户要求把内部包标识也统一到 Aperta，同时明确要求「不要因此去掉任何能用的功能」。

矛盾点在于：并非所有 `vetta` 字样都是包标识。一部分是跨进程、跨设备、落盘或对外发布的契约，改了就会
打断配对、自动更新差分、既有配置或旧插件——正是必须保留的功能。因此本次改名只迁「包标识」这一层。

## 决定

1. **workspace 包名与全部 import specifier：`@vetta/*` → `@aperta/*`，`@vetta-org/*` → `@aperta-org/*`。**
   同步改写的事实源：各 `package.json` 的 `name` 与 `dependencies`、root 与 `apps/desktop` 的 `tsconfig`
   path map、`turbo.json` 任务键（如 `@aperta/desktop#build`）、vite / vitest 的 `resolve.alias`、
   `scripts/quality` 中 `check-package-boundaries` / `check-turbo-config` 等的 allowlist 字面量、以及
   `prepare-pack.js` / `release-version.mjs` / `stage-system-plugins.*` / `build-presets` 等构建脚本与测试
   里的 `--filter=` 字符串和带转义斜杠的正则（`@vetta\/`）。改完运行 `bun install` 重生成 `bun.lock`，
   并以 `bun install --frozen-lockfile` 校验 lockfile 与 manifest 一致。

2. **以下含 `vetta` 的字符串不改——它们是契约或外部标识，不是包名**（延续 ADR-0195 §7 的兼容边界，只把
   「包名」这一条迁走）：
   - 网络与配对：`vetta://` scheme、`vetta.pairing.*` / `vetta.desktop.v1` / `vetta.remote.v2` / `vetta.peer.*`
     子协议、WebRTC channel 标签、`@vetta-listeners`（ssh-helper 远程监听标记，跨进程约定）。
   - 落盘与本地键：`~/.vetta`、`desktop-config.json` 字段、`localStorage` `vetta.desktop-spaces.*`、iOS
     `vetta.desktops`、Android Keystore alias `vetta.pairing`、`updaterCacheDirName: "vetta-updater"`、`.vettapkg`。
   - 环境变量与宿主全局：`VETTA_*`、`VETD_*`、`VETTA_HOME`、`window.vetta`、`vetta.*` 日志通道名。
   - 引擎伪模块 `@vetta/ios`：vite alias 与设计产物 `import` 的模块名两侧都在本仓库，且绑定既有生成设计，
     改名会让旧设计的 `import` 解析不到。
   - dev 预览路由 `/@vetta-plugin-dev-preamble`：plugin-vite 与 renderer 的内部约定，非包标识。
   - 插件身份：`plugin.json#id` 是落盘用的短 id（如 `chinese-chess`、`cowart-vetta`），不随包名变化。
   - 上游外链与工具名：`github.com/openvetta/*`、`vetta-plugin-cli`、`install:vetta`、示例包
     `vetta-extension-*` / `vetta-design-engine`（另有文档明确保留其示例名）、`@vettabot`、`design@vetta.local`。

## 备选方案

- **只改可见品牌、内部继续 `@vetta/*`（ADR-0195 原方案）。** 与仓库已独立成 Aperta 的身份不符，贡献者读到的
  仍是旧 scope。现予部分推翻：仅迁包名，保留其余兼容边界。
- **连网络 / 落盘 / 环境变量一起改成 Aperta。** 收益只是命名一致，代价是打断配对、在途更新差分与既有配置；
  与「不去掉功能」直接冲突。拒绝。
- **用 re-export 兼容层同时保留 `@vetta/*` 别名。** 本仓库没有已按旧 scope 发布并被安装的基数，双写别名只会
  把漏改的引用掩盖成偶发解析失败，反而更难排查。拒绝。

## 后果

- 需要一次 `bun install`；`node_modules/@vetta*` 旧链接随之清理，解析落到 `@aperta/*`。
- 仓库外若曾按 `@vetta/*` 发布过这些 workspace 包，其发布策略需另行决定；本仓库内一律按 `@aperta/*` 解析。
- checked-in 的预置插件产物 `.vettapkg` 内部仍含旧 host-SDK 名；下次 `build:presets` 会用新
  `@aperta-org/plugin-sdk` 重打包，本变更不手改这些二进制。
- 验证：root + desktop + docs 的 `tsgo / tsc --noEmit` 全绿；turbo 27 个包任务里 26 个 `build` 通过（唯一失败是
  `build:presets` 在该环境以裸 `bun` 触发 `spawn ENOENT`，与改名无关）；`check:guards` 除既有的
  `test-assertion-depth`（与包名无关）外全过；`bun install --frozen-lockfile` 报「no changes」；
  `test:packaging` 85/85；`release-version` / `stage-system-plugins` / `windows-version-layout` 脚本测试通过。
