import type { RepoIngest } from './ingest.js';

export interface Freshness {
  headSha: string | null;
  shortSha: string | null;
  ingestedAt: string;
  ageMs: number;
  ageLabel: string;
  isStale: boolean;
}

export function getFreshness(ingest: RepoIngest, now: Date = new Date()): Freshness {
  const ingested = new Date(ingest.ingestedAt);
  const ageMs = Math.max(0, now.getTime() - ingested.getTime());
  const shortSha = ingest.headSha ? ingest.headSha.slice(0, 7) : null;
  return {
    headSha: ingest.headSha,
    shortSha,
    ingestedAt: ingest.ingestedAt,
    ageMs,
    ageLabel: formatAge(ageMs),
    isStale: ageMs > 24 * 60 * 60 * 1000,
  };
}

export function formatAge(ms: number): string {
  const s = Math.floor(ms / 1000);
  if (s < 60) return `${s}s ago`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  return `${d}d ago`;
}

export function renderFreshnessBadge(f: Freshness): string {
  const sha = f.shortSha ?? 'no HEAD';
  const cls = f.isStale ? 'stale' : 'fresh';
  return `<span class="freshness ${cls}" title="HEAD ${f.headSha ?? 'unknown'} · ingested ${f.ingestedAt}">● ${sha} · ${f.ageLabel}</span>`;
}
