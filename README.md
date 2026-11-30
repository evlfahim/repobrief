# RepoBrief

Local-first repo onboarding. RepoBrief reads a repository's README, docs, package.json/Makefile, git log and issues/PRs, and turns them into one searchable "what is this and how do I run it" page — tied to the repo, not drifting like static docs.

## How it works

- **packages/core** — framework-agnostic ingest + summarize + search (SQLite FTS5) + freshness + HTML export. No UI deps.
- **packages/web** — local server (`node:http`) serving the onboarding page and JSON search endpoint.
- **packages/cli** — `repobrief <path>` command-line entry.

## Requirements

- Node.js 20+ and npm
- Optional: [`gh` CLI](https://cli.github.com/) for issue/PR data (falls back to git log when absent)

## Install & run locally

```sh
npm install
npm test          # run the test suite
npm run dev       # start the local web server (defaults to the repo root)
```

To point the web server at a different repo:

```sh
REPOBRIEF_REPO=/path/to/repo npm run dev
# or
node packages/web/src/server.ts /path/to/repo
```

Then open http://localhost:4173 (or the port printed at startup). The page shows purpose, run commands, setup steps, recent commits, open issues, key docs and a freshness badge (HEAD sha + last ingest).

## Search

- Web UI: type in the search box on the page (queries `/api/search?q=...`).
- CLI: `npm run cli -- <path> search "<query>"`
- Core API: `const brief = createRepoBrief(path); await brief.search('query')`

Search covers README, docs, commits and issues via SQLite FTS5.

## Export to static HTML

```sh
npm run cli -- <path> export [out.html]   # default: repobrief.html
```

The exported file is a standalone HTML page with purpose, run commands, setup, commits, issues, docs and freshness — shareable offline.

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
