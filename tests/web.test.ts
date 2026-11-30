import { describe, it, expect, afterAll } from 'vitest';
import { createApp } from '../packages/web/src/server.js';
import type { Server } from 'node:http';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const fixture = join(dirname(fileURLToPath(import.meta.url)), 'fixtures', 'sample-repo');

describe('web server', () => {
  let server: Server;
  let base: string;
  afterAll(() => server?.close());

  it('serves the onboarding page and search endpoint', async () => {
    server = createApp(fixture);
    await new Promise<void>(r => server.listen(0, () => r()));
    const addr = server.address();
    const port = typeof addr === 'object' && addr ? addr.port : 0;
    base = `http://127.0.0.1:${port}`;

    const page = await fetch(`${base}/`);
    expect(page.status).toBe(200);
    const html = await page.text();
    expect(html).toContain('sample-repo');
    expect(html).toContain('Purpose');
    expect(html).toContain('freshness');

    const search = await fetch(`${base}/api/search?q=sample`);
    expect(search.status).toBe(200);
    const data = await search.json() as any;
    expect(data.query).toBe('sample');
    expect(Array.isArray(data.results)).toBe(true);
    expect(data.results.length).toBeGreaterThan(0);

    const ingest = await fetch(`${base}/api/ingest`);
    expect(ingest.status).toBe(200);
    const j = await ingest.json() as any;
    expect(j.packageJson.name).toBe('sample-repo');

    const nf = await fetch(`${base}/nope`);
    expect(nf.status).toBe(404);
  });
});
