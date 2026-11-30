import { ingest, type RepoIngest } from './ingest.js';
import { summarize, type SummarizeResult } from './summarize.js';
import { searchIngest, type SearchResult } from './store.js';
import { getFreshness, type Freshness } from './freshness.js';
import { renderPage, exportHtml } from './export.js';

export interface RepoBrief {
  readonly path: string;
  ingest(): Promise<RepoIngest>;
  summarize(): Promise<SummarizeResult>;
  search(query: string, limit?: number): Promise<SearchResult[]>;
  freshness(): Promise<Freshness>;
  renderHtml(): Promise<string>;
  exportHtml(outPath: string): Promise<string>;
}

/**
 * VS Code-ready facade: framework-agnostic, no DOM or UI deps.
 * Safe to call from an extension host, CLI or web server.
 */
export function createRepoBrief(repoPath: string): RepoBrief {
  let cached: RepoIngest | null = null;
  async function load(): Promise<RepoIngest> {
    if (!cached) cached = await ingest(repoPath);
    return cached;
  }
  return {
    path: repoPath,
    ingest: load,
    async summarize() {
      return summarize(await load());
    },
    async search(query, limit) {
      return searchIngest(await load(), query, limit);
    },
    async freshness() {
      return getFreshness(await load());
    },
    async renderHtml() {
      return renderPage(await load());
    },
    async exportHtml(outPath) {
      return exportHtml(await load(), outPath);
    },
  };
}
