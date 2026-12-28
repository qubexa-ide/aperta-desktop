# Desktop Packaging Size Policy

本文记录 `apps/desktop` 构建与打包阶段的体积优化策略。目标是减少发布包中不会被当前运行路径使用的文件，同时避免删除源文件、模型文件或依赖包内容。

## 目标

- 减小 `dist/`、`app.asar`、`extraResources` 和最终安装包体积。
- 保持运行时依赖可解释：每个被排除的文件都应有明确的“不在当前运行路径使用”的依据。
- 优先通过构建复制白名单、electron-builder filter、平台目标筛选来优化，不直接删除仓库内资源或 `node_modules` 源文件。
- 让依赖升级时尽早失败，而不是静默产出缺文件的安装包。

## 主进程 sourcemap

`vite.main.config.ts` 只在 `VETTA_BUILD_ENV=development` 或 Vite mode 为 `development` 时生成 sourcemap。

原因：

- 生产包内的主进程 sourcemap 体积较大，且普通用户运行时不需要。
- 开发构建仍保留 sourcemap，方便调试。

影响：

- 生产 `dist/main` 不再包含 `.map` 文件。
- 生产环境主进程栈追踪不会映射回 TS 源码；需要源码映射时应使用开发构建或专门的调试产物。

## OCR runner 运行时资源

`vite.ocr-runner.config.ts` 的 OCR runner 只复制当前 `onnxruntime-web` 入口实际加载的 ORT WASM 资产：

- `ort-wasm-simd-threaded.jsep.mjs`
- `ort-wasm-simd-threaded.jsep.wasm`

原因：

- OCR 代码通过 `@ocr-web/core` 设置 `runtime: "wasm"` 和 `wasmPaths`，运行时从 `dist/ocr-runner/ort/` 加载 ORT 资产。
- 当前 `onnxruntime-web/dist/ort.mjs` 的构建常量已折叠到 JSEP 变体，未使用 asyncify、jspi、普通 simd-threaded、webgl、webgpu 等其他变体。
- Vite 还会因为 ORT 包内的 `new URL(..., import.meta.url)` 自动输出一份 hashed wasm 到 `assets/`；OCR runner 已显式提供 `wasmPaths`，该 hashed wasm 是重复副本，构建插件会从 bundle 中移除。

维护要求：

- 不删除 `resources/ocr-models` 或 `node_modules/onnxruntime-web` 下的源文件。
- 如果升级 `onnxruntime-web` 后实际加载文件名变化，`requiredOrtFiles` 的构建期断言会让 `build:ocr-runner` 失败。维护者需要重新检查 ORT 入口文件和最终 bundle，再更新白名单。
- 如果未来 OCR runner 改为启用 WebGPU/WebNN/多线程/其他 runtime，必须同步扩展 ORT 资产白名单。

影响：

- `dist/ocr-runner` 不再携带未使用的 ORT WASM/MJS 变体。
- OCR 模型文件仍按原路径复制并打包。

## IM gateway sidecar

`prepare-pack.js` 按目标平台构建和打包 IM gateway，而不是默认打包所有支持平台。

目标平台来源优先级：

1. `VETTA_IM_GATEWAY_TARGET_PLATFORMS`
2. `VETTA_CLI_TARGET_PLATFORMS`
3. `VETTA_VENDOR_PLATFORM`
4. 当前构建宿主平台 `${process.platform}-${process.arch}`

原因：

- 不同操作系统与架构的 sidecar 二进制互不通用；本 fork 的发布包只带 Windows。
- 单平台安装包只需要对应平台的 sidecar。

影响：

- `dist:win` 等脚本已经设置 `VETTA_VENDOR_PLATFORM` 和 `VETTA_CLI_TARGET_PLATFORMS`，因此会只打包目标平台 sidecar。
- 如需一次构建多个架构的 sidecar，可显式设置 `VETTA_IM_GATEWAY_TARGET_PLATFORMS=win32-x64,win32-arm64`。

## Electron locales

