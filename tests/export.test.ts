import { describe, it, expect, afterAll } from 'vitest';
import { ingest, exportHtml, renderPage } from '../packages/core/src/index.js';
import { readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const fixture = join(dirname(fileURLToPath(import.meta.url)), 'fixtures', 'sample-repo');
const tmp = join(tmpdir(), `repobrief-export-${process.pid}`);

afterAll(async () => { await rm(tmp, { recursive: true, force: true }); });

describe('static HTML export', () => {
  it('exports a file containing purpose and run commands', async () => {
    const data = await ingest(fixture);
    const out = await exportHtml(data, join(tmp, 'out.html'));
    const html = await readFile(out, 'utf8');
    expect(html).toContain('Purpose');
    expect(html).toContain('A tiny sample repo');
    expect(html).toContain('npm run start');
    expect(html).toContain('npm run test');
    expect(html).toContain('Run');
  });

  it('renderPage returns a full HTML document', async () => {
    const data = await ingest(fixture);
    const html = renderPage(data);
    expect(html).toMatch(/^<!doctype html>/i);
    expect(html).toContain('</html>');
  });
});
