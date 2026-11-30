import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { mkdtemp, cp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { ingest, getFreshness, renderFreshnessBadge, formatAge } from '@repobrief/core';

const exec = promisify(execFile);
const fixture = join(dirname(fileURLToPath(import.meta.url)), 'fixtures', 'sample-repo');
let repo: string;

beforeAll(async () => {
  repo = await mkdtemp(join(tmpdir(), 'repobrief-fresh-'));
  await cp(fixture, repo, { recursive: true });
  await exec('git', ['init', '-q'], { cwd: repo });
  await exec('git', ['config', 'user.email', 't@t'], { cwd: repo });
  await exec('git', ['config', 'user.name', 't'], { cwd: repo });
  await exec('git', ['add', '-A'], { cwd: repo });
  await exec('git', ['commit', '-qm', 'initial commit'], { cwd: repo });
});

afterAll(async () => { await rm(repo, { recursive: true, force: true }); });

describe('freshness', () => {
  it('reports HEAD sha and ingest time', async () => {
    const r = await ingest(repo);
    const f = getFreshness(r);
    expect(f.headSha).toBe(r.headSha);
    expect(f.shortSha).toBe(r.headSha!.slice(0, 7));
    expect(f.ingestedAt).toBe(r.ingestedAt);
    expect(f.ageMs).toBeGreaterThanOrEqual(0);
    expect(f.isStale).toBe(false);
  });

  it('renders a badge with sha and age', async () => {
    const r = await ingest(repo);
    const html = renderFreshnessBadge(getFreshness(r));
    expect(html).toContain('freshness');
    expect(html).toContain(r.headSha!.slice(0, 7));
  });

  it('marks stale ingests and formats ages', () => {
    expect(formatAge(30_000)).toBe('30s ago');
    expect(formatAge(5 * 60_000)).toBe('5m ago');
    expect(formatAge(3 * 3600_000)).toBe('3h ago');
    expect(formatAge(2 * 86400_000)).toBe('2d ago');
    const stale = getFreshness({ ...{ ingestedAt: new Date(Date.now() - 48 * 3600_000).toISOString(), headSha: 'abc123' } } as any);
    expect(stale.isStale).toBe(true);
  });
});