`prepare-pack.js` 在 electron-builder 配置中设置：

```json
{
	"electronLanguages": ["en-US"]
}
```

原因：

- 默认 Electron 会保留所有 Chromium locale `.pak` 文件。
- 界面只有英文（ADR-0194），发布包只需要 `en-US`。

影响：

- 其他 Chromium 内置 UI 语言资源不再进入安装包。
- 如果产品需要新增系统 UI 语言，应同步扩展 `electronLanguages`。

## Windows 语音输入构建开关

`VETTA_SPEECH_INPUT_ENABLED` 是严格的构建期开关，只接受 `true` 或 `false`，未设置时默认启用。
它与目标平台共同决定语音能力：只有开关启用且目标包含 `win32-x64` 时才构建语音输入。
`build` / `pack` / `dist` 及纯 Node 构建脚本默认统一读取 `.env.production`；开发启动器显式读取
`.env.development`，`dist:*:test` 的 `VETTA_BUILD_ENV=test` 仍优先读取 `.env.test`。Shell 中直接设置的
变量优先级最高。

关闭版 Windows 包示例：

```powershell
$env:VETTA_SPEECH_INPUT_ENABLED="false"
bun run dist:win
```

关闭时构建链路会同时：

- 跳过模型 manifest 读取、下载与校验，不产生网络请求。
- 不复制 `speech-models` extraResources。
- 不暂存或解包 `sherpa-onnx-win-x64`。
- 不生成 `speech-input-host.js`，不开放主窗口麦克风权限，也不显示 Renderer 麦克风入口。

开关只控制发布产物，不删除 `resources/speech-models` 中已校验的本地构建缓存。以后重新启用时仍可复用，
避免重复下载。必须在完整的 `build` / `prepare:desktop-pack` / `dist:*` 命令之前设置变量；不能只在
electron-builder 阶段设置，否则编译产物与打包资源可能不一致。

开发环境需要单独准备模型时使用 `bun run prepare:speech-models:dev`，以确保开关取自
`.env.development`；`bun run prepare:speech-models` 默认按生产构建读取 `.env.production`。

## extraResources 过滤

`prepare-pack.js` 对 extraResources 做了发布包过滤：

- `coding-agent`: 排除 `**/*.map`
- `vendor`: 排除 `**/*.pdb`
- `build`: 按目标平台只复制运行时会查找的图标文件，桌宠资源 `pet/**/*` 保留。
- `sandbox`: 只复制 Windows 沙箱运行时（`windows/**/*`）；Linux `bwrap` 不再进入任何产物。

原因：

- `coding-agent` 的 sourcemap 对最终用户运行不是必需资源。
- Windows Python vendor 中的 PDB 调试符号体积大，普通用户运行不需要。
- `resources/build` 会被主进程用于窗口/托盘图标。Windows 包带 `icon.ico`、`icon.png`（原生拖拽图标）、`tray/win/*.ico` 与 `askpass/*.exe`；`.icns` 已不再进入任何产物。
- 跨平台共享的是 `pet/**/*` 与 `app-icons/*.png`；沙箱后端只带 Windows host。

影响：

- 发布包不携带这些调试辅助文件。
- 源包、构建缓存和下载的 vendor 解压目录不被删除；过滤只发生在 electron-builder 复制 extraResources 时。
- 如果需要调试符号或 sourcemap，应使用未过滤的本地构建目录或专门调试包，不应把它们默认放进用户安装包。

## 不裁剪的运行时能力

以下文件看起来可以节省体积，但默认发布包不裁剪：

- `vendor/node/**/node_modules/npm` 与 `corepack`
- Python 标准库中的 `ensurepip`、`venv`、`idlelib`、`turtledemo`、`distutils`、`tcl/tk`
- Python `include/`、`libs/`
- `coding-agent` 的 `.d.ts`

原因：

