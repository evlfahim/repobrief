import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { mkdtemp, cp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { ingest, summarize } from '@repobrief/core';

const exec = promisify(execFile);
const fixture = join(dirname(fileURLToPath(import.meta.url)), 'fixtures', 'sample-repo');
let repo: string;

beforeAll(async () => {
  repo = await mkdtemp(join(tmpdir(), 'repobrief-sum-'));
  await cp(fixture, repo, { recursive: true });
  await exec('git', ['init', '-q'], { cwd: repo });
  await exec('git', ['config', 'user.email', 't@t'], { cwd: repo });
  await exec('git', ['config', 'user.name', 't'], { cwd: repo });
  await exec('git', ['add', '-A'], { cwd: repo });
  await exec('git', ['commit', '-qm', 'initial commit'], { cwd: repo });
});

afterAll(async () => { await rm(repo, { recursive: true, force: true }); });

describe('summarize', () => {
  it('produces purpose, run commands, setup steps and key docs', async () => {
    const r = await ingest(repo);
    const s = summarize(r);
    expect(s.purpose).toBe('A tiny sample repo');
    expect(s.runCommands).toContain('npm run start');
    expect(s.runCommands).toContain('make build');
    expect(s.setupSteps.length).toBeGreaterThan(0);
    expect(s.setupSteps.some(x => x.includes('npm install'))).toBe(true);
    expect(s.keyDocs).toContain('guide.md');
  });

  it('handles empty repo gracefully', async () => {
    const empty = await mkdtemp(join(tmpdir(), 'repobrief-empty-'));
    const r = await ingest(empty);
    const s = summarize(r);
    expect(s.purpose).toBe('No description found.');
    expect(s.runCommands).toEqual([]);
    expect(s.setupSteps).toEqual([]);
    expect(s.keyDocs).toEqual([]);
    await rm(empty, { recursive: true, force: true });
  });
});
