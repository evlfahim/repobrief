import { describe, it, expect } from 'vitest';
import { mkdtemp, mkdir, writeFile, symlink, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { createRepoBrief } from '@repobrief/core';

const execFileAsync = promisify(execFile);
const fixture = resolve(__dirname, 'fixtures/sample-repo');

describe('createRepoBrief', () => {
  it('exposes a framework-agnostic API', async () => {
    const brief = createRepoBrief(fixture);
    expect(brief.path).toBe(fixture);
    const sum = await brief.summarize();
    expect(sum.purpose).toBeTruthy();
    const results = await brief.search('test');
    expect(Array.isArray(results)).toBe(true);
    const fresh = await brief.freshness();
    expect(fresh).toHaveProperty('ingestedAt');
    const html = await brief.renderHtml();
    expect(html).toContain('<!doctype html>');
  });

  it('imports cleanly from a separate consumer package', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'repobrief-consumer-'));
    try {
      await mkdir(join(dir, 'node_modules', '@repobrief'), { recursive: true });
      await symlink(resolve(__dirname, '../packages/core'), join(dir, 'node_modules', '@repobrief', 'core'), 'dir');
      await writeFile(join(dir, 'package.json'), JSON.stringify({ name: 'consumer', type: 'module', dependencies: { '@repobrief/core': 'file:../packages/core' } }));
      await writeFile(join(dir, 'index.mjs'), `
import { createRepoBrief } from '@repobrief/core';
const brief = createRepoBrief(${JSON.stringify(fixture)});
const sum = await brief.summarize();
const fresh = await brief.freshness();
console.log(JSON.stringify({ purpose: sum.purpose, hasFreshness: !!fresh.ingestedAt }));
`);
      const tsxBin = resolve(__dirname, '../node_modules/.bin/tsx');
      const { stdout } = await execFileAsync(tsxBin, [join(dir, 'index.mjs')], { cwd: dir });
      const out = JSON.parse(stdout.trim().split('\n').pop()!);
      expect(out.purpose).toBeTruthy();
      expect(out.hasFreshness).toBe(true);
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  }, 60000);
});
