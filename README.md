<p align="center">
  <img src="docs/assets/banner.webp" alt="Aperta">
</p>

<h1 align="center">Aperta</h1>

<p align="center">
  An open-source desktop AI agent for real work — local-first, extensible, and under your control.
</p>

<p align="center">
  <a href="https://github.com/qubexa-ide/aperta-desktop/releases"><img src="https://img.shields.io/github/v/release/qubexa-ide/aperta-desktop?label=release" alt="Latest release"></a>
  <a href="https://github.com/qubexa-ide/aperta-desktop/tree/HEAD/apps/docs-site"><img src="https://img.shields.io/badge/docs-in%20this%20repository-f06449" alt="Documentation"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-Apache--2.0-blue" alt="Apache-2.0 license"></a>
  <img src="https://img.shields.io/badge/platform-macOS%20%7C%20Windows%20%7C%20Linux-lightgrey" alt="macOS, Windows, and Linux">
</p>

<p align="center">
  <b>English</b> ·
  <a href="README.zh-CN.md">简体中文</a> ·
  <a href="https://github.com/qubexa-ide/aperta-desktop/releases">Download</a> ·
  <a href="https://github.com/qubexa-ide/aperta-desktop/blob/HEAD/apps/docs-site/content/docs/en/getting-started/index.mdx">Get started</a> ·
  <a href="https://github.com/qubexa-ide/aperta-desktop/discussions">Discussions</a> ·
  <a href="CONTRIBUTING.md">Contributing</a>
</p>

---

Aperta brings models, project files, local tools, and reusable capabilities into one desktop workspace. Use it for coding, documents, data, research, creative work, and repeatable workflows without giving up control of the environment where the work happens.

It is more than a chat interface: Aperta can inspect a workspace, use tools with visible permission boundaries, produce real files, and keep the execution trail available for review.

<p align="center">
  <img src="docs/assets/screenshot.webp" alt="Aperta desktop workspace">
</p>

## Why Aperta

| | What it means |
|---|---|
| **Local-first workspace** | Projects, sessions, files, and execution live in the environment you choose. |
| **Bring your own models** | Connect supported providers, OpenAI-compatible endpoints, or local inference through BYOK. |
| **Real tools and artifacts** | Work with code, documents, spreadsheets, media, commands, and generated files in one task flow. |
| **Reviewable execution** | Tool calls, plans, permissions, progress, results, and recovery paths remain visible. |
| **Reusable workflows** | Extend the agent with skills, MCP servers, plugins, themes, knowledge, batch tasks, and automation. |
| **Open client stack** | The desktop app, CLI, SDK, plugin system, themes, mobile client, and IM gateway are developed in this repository. |

## Start here

