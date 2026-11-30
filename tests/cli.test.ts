import { describe, it, expect } from 'vitest';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const execFileAsync = promisify(execFile);
const CLI = resolve(__dirname, '..', 'packages', 'cli', 'bin', 'repobrief.mjs');
const FIXTURE = resolve(__dirname, 'fixtures', 'sample-repo');

async function runCli(args: string[]) {
  return execFileAsync(process.execPath, [CLI, ...args], { maxBuffer: 10 * 1024 * 1024 });
}

describe('repobrief CLI', () => {
  it('prints summary for a repo', async () => {
    const { stdout } = await runCli([FIXTURE]);
    expect(stdout).toContain('# sample-repo');
    expect(stdout).toContain('Purpose:');
    expect(stdout).toContain('Run:');
  });

  it('searches and prints matches', async () => {
    const { stdout } = await runCli([FIXTURE, 'search', 'guide']);
    expect(stdout.toLowerCase()).toMatch(/\[(doc|readme|commit|issue)\]/);
  });

  it('exports HTML to a file', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'repobrief-cli-'));
    try {
      const out = join(dir, 'out.html');
      const { stdout } = await runCli([FIXTURE, 'export', out]);
      expect(stdout).toContain('Exported:');
      const html = await readFile(out, 'utf8');
      expect(html).toContain('<!doctype html>');
      expect(html).toContain('Purpose');
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });

  it('prints ingest JSON', async () => {
    const { stdout } = await runCli([FIXTURE, 'ingest']);
    const parsed = JSON.parse(stdout.replace(/^ExperimentalWarning.*\n(Use .*\n)?/, ''));
    expect(parsed.repoPath).toBe(FIXTURE);
    expect(parsed).toHaveProperty('commits');
  });

  it('fails with usage when path missing', async () => {
    await expect(runCli([])).rejects.toThrow();
  });
});
