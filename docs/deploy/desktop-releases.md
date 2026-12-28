# 桌面应用发布与自动更新

本仓库只交付 Windows 安装包（见 `docs/adr/0196-windows-only-release-packaging.md`）。桌面端更新文档集中在 [`docs/desktop/`](../desktop/README.md)：

- [`windows-auto-update.md`](../desktop/windows-auto-update.md)：`electron-updater + Inno Setup + 版本目录启动器`。含 R2 test/stable 与 GitHub Releases 更新源、EXE/blockmap 差分下载、后台版本准备与健康确认回退、Cloudflare/R2 配置要求，以及跨平台通用的更新源拓扑与发布脚本行为。

文档包含本地闭环测试、发布前检查清单，以及开发过程中遇到的故障、原因、修复与日志排查方法。

历史 macOS（Squirrel.Mac 签名公证）与 Linux（AppImage/DEB/RPM）发布文档随构建下线一并移除；需要从上游仓库查阅。
