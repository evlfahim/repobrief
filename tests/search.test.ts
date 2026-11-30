import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { mkdtemp, cp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { ingest, RepoBriefStore, searchIngest } from '@repobrief/core';

const exec = promisify(execFile);
const fixture = join(dirname(fileURLToPath(import.meta.url)), 'fixtures', 'sample-repo');
let repo: string;

beforeAll(async () => {
  repo = await mkdtemp(join(tmpdir(), 'repobrief-search-'));
  await cp(fixture, repo, { recursive: true });
  await exec('git', ['init', '-q'], { cwd: repo });
  await exec('git', ['config', 'user.email', 't@t'], { cwd: repo });
  await exec('git', ['config', 'user.name', 't'], { cwd: repo });
  await exec('git', ['add', '-A'], { cwd: repo });
  await exec('git', ['commit', '-qm', 'initial commit'], { cwd: repo });
  await exec('git', ['commit', '-q', '--allow-empty', '-m', 'fix #42 guide'], { cwd: repo });
});

afterAll(async () => { await rm(repo, { recursive: true, force: true }); });

describe('search', () => {
  it('finds README content', async () => {
    const r = await ingest(repo);
    const results = searchIngest(r, 'Sample');
    expect(results.length).toBeGreaterThan(0);
    expect(results.some(x => x.kind === 'readme')).toBe(true);
  });

  it('finds docs and commits', async () => {
    const r = await ingest(repo);
    const docs = searchIngest(r, 'guide');
    expect(docs.some(x => x.kind === 'doc')).toBe(true);
    const commits = searchIngest(r, 'initial');
    expect(commits.some(x => x.kind === 'commit')).toBe(true);
  });

  it('finds issues via store and supports clear/add', async () => {
    const r = await ingest(repo);
    const store = new RepoBriefStore(':memory:');
    store.addIngest(r);
    const results = store.search('42');
    expect(results.length).toBeGreaterThan(0);
    store.clear();
    expect(store.search('42').length).toBe(0);
    store.close();
  });

  it('returns empty array for no match', async () => {
    const r = await ingest(repo);
    expect(searchIngest(r, 'zzzqqqnonexistent')).toEqual([]);
  });
});
