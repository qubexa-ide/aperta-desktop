---
status: superseded by ADR-0196
---

# macOS DMG 内置 AppleScript 修复 helper

> **本决策已停止生效（2026-12）**：本 fork 只交付 Windows 安装包，macOS 打包与 DMG 产物一并下线
> （见 [ADR-0196](./0196-windows-only-release-packaging.md)）。`apps/desktop/build/repair.applescript`、
> DMG 背景图与 `prepare-pack.js` 的 `dmg` 配置已删除，因此不再有「DMG 里第三个图标」这一交付形态。
> 下面的背景、取舍与后果保留原样，供将来恢复 macOS 构建时参考；恢复时要连同 `mac.identity` /
> `notarize` 一起重新接入，并按第 3 条判断 helper 是否还需要。

Aperta 的 macOS 构建当前刻意不做代码签名与公证（`mac.identity: null` / `notarize: false`，见 `apps/desktop/scripts/prepare-pack.js`）。其直接后果是：用户从 DMG 把 `Aperta.app` 拖入 `/Applications` 后首次启动，会被 Gatekeeper 以「应用程序已损坏，无法打开」拦下，必须先对 app bundle 跑 `xattr -dr com.apple.quarantine` 摘除隔离属性。

为此在 DMG 内除了 `Aperta.app` 与 `/Applications` 快捷方式之外，再放一个 AppleScript 编译产物 `Repair Aperta.app`：用户在 DMG 窗口 control-click 该 app → 「打开」一次绕过 Gatekeeper，它会通过 `do shell script ... with administrator privileges` 弹 macOS 原生密码框、对 `/Applications/Aperta.app`（再退一档查 `~/Applications/Aperta.app`）执行 xattr 摘除，完成后启动主 app。

## Considered options

- **DMG 里放 `.command` 脚本**。零构建成本（纯文本脚本），但双击会打开 Terminal 黑窗、`sudo` 用英文 prompt 询问密码，与「简约高级感 DMG」目标冲突；且 `.command` 自身同样会被 quarantine 拦下，首次执行仍要 control-click → 「打开」，并不比 helper.app 省一步。拒绝。
- **只在 DMG 背景图上印 `sudo xattr ...` 命令**。零运行时风险、零脚本维护，但要求非技术用户复制长命令到 Terminal、理解 sudo 提示，失败率高；且这条命令一旦未来 app bundle id 变化或路径变化就过期，更新成本反而比 helper.app 高。拒绝。
- **在主 app 内做首次启动检测并自我修复**。不可行：quarantine 会在 app 启动前由 Gatekeeper 直接阻断，主 app 根本拿不到执行机会去检测自己。
- **AppleScript 编译的 helper.app**（采用）。用 macOS 原生密码弹窗（`do shell script with administrator privileges`），不打开 Terminal、不出现命令行字样，是 unsigned 前提下最贴近商业软件的体验。代价：构建时需要 macOS host 跑 `osacompile`（与「mac 打包必须在 mac host」的现状一致，没有新增平台依赖）；helper.app 自身仍 unsigned，首次仍需用户 control-click → 「打开」一次（这一限制在 DMG 背景图上以提示文字明示）。

## Consequences

- helper.app 的名字与对话框文案是 DMG 用户首次安装路径上的**显式步骤**之一。改名、删除或换成 `.command`，老用户复装时会找不到熟悉的入口，所以这个交付形态是难撤销的决策。
  - **现状（改名已发生）**：本仓库改名 Aperta 后，helper 交付名从 `修复已损坏.app` 改为 `Repair Aperta.app`，界面文案同步改成英文（见 ADR-0194 英文唯一）。入口名与旧安装指引因此不同，这是改名的必然代价，不是新增的交付形态变化。
- helper.app 把 `/Applications/Aperta.app` 与 `~/Applications/Aperta.app` 两个候选路径硬编码在 AppleScript 里。`productName` 再改名时，AppleScript 源 `apps/desktop/build/repair.applescript` 与 `scripts/prepare-pack.js` 的 `dmg.contents`、`scripts/build-mac-repair-helper.js` 的输出名必须一起改，否则修复会静默失败为「请先拖入 Applications」错提示。
- 一旦后续启用代码签名 + 公证（`mac.identity` / `notarize` 改为有效值），quarantine 不再成为首次启动障碍，此 helper 即可移除。届时应删除 `Repair Aperta.app`、`build-mac-repair-helper.js`、DMG 中第三个图标位与背景图上的「右键打开」提示文字，并把本 ADR 标记为 superseded。
  - **现状（2026-07）**：签名+公证曾按环境变量接入（`prepare-pack.js` 的 `resolveMacSigning()`）。凭据齐全的构建走两图标版式、不带 helper；未配凭据的构建仍是本 ADR 描述的三图标形态。
  - **现状（2026-12）**：macOS 构建下线，`resolveMacSigning()` 与签名/公证环境变量、`docs/deploy/apple-code-signing.md` 一并移除，本 ADR 因此标记 superseded。
- DMG 视觉布局（660×440、三列水平、底部一行右键打开提示）是为容纳 helper.app 第三个图标位而定的。移除 helper 后窗口尺寸与背景图也应一并瘦回两图标常规版式。
