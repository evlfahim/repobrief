import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { mkdtemp, cp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { ingest } from '@repobrief/core';

const exec = promisify(execFile);
const fixture = join(dirname(fileURLToPath(import.meta.url)), 'fixtures', 'sample-repo');
let repo: string;

beforeAll(async () => {
  repo = await mkdtemp(join(tmpdir(), 'repobrief-fixture-'));
  await cp(fixture, repo, { recursive: true });
  await exec('git', ['init', '-q'], { cwd: repo });
  await exec('git', ['config', 'user.email', 't@t'], { cwd: repo });
  await exec('git', ['config', 'user.name', 't'], { cwd: repo });
  await exec('git', ['add', '-A'], { cwd: repo });
  await exec('git', ['commit', '-qm', 'initial commit'], { cwd: repo });
  await exec('git', ['commit', '-q', '--allow-empty', '-m', 'update guide'], { cwd: repo });
});

afterAll(async () => {
  await rm(repo, { recursive: true, force: true });
});

describe('ingest', () => {
  it('reads README, docs, package.json, Makefile and git log', async () => {
    const r = await ingest(repo);
    expect(r.readme).toContain('Sample Repo');
    expect(r.docs.length).toBeGreaterThan(0);
    expect(r.docs[0].title).toBe('Guide');
    expect(r.packageJson?.name).toBe('sample-repo');
    expect(r.packageJson?.scripts?.start).toBe('node index.js');
    expect(r.makefile).toContain('build:');
    expect(r.commits.length).toBe(2);
    expect(r.commits[0].message).toBe('update guide');
    expect(r.headSha).toMatch(/^[0-9a-f]{40}$/);
    expect(r.ingestedAt).toBeTruthy();
  });

  it('throws for a missing path', async () => {
    await expect(ingest('/nonexistent/path')).rejects.toThrow();
  });
});