- `RuntimeManager` 会从托管 Node 的 `node_modules/npm/bin/npm-cli.js` 和 `npx-cli.js` 生成 `npm`/`npx` shim，`coding-agent` 包管理器也会调用 `npm install`。因此 Node vendor 不只是 `node.exe`。
- `RuntimeManager.ensurePip()` 显式调用 `python -m ensurepip`，并使用 bundled wheel 修复 pip 入口；裁剪 `ensurepip` 会破坏离线 pip 修复路径。
- `venv`、`tcl/tk`、`idlelib` 等属于托管 Python 暴露给用户/Agent 的标准库能力。裁剪它们是功能取舍，不是纯冗余删除。
- `include/` 与 `libs/` 会影响编译 Python C 扩展；虽然普通用户不一定需要，但裁剪会改变 `pip install` 能力边界。
- `coding-agent` 的 `.d.ts` 是类型声明，不是源 `.ts`；当前仅排除 sourcemap。若要进一步删 README/CHANGELOG 或 `.d.ts`，需确认 CLI 帮助、更新提示、扩展开发体验不依赖这些文件。

## 变更原则

- 体积优化优先修改构建输入、复制规则和打包 filter。
- 不通过删除模型、删除依赖源文件或修改 `node_modules` 来获得体积收益。
- 对依赖内部文件名有假设时，必须有构建期断言或失败路径。
- 修改影响发布包内容的脚本后，至少运行：

```bash
bun run check
cd apps/desktop && bunx tsc --noEmit
```

针对具体构建路径还应运行对应的定向构建命令，例如：

```bash
cd apps/desktop && bun run build:ocr-runner
cd apps/desktop && bun run build:main
```

## 构建环境前置检查

所有 `dist:*` / `pack:*` 命令都会先执行 `bun run validate:pack-env`，而且检查发生在清理旧产物、准备原生依赖和编译之前。`prepare-pack.js` 还会复用同一校验器做第二道防线。检查覆盖：

- 不再接受 `VETTA_SERVER_URL` / `VETTA_SITE_URL`：vetta 服务端已下线（ADR-0156），配置这些变量会直接报错；
- `VETTA_OPEN_MARKETPLACE_REPOSITORY` / `_REF` / `_ARCHIVE_URL` 都是可选的：设置了就必须是合法的 GitHub 仓库坐标与 https 归档地址，未设置就不内置能力市场源（ADR-0156 后代码不兜底到官方地址）；
- `VETTA_VENDOR_PLATFORM` 只接受 `win32-x64` 与 `win32-arm64`，其余平台标签直接报错；语音开关、生产插件租户；
- 不再接受 `VETTA_POSTHOG_*` / `VETTA_SENTRY_*`：这两项接入已移除，残留配置会直接报错；
- 不再读取 macOS 签名与验签变量：macOS 打包已下线，配置它们没有任何效果。

开源版在 Windows 上执行：

```bash
bun run dist:opensource
# 仅生成 unpacked 目录
bun run dist:opensource -- --target dir
```

该入口读取 `.env.opensource`，固定使用 GitHub provider，更新仓库默认为 `qubexa-ide/aperta-desktop`（`desktop-build-environment.mjs` 的 `OPEN_SOURCE_BUILD_DEFAULTS`），fork 可在文件或 shell 中覆盖 owner、repo。能力 Marketplace 只在配置了 `VETTA_OPEN_MARKETPLACE_REPOSITORY` 时内置；未配置就是不带 GitHub 源，代码不兜底到任何官方地址。

需要只生成某一种 Windows 格式时，使用独立的 `package:*` 入口；不带格式的入口会一次生成自定义 Inno 安装器、MSI 和 ZIP，`portable` 保留为按需构建格式：

```bash
bun run package:win
bun run package:win:inno
bun run package:win:msi
bun run package:win:zip
bun run package:win:portable
```

Windows ARM64 用 `bun run package:win:arm64`，同样一次生成 Inno、MSI 和 ZIP，产物名带 `win-arm64`。它必须在 ARM64 Windows 主机上原生构建：node-pty 等原生依赖只按主机架构安装，跨架构构建会悄悄缺包。ARM64 包不带语音输入（`sherpa-onnx` 只有 x64 版），Windows 沙箱目前只发布了 x64 二进制，在 ARM64 上靠系统的 x64 仿真运行。

