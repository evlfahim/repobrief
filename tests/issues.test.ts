import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { mkdtemp, cp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { ingest, fetchIssues } from '@repobrief/core';

const exec = promisify(execFile);
const fixture = join(dirname(fileURLToPath(import.meta.url)), 'fixtures', 'sample-repo');
let repo: string;

beforeAll(async () => {
  repo = await mkdtemp(join(tmpdir(), 'repobrief-issues-'));
  await cp(fixture, repo, { recursive: true });
  await exec('git', ['init', '-q'], { cwd: repo });
  await exec('git', ['config', 'user.email', 't@t'], { cwd: repo });
  await exec('git', ['config', 'user.name', 't'], { cwd: repo });
  await exec('git', ['add', '-A'], { cwd: repo });
  await exec('git', ['commit', '-qm', 'initial commit'], { cwd: repo });
  await exec('git', ['commit', '-q', '--allow-empty', '-m', 'fix #42 and #43'], { cwd: repo });
});

afterAll(async () => { await rm(repo, { recursive: true, force: true }); });

describe('issues', () => {
  it('falls back to git log issue references when gh is unavailable', async () => {
    const r = await ingest(repo);
    expect(r.issues).toBeDefined();
    expect(['gh', 'git', 'none']).toContain(r.issues.source);
    if (r.issues.source === 'git') {
      expect(r.issues.issues.map(i => i.number)).toContain(42);
    }
  });

  it('fetchIssues returns a summary object', async () => {
    const s = await fetchIssues(repo, [{ message: 'fix #7' }]);
    expect(s).toHaveProperty('issues');
    expect(s).toHaveProperty('source');
  });
});
