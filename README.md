# RepoBrief

**Local-first repo onboarding: one searchable page that answers "what is this and how do I run it?" — generated from the repo itself, not from stale static docs.**

![RepoBrief desktop](docs/screenshots/desktop.png)

![RepoBrief mobile](docs/screenshots/mobile.png)

## Why RepoBrief

| Alternative | Limitation | RepoBrief |
| --- | --- | --- |
| Static onboarding READMEs (SATechnicalOnboarding, NBCLab) | Go stale; not searchable | Generated from the live repo; full-text search over README, docs, commits and issues |
| One-shot doc generators (repo-bootcamp style) | Docs drift after generation | Freshness badge ties the page to HEAD + last ingest |
| Architecture notes (reposwarm style) | Focus on architecture, not day-1 run/onboarding | Purpose, run commands and setup steps up front |
| Onboarding checklists (EngineeringEducation style) | Not generated from the actual repo | Built from real README, scripts, git log and issues |

## Features

- Local-first ingestion of README, docs/, package.json/Makefile/scripts, git log and issues/PRs (via local git and optional `gh` CLI)
- One generated onboarding page: purpose, run commands, setup, recent activity, open issues, key docs
- Full-text search across README, docs, commits and issues (SQLite FTS5)
- Freshness badge showing last ingest and repo HEAD commit
- Export to static HTML for offline sharing
- Framework-agnostic core (`packages/core`) — no UI deps — ready to wrap as a VS Code plugin

## Requirements

- Node.js 20+ and npm
- Optional: [`gh` CLI](https://cli.github.com/) for issue/PR data (falls back to git log when absent)

## Install & run

```sh
npm install
npm run dev        # start the local web server (defaults to the repo root)
```

Then open http://localhost:4173. To point at a different repo:

```sh
REPOBRIEF_REPO=/path/to/repo npm run dev
```

## Tests

```sh
npm test           # Vitest suite (24 tests)
```

## Search

- Web UI: type in the search box on the page (queries `/api/search?q=...`)
- CLI: `npm run cli -- <path> search "<query>"`
- Core API: `const brief = createRepoBrief(path); await brief.search('query')`

## Export to static HTML

```sh
npm run cli -- <path> export [out.html]   # default: repobrief.html
```

The exported file is a standalone HTML page — purpose, run commands, setup, commits, issues, docs and freshness — shareable offline.

## CLI

```sh
repobrief <path>              # onboarding summary
repobrief <path> ingest       # raw ingest JSON
repobrief <path> search <q>   # full-text search
repobrief <path> export [out] # static HTML export
```

## VS Code plugin

`packages/core` is UI-free and framework-agnostic. To turn RepoBrief into a VS Code extension:

1. Create a new extension package (e.g. `packages/vscode-extension`) with `@repobrief/core` as a dependency.
2. In `activate()`, call `createRepoBrief(workspaceFolder)` and render `await brief.renderHtml()` in a `WebviewPanel`.
3. Wire the webview's search box to `await brief.search(query)` and refresh the panel on `ingest()`.

No DOM or Node-only UI dependencies are required in core, so the same code runs in the extension host, the CLI and the web server.

## Project layout

```
packages/core   # ingest, summarize, search, freshness, export, api
packages/web    # local server + onboarding page
packages/cli    # repobrief CLI
tests/          # Vitest suite + fixture repo
```