这些入口也都有 `:test` 变体，原有 `dist:win:*` 是兼容别名。`latest.yml` 始终只引用支持现有版本目录切换和差分更新的 Inno 安装器；MSI 与 ZIP 是同版本的补充分发制品，不会改写自动更新清单。

正式发布 workflow 会先运行根 `check:full`、`test:quality`、`verify:desktop:contracts`、Desktop packaging 测试与 im-gateway 的 Go 测试，全部通过后才启动两个构建任务：`windows`（x64，`windows-latest`）与 `windows-arm64`（`windows-11-arm`）。每个架构在同一次构建中生成 Inno、MSI 和 ZIP，`latest.yml` 改名为 `latest-win-<arch>.yml` 上传，发布前由 `merge-windows-update-metadata.mjs` 合并回单一 `latest.yml`（x64 在前，旧客户端读顶层 `path` 仍拿到 x64 安装包）。打包产物能否真正运行由 PR 上的 `desktop-packaged` 门禁验证：构建 unpacked 包后启动真实 Electron 跑冒烟与 updater E2E。发布后的公网可读性用 `node scripts/verify-update-feed.mjs` 手工核对，CI 不再包含这一步。

## Desktop 自动更新发布

客户端统一使用 `electron-updater`，更新源由打包时的环境变量决定，与目标操作系统无关：

- `VETTA_UPDATE_PROVIDER=generic`：R2、自建对象存储或任意静态 HTTP/CDN。
- `VETTA_UPDATE_PROVIDER=github`：公开 GitHub Releases。
- 未设置 `VETTA_UPDATE_PROVIDER`：默认 `generic`；`VETTA_UPDATE_URL` 也没设置时指向 `https://github.com/qubexa-ide/aperta-desktop/releases/latest/download`（`resolve-update-publish-config.mjs`）。
- `VETTA_UPDATE_PROVIDER=none`：不受支持，打包时直接失败；所有可打包产物都必须有更新源配置。

`node scripts/verify-update-feed.mjs` 读取已发布 feed 的 `latest.yml`，确认版本与本次发布一致，并对每个引用的安装包执行公开可读性检查；CDN 不支持 HEAD 时回退到 Range GET。发布后的 feed 由维护者在本地或临时任务里跑它核对，CI 不再自动执行。

发布到 R2 时由维护者自己的域名与 prefix 决定，例如：

```text
https://<更新域名>/desktop/stable
```

### 使用 test 通道验证真实升级

完整的安装、重启和版本切换验证应使用独立的 `test` 通道，不要覆盖 stable。通过 `desktop-release` 的
`workflow_dispatch` 选择 `release_target=r2`、`channel=test`，并为升级候选填写递增的 `build_version`
（例如当前 test 为 `0.5.46` 时填写 `0.5.47`）。配置会自动切换到 `VETTA_R2_PREFIX_TEST` /
`VETTA_UPDATE_URL_TEST`，并使用 `desktop-test` Environment；`build_version` 在 stable/default 通道会被拒绝。

建议先发布一个 test 基线版本，再发布更高的 test 候选版本。随后运行仓库的 `desktop-upgrade-e2e` Action，填写
`baseline_version` 和 `candidate_version`；Action 在 Windows runner 上下载并安装基线包，启动真实
应用，执行 `check -> download -> install -> quit -> restart`，最后从重启后的应用进程读取版本并校验候选版本。test
通道可以保留多个版本供回归，验证完成后只需清理 test prefix，不会影响 stable 客户端。

electron-builder 会随各平台产物生成更新清单：

- Windows x64 与 arm64：各自的 `latest-win-<arch>.yml`、Inno Setup 安装包与 blockmap，以及供手动分发的 MSI、ZIP；发布前合并成 `latest.yml`。应用自动更新只使用 Inno 静默安装到新版本目录，重启时由稳定启动器切换版本；MSI/ZIP 不进入 updater metadata。