| I want to… | Start with |
|---|---|
| Use the desktop app | [Download for macOS, Windows, or Linux](https://github.com/qubexa-ide/aperta-desktop/releases), then follow [installation and first setup](https://github.com/qubexa-ide/aperta-desktop/blob/HEAD/apps/docs-site/content/docs/en/getting-started/index.mdx). |
| Use Aperta on a phone | Build the clients in [`apps/mobile`](apps/mobile) — Swift/SwiftUI for iOS and Kotlin Multiplatform for Android. Beta distribution is yours to configure. |
| Complete a real task | Follow the [first-task walkthrough](https://github.com/qubexa-ide/aperta-desktop/blob/HEAD/apps/docs-site/content/docs/en/getting-started/first-task.mdx). |
| Understand the product | Read the [product guide](https://github.com/qubexa-ide/aperta-desktop/blob/HEAD/apps/docs-site/content/docs/en/product/overview.mdx) and [security and data boundaries](https://github.com/qubexa-ide/aperta-desktop/blob/HEAD/apps/docs-site/content/docs/en/reference/security-and-data.mdx). |
| Build an extension | Choose between [skills, MCP, plugins, themes, SDK, RPC, and CLI](https://github.com/qubexa-ide/aperta-desktop/blob/HEAD/apps/docs-site/content/docs/en/developers/overview.mdx). |
| Contribute code | Read [`QUICKSTART.md`](QUICKSTART.md) and [`CONTRIBUTING.md`](CONTRIBUTING.md). |

### Run from source

Requires **Bun 1.3+** and **Node.js 20+**.

```bash
git clone https://github.com/qubexa-ide/aperta-desktop.git
cd aperta-desktop
git switch dev
bun install
cd apps/desktop
bun run dev
```

The development app uses `~/.vetta-dev` by default, keeping installed-app data in `~/.vetta` untouched. Root-level `bun run dev` watches core libraries; it does not launch Electron. See [`QUICKSTART.md`](QUICKSTART.md) for the complete setup and validation commands.

## What you can do

- **Work in projects and sessions.** Keep task history, files, context, artifacts, and execution details together.
- **Use local and external tools.** New sessions run tools in a sandbox by default; actions outside the project ask for approval.
- **Handle professional artifacts.** Preview and work with source code, PDF, Office files, spreadsheets, images, audio, video, SVG, and generated UI.
- **Scale a proven task.** Run the same workflow across directories with batch tasks, or schedule it as an automation.
- **Reuse organizational knowledge.** Build local knowledge bases and install reusable skills or scenarios.
- **Keep working away from the desk.** Use supported IM bridges, webhooks, notifications, quick entry, and native desktop integrations.

The public documentation has the current task guides and screenshots: [browse all product capabilities](https://github.com/qubexa-ide/aperta-desktop/blob/HEAD/apps/docs-site/content/docs/en/product/overview.mdx).

## Swarm

Give one agent a big task and let it lead a team. The agent you are talking to becomes the **queen**: it splits up the work, sends out **workers** that run at the same time, checks the results, and reports back to you.

<p align="center">
  <img src="apps/docs-site/public/images/product/swarm-card-en.webp" width="80%" alt="Swarm card in a conversation, listing four tasks, the worker on each one, and overall progress">
</p>

- **Nothing to set up.** The queen decides how many workers to send and what each one does. Let Aperta start a swarm when the task suits it, or type `/` and pick **Swarm collaboration** yourself.
- **Workers talk to each other.** They ask and answer on a shared board, and you can read every message.
- **No overwritten files.** By default, each worker edits its own copy, and the queen merges finished changes into your project. You can undo a merge until the swarm ends.
- **Step in at any time.** Message the queen to change the plan, `@` a worker to talk to it directly, or pause the whole swarm.
- **Save what works.** Write down how a job should be divided as a swarm skill, in plain language, and reuse it with `/`.

<p align="center">
  <img src="apps/docs-site/public/images/product/swarm-panel-en.webp" alt="Swarm panel in three views: Overview with the goal and tasks, Board with messages between workers, and Hive map with each worker's status">
</p>

Swarms suit work that splits into separate parts, such as research, multi-page design, or a feature with a page and a server side. Every worker uses your model quota, so a single agent is faster and cheaper for small changes. Requires Aperta 0.6.63 or later. See the [swarm guide](https://github.com/qubexa-ide/aperta-desktop/blob/HEAD/apps/docs-site/content/docs/en/product/swarm.mdx).

## Git and code review

Review what the agent changed, write the commit message, and commit without leaving the session.

<p align="center">
  <img src="docs/assets/git-graph.webp" alt="Git panel in Aperta with the conversation on the left, the commit graph in the middle, and a commit's files and diff on the right">
</p>

- **AI commit messages.** Click ✨ in the commit box and Aperta writes the message from your diff. It follows the rules in the project's `AGENTS.md` / `CLAUDE.md` first, then your own template, and matches the style of recent commits. Stop it at any time or edit the result, and pick the model it uses in settings. It never adds a session to your sidebar.
- **Review each turn.** See only the files changed in the last turn. Revert or restore them one by one, comment on specific lines, and send all your comments back to the agent at once.
- **Everyday Git in one panel.** Stage, discard, resolve conflicts, commit, amend, pull, and push. Switch branches and commit from the session's top bar too.
- **Commit graph.** Browse local and remote branches, and open any commit to see its files and diffs. Right-click to create a branch, check out, or reset; checkout and reset ask for confirmation first.

Staging only part of a file is not supported yet; use the built-in terminal for that.

### GitHub Workbench

The GitHub Workbench plugin lets you handle issues and pull requests without leaving Aperta. It is not preinstalled: open **Capabilities** in the sidebar, search for **GitHub Workbench**, and add it.

<p align="center">
  <img src="docs/assets/github-workbench.webp" width="49%" alt="GitHub Workbench page in Aperta with a list of items that need you and an open issue beside it">
  <img src="docs/assets/github-repository.webp" width="49%" alt="GitHub tab in a Aperta project showing repository stats, the current branch, and open issues">
</p>

- **See what needs you.** Review requests, your own pull requests with failing CI or requested changes, mentions, and assignments, all in one list.
- **Hand it to the AI.** Triage an issue, draft a reply, review a pull request, or fix CI in a new session inside your local clone. The AI is told to draft first and wait for your confirmation before it posts, merges, or pushes.
- **Keep the repository beside your code.** The GitHub tab shows repository stats, the current branch's pull request and checks, and every issue. It can also draft a pull request with AI.
- **Confirm before anything changes.** Commenting, approving, merging, labeling, and closing from the workbench show the exact command first.

It needs Aperta 0.6.32 or later and the [GitHub CLI](https://cli.github.com/), signed in with `gh auth login`. See the [plugin README](https://github.com/openvetta/vetta-official-marketplace/blob/main/abilities/plugins/gh-workbench/README.md) in the upstream marketplace it ships from.

## Remote development

Open a folder on an SSH host as a project. The agent's commands, file edits, and searches run on that machine, while model keys and session history stay on your computer.

<p align="center">
  <img src="docs/assets/remote-development.webp" alt="Remote project in Aperta with the conversation and a remote terminal on the left and the port mapping panel on the right">
</p>

- **Uses your existing SSH setup.** If `ssh host` works in your terminal, Aperta can connect. Import aliases from `~/.ssh/config`; jump hosts keep working.
- **Map remote ports to your computer.** The port mapping panel lists services running on the host with their process, command line, and start time. Map one with a click and preview it in the built-in browser, or stop the process holding a port.
- **A terminal on the host.** The session terminal opens in the remote project folder, and the Git panel works on the remote repository.
- **Background tasks keep running.** Dev servers the agent starts survive a dropped connection when Aperta's small helper can run on the host.

Remote hosts need Linux or macOS; you can connect from macOS, Windows, or Linux. Remote projects have no sandbox, so commands run with the permissions of your login account. See [projects on a remote host](https://github.com/qubexa-ide/aperta-desktop/blob/HEAD/apps/docs-site/content/docs/en/core/workspaces-and-sessions.mdx#projects-on-a-remote-host) and [platform support](https://github.com/qubexa-ide/aperta-desktop/blob/HEAD/apps/docs-site/content/docs/en/reference/compatibility.mdx).

## iPhone and iPad

<p align="center">
  <a href="https://testflight.apple.com/join/PF18AF4K"><img src="docs/assets/testflight-icon.webp" width="96" alt="TestFlight icon"></a>
</p>

<p align="center">
  <a href="https://testflight.apple.com/join/PF18AF4K"><b>Join the public beta on TestFlight</b></a>
</p>

Pair your phone with Aperta on your computer to follow running sessions, send follow-ups, answer the agent's questions, and stop tasks while you are away from the desk. The connection is end-to-end encrypted, over your local network or a relay.

Requires iOS or iPadOS 26 or later, and the Aperta desktop app on your computer. Install Apple's TestFlight app first, then open the link on your device.

<p align="center">
  <img src="docs/assets/design-banner.webp" alt="Aperta Design">
</p>

## Aperta Design

Aperta Design is the design canvas built into the desktop app. Describe the screens you need, and Aperta lays them out side by side. Every frame is a real React page rather than a picture.

<p align="center">
  <img src="docs/assets/design-gallery.webp" width="49%" alt="Aperta Design gallery with ready-made styles">
  <img src="docs/assets/design-canvas.webp" width="49%" alt="Aperta Design canvas with the conversation on the left and a selected landing page frame on the right">
</p>

- **Design more than app screens.** Make mobile, watch, and desktop interfaces, landing pages, slides, and posters, and mix sizes in one design.
- **Point at what to change.** Select a frame or a single element and say what you want, or pin notes on the canvas for Aperta to work through.
- **Click through it.** Switch to interaction mode to follow real links between screens at preset device sizes.
- **Go back to any version.** Aperta saves a version after each change it completes, and restoring one keeps your current state too.
- **Take it with you.** Export images, PDF, or mockups, or send a `.vetdz` share file. The design itself is a `.vetd` folder of source files that can live in Git.

Open **Design** in the sidebar to start from a blank design or a ready-made style. See the [Aperta Design guide](https://github.com/qubexa-ide/aperta-desktop/blob/HEAD/apps/docs-site/content/docs/en/product/design.mdx).

### Made with Aperta Design

These are release cards for Aperta itself, all designed in Aperta Design.

<p align="center">
  <img src="docs/assets/design-release-0.6.34.webp" width="49%" alt="Aperta 0.6.34 release card in a pixel game style">
  <img src="docs/assets/design-release-0.6.35.webp" width="49%" alt="Aperta 0.6.35 release card in a bold pop style">
  <img src="docs/assets/design-release-0.6.36.webp" width="49%" alt="Aperta 0.6.36 release card in a riso print style">
  <img src="docs/assets/design-release-0.6.39.webp" width="49%" alt="Aperta 0.6.39 release card in a neon sign style">
</p>

### Designs for every device

Aperta Design also covers multi-device work, with frames sized for each screen.

**Watch**

<p align="center">
  <img src="docs/assets/design-watch-sleep.webp" width="49%" alt="Sleep summary screen on a watch, designed in Aperta Design">
  <img src="docs/assets/design-watch-recorder.webp" width="49%" alt="Meeting recorder screen on a watch, designed in Aperta Design">
</p>

**iPad & iPhone**

<p align="center">
  <img src="docs/assets/design-ipad-meeting.webp" width="72%" alt="Meeting details on an iPad in Aperta Design interaction mode">
  <img src="docs/assets/design-iphone-community.webp" width="25%" alt="Community app home screen on an iPhone, designed in Aperta Design">
</p>

### Posters

These Aperta posters were designed in Aperta Design too.

<p align="center">
  <img src="docs/assets/design-poster-thanks-comic.webp" width="32%" alt="Thank-you poster for the LINUX DO community in a comic panel style">
  <img src="docs/assets/design-poster-thanks-handheld.webp" width="32%" alt="Thank-you poster for the LINUX DO community styled as a retro handheld console">
  <img src="docs/assets/design-poster-intro.webp" width="32%" alt="Aperta product poster with the app icon on a dark blue background">
</p>

### Logos

Aperta Design works for logos and app icons as well.

<p align="center">
  <img src="docs/assets/design-logo-play.webp" width="49%" alt="App icon with a white play symbol on a blue gradient shape, designed in Aperta Design">
  <img src="docs/assets/design-logo-hexagon.webp" width="49%" alt="App icon with a white letter G made of folded strips on a blue hexagon, designed in Aperta Design">
  <img src="docs/assets/design-logo-vetta-plans.webp" width="98%" alt="Eight app icon proposals for Aperta, designed in Aperta Design">
</p>

## Automation and batch tasks

Once a task works in a normal session, put it on a schedule or run it across many folders.

<p align="center">
  <img src="apps/docs-site/public/images/product/batch-tasks.webp" width="80%" alt="Batch Tasks in Aperta with 300 folders queued and three running at once">
</p>

**Automation: one task, on a schedule**

- **Pick when it runs.** Once, every few minutes, hourly, daily, weekly, monthly, or with a cron expression.
- **Start fresh or keep the context.** Each run can open a new session or continue in the same one.
- **Get the result where you chat.** Send it to a Claw conversation or a group bot webhook.
- **Check what happened.** The run history shows successes, failures, and skipped or missed runs, and opens the session behind each run.

**Batch tasks: one prompt, many folders**

- **Every folder gets its own session.** Set the prompt, model, and timeout once, and choose how many run at the same time.
- **Check for real files.** List the files each folder must end up with; a task only counts as done when they exist.
- **Rerun only the failures.** Reset the failed folders without touching the finished ones.

Automations run on your computer, so Aperta must be open and the computer awake. Missed runs are recorded but not made up later. See the [automation](https://github.com/qubexa-ide/aperta-desktop/blob/HEAD/apps/docs-site/content/docs/en/product/automation.mdx) and [batch task](https://github.com/qubexa-ide/aperta-desktop/blob/HEAD/apps/docs-site/content/docs/en/product/batch-tasks.mdx) guides.

## Plugins

Plugins add new pages, panels, and agent tools to Aperta. Find them under **Capabilities** in the sidebar, next to skills, MCP connectors, and bundles.

<p align="center">
  <img src="docs/assets/abilities.webp" width="49%" alt="Abilities page in Aperta listing plugins, skills, and connectors to add">
  <img src="docs/assets/plugin-detail.webp" width="49%" alt="Detail page of the Memory plugin with buttons to disable, reload, review permissions, and remove it">
</p>

- **Change more than the chat.** A plugin can add a full page, an activity or bottom panel, file previews, message cards, and top bar buttons.
- **Give the agent new abilities.** Plugins can register tools and hooks, and bundle skills and MCP servers. They can also connect model, image, video, and OCR services.
- **You approve the permissions.** Each plugin declares what it needs. You grant permissions when you enable it and can review them later.
- **Use your own sources.** Add a GitHub repository as an ability source, including private ones, or import a `.vettapkg` file.

Git, Aperta Design, and the built-in browser are plugins too. To write your own, see [Build a plugin from any directory](#build-a-plugin-from-any-directory).

## Extension model

Aperta exposes several extension levels so a simple workflow does not need to become a full plugin:

| Extension | Use it for | Guide |
|---|---|---|
| **Skill** | Teach the agent a repeatable method or domain workflow. | [Abilities](https://github.com/qubexa-ide/aperta-desktop/blob/HEAD/apps/docs-site/content/docs/en/product/abilities.mdx) |
| **MCP** | Connect external tools and data over a standard protocol. | [MCP connectors](https://github.com/qubexa-ide/aperta-desktop/blob/HEAD/apps/docs-site/content/docs/en/product/mcp.mdx) |
| **Plugin** | Extend the desktop UI, files, messages, tools, and host actions. | [Plugin development](https://github.com/qubexa-ide/aperta-desktop/blob/HEAD/apps/docs-site/content/docs/en/plugins/overview.mdx) |
| **Theme** | Replace the visual system and provide theme-specific pages. | [Theme development](https://github.com/qubexa-ide/aperta-desktop/blob/HEAD/apps/docs-site/content/docs/en/themes/overview.mdx) |
| **SDK / RPC / CLI** | Embed or drive the agent from another application or process. | [Developer paths](https://github.com/qubexa-ide/aperta-desktop/blob/HEAD/apps/docs-site/content/docs/en/developers/overview.mdx) |

### Build a plugin from any directory

You do not need this repository, or a Aperta source checkout, to build a plugin. Nor does an agent:

```bash
npx @aperta-org/plugin-cli init --id my-plugin --name "My Plugin"
cd my-plugin && npm install
npx vetta-plugin-cli docs        # where the manual is, and which SDK version it documents
npm run install:vetta            # build, package, install into the running desktop app
npx vetta-plugin-cli watch       # hot reload: the host loads the plugin from this directory
```

`init` also writes an `AGENTS.md`, so **any** coding agent — Claude Code, Cursor, or Aperta's own —
picks the project up without host-side setup. The plugin manual ships inside
`@aperta-org/plugin-sdk`, so the contract an agent reads is the contract the project compiles
against; `docs` locates it rather than anyone hard-coding a `node_modules` path.

To publish several abilities from one repository, scaffold a marketplace:

```bash
npx @aperta-org/plugin-cli init hub --name my-market \
  --repository https://github.com/me/my-market --min-app-version 0.55.0
```

That lays down the index, the `abilities/` layout, a repository-level `AGENTS.md`, and CI running
`vetta-plugin-cli sync --check`, which keeps `.vetta/marketplace.json` reconciled with each ability
package. Development commands always act on the nearest ability directory, so working inside a
marketplace is identical to working on a standalone plugin.

Plugins declare capabilities in `plugin.json`; privileged operations are authorized by the host and checked again at runtime. Plugins run inside the desktop renderer and should be treated as curated code, not as an arbitrary-code sandbox. Read the [plugin trust and permission model](https://github.com/qubexa-ide/aperta-desktop/blob/HEAD/apps/docs-site/content/docs/en/plugins/manifest-and-permissions.mdx) before distributing one.

## Data and build modes

A source checkout produces the **lite** build by default. It has no dependency on a backend you do not run: no account, subscription, remote administration, or hosted marketplace is required. Model requests go to the endpoint you configure, and credentials remain in local credential storage.

A build may enable the optional `vetta-serv` integration for accounts, subscriptions, and a hosted marketplace. That integration is selected at build time; it is not silently enabled in a lite build.

Local-first does not mean zero network traffic. Model providers, MCP servers, plugins, webhooks, IM integrations, and update sources can each create their own data boundary. Review:

- [Security and data boundaries](https://github.com/qubexa-ide/aperta-desktop/blob/HEAD/apps/docs-site/content/docs/en/reference/security-and-data.mdx)
- [Configuration paths](https://github.com/qubexa-ide/aperta-desktop/blob/HEAD/apps/docs-site/content/docs/en/reference/configuration-paths.mdx)
- [Build modes and environment variables](docs/desktop/build-modes.en.md)
- [Security policy](SECURITY.md)

## Repository map

This is a Bun/TypeScript monorepo with additional Swift, Kotlin and Go applications. Dependencies point from applications toward reusable packages; `packages/*` never depend on `apps/*`.

| Area | Responsibility |
|---|---|
| [`apps/desktop`](apps/desktop) | Electron desktop host and renderer |
| [`apps/cli-host`](apps/cli-host) | CLI host for the coding agent |
| [`apps/docs-site`](apps/docs-site) | Next.js documentation site; deploy it wherever you publish your docs |
| [`apps/mobile/client-apple`](apps/mobile/client-apple) | Native iOS client in Swift/SwiftUI (pairs with the desktop over LAN or relay, end-to-end encrypted) |
| [`apps/mobile/client-android`](apps/mobile/client-android) | Kotlin Multiplatform Android client (frozen at protocol v1, kept for reference) |
| [`apps/im-gateway`](apps/im-gateway) | Go IM sidecar gateway |
| [`packages/ai`](packages/ai) · [`packages/agent`](packages/agent) | Provider abstraction and the agent loop |
| [`packages/coding-agent`](packages/coding-agent) · `packages/runtime-*` | Product composition, runtime contracts, tools, storage, MCP, and host adapters |
| [`packages/plugins`](packages/plugins) · [`packages/themes`](packages/themes) | Extension SDKs, presets, and themes |

Architecture details and public integration contracts live in the [developer documentation](https://github.com/qubexa-ide/aperta-desktop/blob/HEAD/apps/docs-site/content/docs/en/developers/architecture.mdx) and [`docs/adr/`](docs/adr/).

## Develop and contribute

Use Bun and the repository scripts; do not run bare `bun test` in this monorepo.

```bash
bun run check:quick              # changed-file lint and architecture guards
bun run check                    # full lint, types, and architecture guards
bun run test:pkg <package-name>  # focused package tests
bun run test:changed             # tests affected by the current diff
```

Pull requests target the **`dev`** branch. The contribution map, test expectations, and review bar are in [`CONTRIBUTING.md`](CONTRIBUTING.md). Architecture and Agent collaboration rules are in [`AGENTS.md`](AGENTS.md).

Questions and early ideas belong in [GitHub Discussions](https://github.com/qubexa-ide/aperta-desktop/discussions). Report vulnerabilities privately through [GitHub Security Advisories](https://github.com/qubexa-ide/aperta-desktop/security/advisories/new).

## Documentation

- [User and product guides](https://github.com/qubexa-ide/aperta-desktop/blob/HEAD/apps/docs-site/content/docs/en/product/overview.mdx)
- [Plugin development](https://github.com/qubexa-ide/aperta-desktop/blob/HEAD/apps/docs-site/content/docs/en/plugins/overview.mdx)
- [Theme development](https://github.com/qubexa-ide/aperta-desktop/blob/HEAD/apps/docs-site/content/docs/en/themes/overview.mdx)
- [SDK, RPC, CLI, and architecture](https://github.com/qubexa-ide/aperta-desktop/blob/HEAD/apps/docs-site/content/docs/en/developers/overview.mdx)
- [Troubleshooting](https://github.com/qubexa-ide/aperta-desktop/blob/HEAD/apps/docs-site/content/docs/en/troubleshooting.mdx)
- [`QUICKSTART.md`](QUICKSTART.md) for repository setup
- [`CONTRIBUTING.md`](CONTRIBUTING.md) for contributions
- [`docs/adr/`](docs/adr/) for architecture decisions

Once deployed, the documentation site also serves `llms.txt`, `llms-full.txt`, and a Markdown representation of each page for agent consumption.

## Community

This repository is a standalone derivative: it is not maintained by, or synchronised with, the
upstream Open Vetta project. Ask questions, share workflows, skills, plugins and themes, and file
early ideas in [GitHub Discussions](https://github.com/qubexa-ide/aperta-desktop/discussions).

Report vulnerabilities privately through [GitHub Security Advisories](https://github.com/qubexa-ide/aperta-desktop/security/advisories/new) —
please do not open a public issue for them.

## Credits and license

Aperta builds on work from the wider open-source ecosystem, including pi, Codex CLI, MCP, Electron, React, Bun, models.dev, and the projects listed in [`NOTICE`](NOTICE). The complete third-party inventory and original notices live there.

Special thanks to [taste-skill](https://github.com/Leonxlnx/taste-skill) (MIT) and its author. The design-direction library, app-screen rules and Unsplash photo index in the vetta-ui-design plugin come from this project. Its careful study of award-winning sites and real product screens is what moves vetta-ui-design away from templated design.

Licensed under [Apache-2.0](LICENSE).


## Contributors

Thanks to everyone who has contributed to Aperta. Want to join them? Start with [`CONTRIBUTING.md`](CONTRIBUTING.md).

<a href="https://github.com/qubexa-ide/aperta-desktop/graphs/contributors">
  <img src="https://contrib.rocks/image?repo=qubexa-ide/aperta-desktop" alt="Aperta contributors">
</a>

## Star History

<a href="https://www.star-history.com/?repos=qubexa-ide%2Faperta-desktop&type=date&legend=top-left">
 <picture>
   <source media="(prefers-color-scheme: dark)" srcset="https://api.star-history.com/chart?repos=qubexa-ide/aperta-desktop&type=date&theme=dark&legend=top-left" />
   <source media="(prefers-color-scheme: light)" srcset="https://api.star-history.com/chart?repos=qubexa-ide/aperta-desktop&type=date&legend=top-left" />
   <img alt="Star History Chart" src="https://api.star-history.com/chart?repos=qubexa-ide/aperta-desktop&type=date&legend=top-left" />
 </picture>
</a>
