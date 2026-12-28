---
status: accepted
---

# Aperta 使用自己的发布身份，与上游安装产物互不覆盖

> **部分被 [ADR-0196](./0196-windows-only-release-packaging.md) 取代（2026-12）**：本仓库停止产出 macOS 与
> Linux 安装包，因此第 4 条（Linux 包身份、`desktopName`、`/opt/Aperta` 布局）与第 6 条（Nix 取本仓库
> Release 产物）连同 `flake.nix` / `apps/desktop/nix/` 一起失效，产物文件名里也不再有 `AppImage` 与
> `-mac.zip` 这两类。第 1、2、3、5、7 条仍然有效：Windows 的 `appId` / `AppId` / 产物命名、运行时名
> `aperta`、派生标识的机械断言，以及 `vetta://` 等兼容边界保持原样，macOS 侧的身份代码只是不再被打包。
> 另注：**第 7 条中「保留 `@vetta/*` workspace 包名」一项已由 [ADR-0197](./0197-workspace-package-scope-aperta.md)
> 迁到 `@aperta/*`**——只改包标识，网络与落盘契约不变；第 7 条其余兼容边界仍然有效。

## 背景

仓库分叉为独立的 Aperta 后，产物要发布到维护者自己的 GitHub 仓库（`qubexa-ide/aperta-desktop`），而不是继续跟随上游 OpenVetta。上一轮的改名只覆盖了可见文案与界面，安装身份留了一批半改状态：

- `scripts/prepare-pack.js` 的 `appId` 已是 `com.aperta.desktop`，但 `src/main/mac-installer-handoff.ts` 仍等 `com.vetta.desktop.ShipIt`，`scripts/verify-mac-update.mjs` 仍断言旧 bundle id，`build/repair.applescript` 仍去找 `/Applications/Vetta.app`。
- `build/installer.iss` 里 `AppName`、`AppUserModelId`、`DefaultDirName` 都成了 Aperta，但 Inno 的 `AppId` GUID 仍是上游那个。Inno 用 `AppId` 判定「同一个产品」：沿用上游 GUID 时，装 Aperta 会去接管、卸载官方 Vetta 的安装记录，`CloseApplications=force` 还会关掉正在运行的官方应用。
- Linux 侧 `prepare-pack.js` 写出的包名仍是 `vetta`，`package.json#desktopName` 仍是 `vetta.desktop`，apt/rpm 包名与桌面入口都会和上游官方包撞名。
- 产物文件名由 `${productName}` 推导（`Aperta-<版本>-win-x64.exe` 等），但 `scripts/build-inno-installer.mjs`、`scripts/windows-packaging-contract.mjs`、`scripts/desktop-upgrade-e2e.mjs`、`scripts/packaged-e2e-binary.mjs` 还在按 `Vetta-…` 找自己的输出。
- `apps/desktop/nix/package.nix` 的 `src` 直接 `fetchurl` 上游仓库的 AppImage，等于把「另一方的仓库」当作构建输入。

这些都不是文案问题：它们决定安装、自动更新、桌面入口和权限主体落在谁身上。

## 决定