macOS 与 Linux 的产物与清单已随构建一起下线，见 `docs/adr/0196-windows-only-release-packaging.md`。

### 发布到 R2

在 `apps/desktop` 下先完成 `dist:win` 或 `dist:win:arm64`，再从 CI 或发布机上传 `release/` 中的更新文件：

```bash
bun run publish:updates:r2
```

`bun run publish:updates:r2` 会先执行 `verify-update-artifacts.mjs`：按 `latest*.yml` 校验版本号、大小、SHA-512 与 blockmap，再要求清单引用的每个安装包都在同目录存在。也可以单独执行：

```bash
bun run verify:updates:windows
bun run verify:packages:windows
```

`verify:updates:windows` 会临时静默安装 Inno 包并预检版本目录、启动器与 `app-update.yml`，只能在 Windows 上跑；`verify:packages:windows` 解包 MSI/ZIP 检查同样这些内容，不做真实安装。

Windows 的运行时安装与 MSI/ZIP 解包校验只能在 Windows 执行；`desktop-promote` 汇总任务运行在 `ubuntu-latest`，跳过这些系统相关检查，依赖 Windows 构建 Job 与 PR 门禁已经验证过。Windows 代码签名不是生成 MSI/ZIP 的前置条件；配置 electron-builder 支持的签名凭据时，应用二进制与 MSI 会使用该签名，ZIP 包含同一批二进制。未配置时仍可构建，但 Windows 可能显示未知发布者警告；自定义 Inno 安装器若要消除该警告，还需要单独接入安装器签名。

上传脚本要求通过 CI Secret 注入：

```text
VETTA_R2_ACCOUNT_ID
VETTA_R2_ACCESS_KEY_ID
VETTA_R2_SECRET_ACCESS_KEY
VETTA_R2_BUCKET
VETTA_R2_PREFIX=desktop/stable
VETTA_UPDATE_URL=https://<更新域名>/desktop/stable
```

脚本解析 `latest*.yml`，发布清单引用的版本化安装包、对应 blockmap，以及与清单版本精确匹配的 Windows MSI/ZIP 补充制品；大文件使用 16 MiB S3 multipart 分片。上传前会读取公开通道的现有清单，拒绝用更低版本覆盖；安装包经公开域名验证可读后才覆盖 `latest*.yml`，避免客户端读到尚未完整发布的版本。R2 自定义域名应对安装包启用长期缓存；`latest*.yml` 保持短缓存，不要被 Cache Everything 规则强制长缓存。

### 发布到 GitHub Releases

开源构建使用专用入口。仓库工作流默认将 GitHub Releases 与开源版配对；官方仓库设置 `VETTA_RELEASE_TARGET=r2` 后切到商业版与 R2：

```bash
bun run dist:opensource
```

Windows 的 Inno Setup 安装包是自定义产物，应由仓库的 release workflow（或 `gh release upload`）连同 `latest.yml`、blockmap、MSI 和 ZIP 上传。两个架构分别在 `windows-latest` 与 `windows-11-arm` 上构建，共同追加到同一个 GitHub Release。

工作流的 `workflow_dispatch` 默认只执行两个架构的构建并保留临时 Artifact；选择 `channel=test` 会发布到隔离的 `desktop-test` R2，选择 `channel=stable` 会在 `desktop-production` Environment 审批后进入与匹配 tag 相同的 R2/GitHub 发布 Job。生产 tag 仍必须是 `v<package-version>`；其它 `v*` tag 经轻量 scope Job 判定后跳过打包。GitHub Release 已经公开后不允许 CI 用 `--clobber` 修改，只能恢复尚未公开的 draft。

打包时会从本包 `CHANGELOG.md` 提取与当前版本完全匹配的 `## [version]` 区段作为更新说明。正式发布必须先完成 Changelog 定版；找不到版本区段的本地 QA 构建只告警并省略更新说明。
