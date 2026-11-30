import { writeFile, mkdir } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import type { RepoIngest } from './ingest.js';
import { summarize } from './summarize.js';
import { getFreshness, renderFreshnessBadge } from './freshness.js';

export function esc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

export function renderPage(ingest: RepoIngest, repoPath = ingest.repoPath): string {
  const sum = summarize(ingest);
  const fresh = getFreshness(ingest);
  const badge = renderFreshnessBadge(fresh);
  const run = sum.runCommands.map(c => `<li><code>${esc(c)}</code></li>`).join('') || '<li><em>none detected</em></li>';
  const setup = sum.setupSteps.map(s => `<li>${esc(s)}</li>`).join('') || '<li><em>none detected</em></li>';
  const docs = sum.keyDocs.map(d => `<li><code>${esc(d)}</code></li>`).join('') || '<li><em>none</em></li>';
  const issues = ingest.issues.issues.slice(0, 10).map(i =>
    `<li><span class="state ${esc(i.state)}">${esc(i.state)}</span> <a href="${esc(i.url ?? '#')}">#${i.number}</a> ${esc(i.title)}</li>`).join('')
    || '<li><em>none</em></li>';
  const commits = ingest.commits.slice(0, 10).map(c =>
    `<li><code>${esc(c.sha.slice(0, 7))}</code> ${esc(c.message)} <span class="meta">${esc(c.author)} · ${esc(c.date)}</span></li>`).join('')
    || '<li><em>none</em></li>';
  const name = ingest.packageJson?.name ?? 'RepoBrief';
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>RepoBrief — ${esc(name)}</title>
<style>
:root{color-scheme:light dark}
*{box-sizing:border-box}
body{max-width:880px;margin:0 auto;padding:2rem 1.25rem;font:16px/1.55 system-ui,sans-serif}
h1{font-size:1.9rem;margin:0 0 .25rem} h2{font-size:1.15rem;margin:2rem 0 .5rem;border-bottom:1px solid #8884;padding-bottom:.25rem}
.sub{color:#888;margin:0 0 1rem}
.freshness{font-size:.8rem;padding:.15rem .5rem;border-radius:1rem;border:1px solid}
.freshness.fresh{color:#0a7a3d;border-color:#0a7a3d55}
.freshness.stale{color:#b45309;border-color:#b4530955}
code{background:#8882;padding:.1rem .35rem;border-radius:.3rem;font-size:.9em}
li{margin:.3rem 0} .meta{color:#888;font-size:.85em}
.state{font-size:.7rem;text-transform:uppercase;padding:.1rem .4rem;border-radius:.4rem;background:#8883}
.state.open{color:#0a7a3d} .state.closed{color:#888}
</style></head><body>
<h1>${esc(name)}</h1>
<p class="sub">${badge} · <code>${esc(repoPath)}</code></p>
<h2>Purpose</h2><p>${esc(sum.purpose)}</p>
<h2>Run</h2><ul>${run}</ul>
<h2>Setup</h2><ol>${setup}</ol>
<h2>Recent commits</h2><ul>${commits}</ul>
<h2>Issues &amp; PRs <span class="meta">(${esc(ingest.issues.source)})</span></h2><ul>${issues}</ul>
<h2>Key docs</h2><ul>${docs}</ul>
</body></html>`;
}

export async function exportHtml(ingest: RepoIngest, outPath: string): Promise<string> {
  const html = renderPage(ingest);
  const dest = resolve(ingest.repoPath, outPath);
  await mkdir(dirname(dest), { recursive: true });
  await writeFile(dest, html, 'utf8');
  return dest;
}