1. **安装身份归 Aperta。** macOS `appId` = `com.aperta.desktop`，派生的 `com.aperta.desktop.ShipIt` / `.computer-use` / `.dock-tile` 一并跟上；Windows `AppUserModelId` 保持与 `appId` 一致；Inno `AppId` 换成本产品自己的新 GUID，且不再复用上游值。`verify-mac-update.mjs` 与 `repair.applescript` 的候选路径都按新 bundle id / `Aperta.app` 校验。
2. **运行时名同样归 Aperta。** `src/shared/app-identity.ts` 的 `APP_RUNTIME_NAME` = `aperta`，与 `prepare-pack.js` 写进 asar 的 `package.json#name` 相等（该相等关系由 `src/shared/app-identity.test.ts` 断言）。它决定 userData 目录与 safeStorage 主密钥条目名，所以这一条把「Aperta 与官方 Vetta 装在同一台机器」时的配置、会话索引和已保存凭据彻底分开，不再互写同一条密钥。
3. **产物文件名跟随 `productName`。** 统一为 `Aperta-<version>-win-<arch>.{exe,msi,zip}`、`Aperta-<version>-{arm64,mac}.zip`、`Aperta-<version>.AppImage`；所有按名字找产物的脚本（Inno 构建、Windows 补充包合同、升级 E2E、打包二进制定位、R2 发布）用同一套名字。
4. **Linux 包身份归 Aperta。** 暂存 `package.json#name` = `aperta`（deb/rpm 的 `Package` 名跟着它），`desktopName` = `aperta.desktop`，安装布局 `/opt/Aperta/Aperta`、启动器 `/usr/bin/Aperta`（来自 `executableName`）、`Aperta.png`、`Aperta.xml`，`verify-linux-packages.mjs` 按这套断言。
5. **派生标识加机械断言，不再靠注释。** `src/main/mac-installer-handoff.test.ts` 断言 ShipIt label 去掉 `.ShipIt` 后等于 `prepare-pack.js` 的 `appId` 和 `verify-mac-update.mjs` 的 `expectedBundleIdentifier`；沿用 `windows-taskbar-identity.test.ts` 已有的「安装包、安装器与运行时使用同一个应用标识」写法。
6. **Nix 包取本仓库自己的产物。** `package.nix` 指向 `qubexa-ide/aperta-desktop` 的 Release；`hash` 因此不再是上游那份，首次构建要按 `nix build` 报出的实际值重算。
7. **仍然保留 `vetta` 字样的，是兼容边界而不是漏改：**
   - `vetta://` URL scheme 与 `Software\Classes\vetta` 注册、`desktop-config.json` 字段、`vetta.*` 日志通道名——改了会让既有插件、外部唤起和已有配置失效。
   - `updaterCacheDirName: "vetta-updater"`（`%LOCALAPPDATA%\vetta-updater`、`~/Library/Caches/vetta-updater`）——改名会让在途更新的差分基线失效，首次更新退化成全量下载。
   - `VETTA_*` 环境变量、`localStorage` 的 `vetta.desktop-spaces.*` 键、内部目录名 `VETTA_HOME`——纯内部标识，改名要动整个 monorepo 与用户数据。（原先同列的 `@vetta/*` workspace 包名已按 [ADR-0197](./0197-workspace-package-scope-aperta.md) 迁到 `@aperta/*`：只改包标识，不动网络与落盘契约。）
   - 插件市场的 `pluginPublisher` 等外部内容字段由发布者自己填，不在本仓库的标识边界内。

## 备选方案

- **只改界面品牌，安装身份继续跟上游。** 直接后果是 fork 的更新通道指向别人的仓库，用户装的是「Aperta」，实际被上游的 Release 产物覆盖和升级；与本仓库要独立发布的前提冲突。拒绝。
- **保留 Inno `AppId`，只在文档里提醒用户别同时装两个。** Inno 的判定发生在安装器内部，用户提示拦不住 `CloseApplications=force` 和卸载记录接管。拒绝。
- **把 `vetta://`、`vetta-updater`、包名一起改成 Aperta。** 收益只是命名一致，代价是打断既有配置、在途更新差分与整个 monorepo 的引用；这些标识本身不含品牌承诺。拒绝。
- **给 ShipIt label 做「新旧两个 label 都探测」的兼容。** 本仓库还没有以旧 label 发布过的安装基数，双探测只会把配置错误掩盖成偶发失败。拒绝。

## 后果

- 运行时名改名后，以 `vetta` 名义跑过的旧构建不会被新构建接管：`%APPDATA%\aperta`（macOS `~/Library/Application Support/aperta`）从空目录开始，已保存的 API key 要重新填一次。开发者可以手工把旧目录整体改名过去，但这不是发布流程的一部分。
- 换 `AppId` 后，用旧 GUID 装过本仓库构建产物的机器不会被新安装器识别为同一产品，卸载列表里会留下一条指向同一目录的旧记录；这些是开发期产物，不做迁移。
- ShipIt / TCC / 通知主体都换了 bundle id：从官方 Vetta 升级过来的用户要重新授予辅助功能、屏幕录制、本地网络权限，macOS 不会带着旧授权走。
- Linux 包名与桌面入口改名后，`apt` 眼里 `aperta` 与上游 `vetta` 是两个包，可以并存但不会互相升级；老用户按新包名重装。
- 任何后续改名都要同时动 `prepare-pack.js`、`installer.iss`、`windows-taskbar-identity.ts`、`mac-installer-handoff.ts` 与三个 `verify-*.mjs`，第 5 条的断言会在漏改时报错，而不是留到用户机器上。
- `nix build` 在当前 checkout 会因 `hash` 占位失败，直到本仓库真的发布了带该版本的 Release 并按实际值填 hash。
