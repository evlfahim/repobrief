# Changelog

## 0.1.0

Initial release.

- Local-first ingestion of README, docs/, package.json/Makefile/scripts, git log and issues/PRs (via local git and optional `gh` CLI)
- Generated onboarding page: purpose, run commands, setup steps, recent commits, open issues, key docs
- Full-text search across README, docs, commits and issues (SQLite FTS5)
- Freshness badge (HEAD sha + last ingest time)
- Static HTML export for offline sharing
- `repobrief <path>` CLI (summary / ingest / search / export)
- Framework-agnostic `createRepoBrief(path)` core API for VS Code plugin wrapping
- Local web server with search endpoint
