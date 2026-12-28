---
status: accepted
---

# 发布打包只保留 Windows，macOS 与 Linux 构建下线

## 背景

本仓库分叉为 Aperta 后同时维护三套桌面产物：Windows（Inno/MSI/ZIP）、macOS（双架构 ZIP + Squirrel.Mac，需签名与 Apple 公证）、Linux（AppImage/DEB/RPM），外加 Android APK。实际投入集中在 Windows 桌面，另外两条平台线带来的是持续成本而不是收益：

- macOS 线要求 Apple 开发者账号、`.p12` 证书、App Store Connect API Key 与公证轮询，CI 里有一整步凭据装配；未签名产物又要 ADR-0003 的 DMG 修复 helper 兜住 Gatekeeper。缺少任一凭据时，发布型 job 直接失败。
- Linux 线要装打包依赖、在 Ubuntu/Fedora 容器里真实安装 DEB/RPM，并为 AppImage/DEB/RPM 三种格式维护同一份清单语义。
- 更新合同按平台分叉：`latest.yml`（Windows）、`latest-mac.yml`（双架构合并）、`latest-linux.yml`，`verify-update-feed.mjs` 要逐个平台清单核对，`desktop-promote` 的 `platforms` 输入是三个值。
- 三条平台线共用同一个 workflow 矩阵与同一批 helper，任何打包链路改动都要在 macOS runner（分钟级、有排队）与 Linux 容器上回归，而这两个平台没有真实发布需求。

这些成本与 fork 当前的交付目标（Windows 桌面）不匹配。

## 决定

1. **发布矩阵只构建 Windows 两个架构**：`windows`（`windows-latest`，x64）与 `windows-arm64`（`windows-11-arm`，arm64）。两个架构必须分开跑：node-pty 这类原生依赖只按 runner 架构安装，跨架构打包会静默缺包。
2. **删除 macOS 与 Linux 的打包与发布路径**，包括 `scripts/release-mac.sh`、`apps/desktop/scripts/` 下的 `verify-mac-update.mjs`、`verify-linux-packages.mjs`、`merge-mac-update-metadata.mjs`、`build-mac-repair-helper.js`、`build/repair.applescript`、DMG 背景图资源，以及 `flake.nix` / `flake.lock` / `apps/desktop/nix/`。`apps/desktop/package.json` 只保留 `package:win*` / `dist:win*` / `pack:win*` 与 Windows 的 `verify:*` 入口。
3. **更新清单合同收敛为单一平台**：每次构建写 `latest.yml`，改名成 `latest-win-<arch>.yml` 暂存；发布前由 `merge-windows-update-metadata.mjs` 合并成一份 `latest.yml`（x64 在前，保证只读顶层 `path` 的旧客户端仍拿到 x64 安装包）。`desktop-promote` 的 `platforms` 只接受 `windows`，`PLATFORM_METADATA.windows.staged` 是两份架构清单。
4. **构建环境把平台白名单写死为 Windows**：`VETTA_VENDOR_PLATFORM` 只接受 `win32-x64` / `win32-arm64`，其余标签（含 `darwin-*` / `linux-*`）在校验阶段报错；vendor 运行时下载同样只接受这两个标签。
5. **不再读取 macOS 签名与验签变量**：`CSC_*`、`APPLE_*`、`MACOS_CERTIFICATE_*`、`VETTA_REQUIRE_MAC_SIGNATURE` 从 workflow、脚本与 `.env` 样例里一并移除，避免留下「配了也不生效」的假开关。
6. **保留不属于打包平台的代码**：`src/main/` 里的 macOS 运行时逻辑（ShipIt 交接、vendor 解压目录、dock tile 相关实现）、Linux/Android 的运行时分支、`apps/mobile/*`、以及 ssh-helper 的 linux/darwin 交叉编译目标（它跑在远端主机上，与桌面打包平台无关）都不动。删的是「产出安装包与发布产物」这一层。
7. **CI 门禁相应收敛但不同时放宽**：`desktop-packaged` 与 `desktop-upgrade-e2e` 的矩阵只剩 Windows；`quality.yml` 继续跑 `ubuntu-latest` 与 `windows-latest` 两条测试腿（覆盖 portable 逻辑与 Windows 路径/进程行为），它们不产出安装包。

## 备选方案

- **保留 macOS 构建、只在文档里标注「暂不发布」**。产物、清单、CI 步骤与凭据门禁继续存在，每次打包链路改动仍要为两个平台回归；这保留了本次要消除的全部成本。拒绝。
- **用 electron-builder 的 `--all` 在一次 job 里交叉打包**。原生依赖按 runner 架构安装，跨架构产物会缺包且不报错；arm64 仍需独立 runner。拒绝。
- **把 macOS/Linux 的脚本留在仓库里，仅从 workflow 摘掉**。留下无人执行、也无人测试的脚本与断言，下一次改合同时会同时维护两套事实源。拒绝。
- **顺带删掉 macOS 的运行时代码**。这些代码被 `src/main/` 的通用路径引用，删除会波及与本决策无关的行为，且 fork 仍可能在本地跑起来；`bun run dev` 在非 Windows 上仍可用。拒绝。

## 后果

- **不再向 macOS / Linux 用户交付安装包**。公开 feed 只出现 `latest.yml`，`verify-update-feed.mjs` 的默认清单收敛为它，`updaterMetadataPattern` 只匹配 `latest` / `latest-win-<arch>`。老客户端若曾按 `latest-mac.yml` / `latest-linux.yml` 取更新，本 fork 的 feed 上不会再有这些文件。
- **macOS/Linux 的使用方式变成从源码构建**（`bun run dev`、`bun run dist:desktop` 显式传平台参数），但没有发布流水线、没有签名、没有更新通道，也不再有人为这两个平台的产物回归。
- **ADR-0003 的 DMG 修复 helper 随 DMG 产物一起停止生效**，该记录标记为 superseded；将来恢复 macOS 构建时要连同签名/公证一起重新判断是否还需要 helper。
- **ADR-0195 的第 4 条（Linux 包身份）与第 6 条（Nix 取本仓库产物）不再适用**，第 1/3/5/7 条仍然有效：macOS 安装身份、`vetta://` 等兼容边界、Windows 产物命名保持原样。
- Windows 线自身没有行为变化：安装包格式、版本目录启动器、差分更新、R2 pending → promote、GitHub Release 追加逻辑全部保持。
- 维护负担的转移而非消失：如果将来要回到三平台，需要重建的不只是脚本，还有 macOS 凭据链与 Linux 容器安装校验，以及 `desktop-promote` / `verify-update-feed` 的多平台合同。
