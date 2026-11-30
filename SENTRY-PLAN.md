# RepoBrief

> A local-first onboarding page that reads a repo's README, commits, issues and docs and turns them into one searchable “what is this and how do I run it” view that stays tied to the repo instead of drifting like static docs.

Task: RepoBrief: local-first repo onboarding app that turns README, commits, issues and docs into one searchable page answering “what is this and how do I run it”; better than static docs by staying tied to the repo and later a VS Code plugin #productivity #vscode #web _(idea from Jarvis)_

## Why it is better than what exists
- Static onboarding READMEs (SATechnicalOnboarding, NBCLab) that go stale and are not searchable
- Repo-bootcamp-style one-shot doc generators that do not stay linked to the repo
- reposwarm-style architecture notes that focus on architecture rather than day-1 run/onboarding
- EngineeringEducation/Onboarding-style checklists that are not generated from the actual repo

## Features
- Local-first ingestion of README, docs/, package.json/Makefile/scripts, git log and issues/PRs via local git and optional gh CLI
- One generated onboarding page: purpose, run commands, setup, recent activity, open issues, key docs
- Full-text search across README, docs, commits and issues (SQLite FTS5)
- Freshness badge showing last ingest and repo HEAD commit
- Export to static HTML for offline sharing
- Core logic isolated in a framework-agnostic package so it can be wrapped as a VS Code plugin

## Stack
TypeScript/Node.js monorepo: packages/core (ingest + summarize + search, no UI), packages/web (local server + plain web UI), SQLite/FTS5 storage, Vitest tests; no paid services

## Becoming a plugin
VS Code extension later: thin wrapper that calls packages/core (ingest/search/summarize) and renders the same onboarding page in a webview; core stays UI-free

## Steps
- [x] 1. Set up pnpm/npm workspace with packages/core, packages/web and tests; run `npm test`
- [x] 2. Add packages/core with a `ingest(repoPath)` that reads README, docs, package.json/Makefile and git log; test with a fixture repo
- [x] 3. Add issue/PR summary via `git log` and optional `gh` CLI; test with fixture and missing-gh fallback
- [x] 4. Add SQLite/FTS5 store and `search(query)` over README/docs/commits/issues; test with fixture
- [x] 5. Add `summarize()` that produces purpose, run commands and setup steps from README/scripts; test output shape
- [ ] 6. Add freshness metadata (HEAD sha, last ingest time) and render it in the page; test freshness fields
- [ ] 7. Build packages/web local server serving the onboarding page and search endpoint; run `npm run dev`
- [ ] 8. Add static HTML export command; test exported file contains purpose and run commands
- [ ] 9. Add CLI entry `repobrief <path>` for ingest/search/export; test CLI smoke run
- [ ] 10. Add VS Code-ready core API (`createRepoBrief(path)`) with no DOM/Node-only UI deps; test import from a clean package
- [ ] 11. Write README with how to run locally, how to search/export, and how to turn it into a VS Code plugin
