# Desktop 开发文档

- [构建模式与环境变量](./build-modes.md) · [English](./build-modes.en.md)：开源版（serv-less）与商业版两种发行形态、Windows 前置检查、环境变量参考、机密变量约定与 CI 配置。
- [Windows 自动更新、R2 发版与排障](./windows-auto-update.md)：Inno 后台版本目录、稳定启动器与回退、增量下载原理、历史问题和排障清单；跨平台通用部分（更新源拓扑、Cloudflare/R2 配置、发布脚本行为）也写在这份里。
- [桌面应用发布入口](../deploy/desktop-releases.md)：兼容旧链接的导航页。
- [发版下载与失败恢复](./release-ci.md)：发版直接下载依赖与资源、失败任务独立重跑。
- [看板（Kanban）功能介绍](./kanban-board.md)：三条泳道、Agent 自行认领派单、并发闸门与依赖顺序。
- [看板与工作区视图：方案评估](./kanban-board-evaluation.md)：本轮取舍依据、需求覆盖对照、测试范围与遗留风险。
- [设计画廊（Design Gallery）功能介绍](./design-gallery.md)：设计稿的注册中心——主动收集、画布全景封面、点卡回到最近的会话、新建与导入。
- [Desktop 性能记录](./preformance/README.md)：性能问题的复现方法、定位过程、优化方案与前后数据。

发布交付只有 Windows：同一套更新源配置、发布脚本、更新状态机与 CI 编排（`.github/workflows/desktop-release.yml`，一个 tag 出 x64 与 arm64 两个架构，各自写 `latest-win-<arch>.yml`，发布前合并成 `latest.yml`）。源码仍保留 macOS 与 Linux 的运行时代码，可以在本机 `bun run dev`，但不再产出这些平台的安装包，也不进入发布矩阵。
