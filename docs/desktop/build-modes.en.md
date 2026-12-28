# Build Modes and Environment Variables

*[中文](./build-modes.md)*

Vetta Desktop ships in one form: **it never talks to a Vetta server** (serv-less). Account login, subscriptions and credits, the cloud ability marketplace, and the remote model catalog are gone; see [ADR-0156](../adr/0156-desktop-drops-vetta-serv.md).

Everything the client needs runs locally: local sessions, the coding agent, the plugin system, themes, bring-your-own-key models, the IM gateway, the knowledge base, and an ability marketplace served from GitHub repositories.

Ability sources come only from GitHub repositories and the local install state. A distribution registers an optional built-in
source only when `VETTA_OPEN_MARKETPLACE_REPOSITORY` is explicitly configured; unset, empty, or whitespace-only means
no registration, and there is no hard-coded repository fallback.
Under Abilities → Marketplace sources, users can add multiple GitHub repositories and independently enable,
auto-update, or refresh each source. A failing source does not block others. Same-name abilities retain their
source identities; physical installation conflicts still require explicit resolution instead of silent overwrites.

`VETTA_OPEN_MARKETPLACE_REPOSITORY` optionally declares the distribution's built-in source.
Removing it does not delete persisted sources or uninstall abilities; existing sources can be disabled in the UI.
Adding sources through the UI does not require rebuilding. Normally omit `VETTA_OPEN_MARKETPLACE_ARCHIVE_URL`
so it follows the repository and ref. Restart development processes after editing environment files;
subsequent repository content changes only require Refresh. See [GitHub marketplace format](../open-marketplace.md)
for source and upgrade semantics.

---

## Building a package

This fork ships Windows installers only: `dist:win` (x64) and `dist:win:arm64`. Updates come from this repository's GitHub Releases (`qubexa-ide/aperta-desktop`) or a self-hosted feed. GitHub ability sources come only from environment configuration, not script defaults. The macOS and Linux runtime code is still in the tree — `bun run dev` works there — but those platforms left the packaging and release matrix; see [ADR-0196](../adr/0196-windows-only-release-packaging.md).

```bash
cd apps/desktop
bun run dist:opensource
```

To create an unpacked directory for verification:

```bash
bun run dist:opensource -- --target dir
```

Forks can override GitHub and marketplace coordinates in `apps/desktop/.env.opensource`:

```bash
VETTA_UPDATE_GITHUB_OWNER=your-org
VETTA_UPDATE_GITHUB_REPO=your-fork
VETTA_OPEN_MARKETPLACE_REPOSITORY=your-org/your-marketplace
```

Build environments reject `VETTA_SERVER_URL` and `VETTA_SITE_URL`: login, the official marketplace, and the remote model catalog are absent from the bundle, and setting them fails the pre-flight check.

## Environment files

No `.env.*` file is tracked in git. `apps/desktop/.env.example` is the variable index — copy it to `.env.development` and edit.

When packaging, `VETTA_BUILD_ENV=<mode>` selects which `.env.<mode>` to load:

```bash
VETTA_BUILD_ENV=production bun run pack     # reads .env.production
bun run pack:test                           # same as VETTA_BUILD_ENV=test
```

Precedence: **inline on the command line > process environment > `.env.<mode>` > `.env` > code defaults**.

### Reference: a typical `.env.production`

This is what our team uses for official releases. Your production endpoint, update source and tenant are almost certainly different:

```bash
VETTA_UPDATE_PROVIDER=generic
VETTA_UPDATE_URL=https://releases.openvetta.com/desktop/stable
VETTA_R2_BUCKET=vetta-releases
VETTA_R2_PREFIX=desktop/stable
VETTA_TENANT=common
VETTA_SPEECH_INPUT_ENABLED=false
```

### Reference: a typical `.env.test`

```bash
# The default provider is stable; override VETTA_UPDATE_URL for a dedicated test feed.
VETTA_UPDATE_PROVIDER=generic
VETTA_UPDATE_URL=https://releases.openvetta.com/desktop/test
```

---

## Variable reference

### Marketplace sources

| Variable | Description |
| --- | --- |
| `VETTA_OPEN_MARKETPLACE_REPOSITORY` | Optional built-in GitHub source; empty means no registration, with no default repository address |
| `VETTA_OPEN_MARKETPLACE_REF` | Branch or tag, defaults to `main` |
| `VETTA_OPEN_MARKETPLACE_ARCHIVE_URL` | Explicit archive URL; derived from repository and ref when omitted |

### Build-time trimming

| Variable | Description |
| --- | --- |
| `VETTA_SPEECH_INPUT_ENABLED` | `false` excludes the speech models, the Sherpa native runtime and the speech entry point. Enabled by default |
| `VETTA_TENANT` | System-plugin tenant, decides which presets get packaged. See `packages/plugins/tenants.json` |
| `VETTA_BUILD_ENV` | Selects which `.env.<mode>` to load |

### Development toggles

| Variable | Description |
| --- | --- |
| `VETTA_SHOW_UI_THEME` | `true` reveals the "UI theme" section in appearance settings |

### Auto-update

| Variable | Description |
| --- | --- |
| `VETTA_UPDATE_PROVIDER` | `github` for official releases, `generic` for your own feed |
| `VETTA_UPDATE_URL` | For `generic`: R2, self-hosted object storage, or any static HTTP/CDN root |
| `VETTA_UPDATE_GITHUB_OWNER` · `VETTA_UPDATE_GITHUB_REPO` | For `github` |
| `VETTA_R2_BUCKET` · `VETTA_R2_PREFIX` | R2 upload target, used only by `publish:updates:r2` |

The update source is build configuration and is independent of the operating system; switching providers requires no client code changes. Installation and update mechanics: [Windows](./windows-auto-update.md).

### Observability

| Variable | Description |
| --- | --- |
| `VETTA_MAIN_SOURCEMAP` | Emit a main-process source map for local stack debugging without uploading |
| `VETTA_TRACING` | Set to `langfuse` to trace agent / LLM / tool calls end to end |
| `VETTA_TRACING_TRACE_NAME` · `LANGFUSE_PUBLIC_KEY` · `LANGFUSE_BASE_URL` | Langfuse configuration |
| `LANGFUSE_TRACING_ENVIRONMENT` · `LANGFUSE_RELEASE` · `OTEL_SERVICE_NAME` | Optional metadata |

---

## Secrets

**Never put these in any `.env` file.** Inject them through the shell environment or CI secrets:

- **Cloudflare R2 upload credentials**: `VETTA_R2_ACCOUNT_ID`, `VETTA_R2_ACCESS_KEY_ID`, `VETTA_R2_SECRET_ACCESS_KEY`
- **Langfuse**: `LANGFUSE_SECRET_KEY`

Windows code signing is not a prerequisite for packaging: without electron-builder signing credentials the build still succeeds, Windows may warn about an unknown publisher. The macOS signing and notarization variables were removed together with the macOS build; nothing reads them anymore.

---

## CI

`.github/workflows/desktop-release.yml` resolves build configuration in the `prepare` job, which uses the `desktop-production` Environment. Precedence:

1. **Actions → desktop-release → Run workflow form** (`workflow_dispatch` only; `default` / empty means no override)
2. **Environment / repository Variables** (when the job sets `environment: desktop-production`, Environment values overlay same-named repository variables)
3. Built-in defaults: `VETTA_RELEASE_TARGET=github` publishes to GitHub Releases

The `VETTA_OPEN_MARKETPLACE_REPOSITORY` Variable declares the built-in GitHub source, optionally overridden by the
`marketplace_repository` input on manual runs. If neither is configured, no GitHub source is bundled.
To include the official source in a distribution, set the Variable to
`https://github.com/openvetta/vetta-official-marketplace`; no code changes are needed.

**A fork with no Variables set produces a shippable build.** Official releases put these on Settings → Environments → `desktop-production` → Environment variables (credentials stay in Environment secrets):

```
VETTA_RELEASE_TARGET = github
VETTA_UPDATE_PROVIDER = github
```

Optional: `VETTA_UPDATE_URL_TEST` / `VETTA_R2_PREFIX_TEST` (and `_STABLE`). Choosing channel `test` on a manual run prefers those; otherwise a trailing `stable` / `test` / `beta` / `prod` / `production` segment is rewritten.

The form can override the tenant, speech input, publish target, and channel. **Do not type R2 keys, certificates, or DSNs into the form** — those stay in Secrets.

The release matrix waits for a dedicated quality job first: the root `bun run check:full`, `bun run test:quality`, `bun run verify:desktop:contracts`, Desktop packaging contract tests, and the im-gateway Go tests must pass before a Windows build starts. `apps/desktop/scripts/verify-update-artifacts.mjs` checks updater metadata, hashes and blockmaps; the local `bun run publish:updates:r2` runs it before uploading, while the CI staging step calls `publish-update-artifacts-r2.mjs` directly. Whether the package actually runs is checked by the `desktop-packaged.yml` pull-request gate, which builds an unpacked package and drives real Electron through smoke and updater E2E.

`workflow_dispatch` only builds and keeps an Actions artifact, and prints the resolved config on the job summary; it does not publish. Only a release tag matching the `package.json` version publishes to R2 / GitHub Releases. The form is visible only after this workflow exists on the repository default branch.
