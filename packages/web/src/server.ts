import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ingest, summarize, getFreshness, renderFreshnessBadge, searchIngest, type RepoIngest } from '@repobrief/core';

const PORT = Number(process.env.PORT ?? 4173);
const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '..', '..', '..');
const REPO = resolve(ROOT, process.env.REPOBRIEF_REPO ?? process.argv[2] ?? '.');

function esc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function pageHtml(ingest: RepoIngest, repoPath = REPO): string {
  const sum = summarize(ingest);
  const fresh = getFreshness(ingest);
  const badge = renderFreshnessBadge(fresh);
  const run = sum.runCommands.map(c => `<li><code>${esc(c)}</code></li>`).join('') || '<li><em>none detected</em></li>';
  const setup = sum.setupSteps.map(s => `<li>${esc(s)}</li>`).join('') || '<li><em>none detected</em></li>';
  const docs = sum.keyDocs.map(d => `<li><code>${esc(d)}</code></li>`).join('') || '<li><em>none</em></li>';
  const issues = ingest.issues.issues.slice(0, 10).map(i =>
    `<li><span class="state ${i.state}">${esc(i.state)}</span> <a href="${esc(i.url ?? '#')}">#${i.number}</a> ${esc(i.title)}</li>`).join('')
    || '<li><em>none</em></li>';
  const commits = ingest.commits.slice(0, 10).map(c =>
    `<li><code>${esc(c.sha.slice(0, 7))}</code> ${esc(c.message)} <span class="meta">${esc(c.author)} · ${esc(c.date)}</span></li>`).join('')
    || '<li><em>none</em></li>';
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>RepoBrief — ${esc(ingest.packageJson?.name ?? REPO)}</title>
<style>
:root{color-scheme:light dark}
*{box-sizing:border-box}
body{max-width:880px;margin:0 auto;padding:2rem 1.25rem;font:16px/1.55 system-ui,sans-serif}
h1{font-size:1.9rem;margin:0 0 .25rem} h2{font-size:1.15rem;margin:2rem 0 .5rem;border-bottom:1px solid #8884;padding-bottom:.25rem}
.sub{color:#888;margin:0 0 1rem}
.freshness{font-size:.8rem;padding:.15rem .5rem;border-radius:1rem;border:1px solid}
.freshness.fresh{color:#0a7a3d;border-color:#0a7a3d55}
.freshness.stale{color:#b45309;border-color:#b4530955}
form.search{display:flex;gap:.5rem;margin:1rem 0}
input[type=search]{flex:1;padding:.5rem .75rem;font-size:1rem;border-radius:.5rem;border:1px solid #8886}
button{padding:.5rem 1rem;border-radius:.5rem;border:0;background:#2563eb;color:#fff;cursor:pointer}
code{background:#8882;padding:.1rem .35rem;border-radius:.3rem;font-size:.9em}
li{margin:.3rem 0} .meta{color:#888;font-size:.85em}
.state{font-size:.7rem;text-transform:uppercase;padding:.1rem .4rem;border-radius:.4rem;background:#8883}
.state.open{color:#0a7a3d} .state.closed{color:#888}
.results{margin-top:1rem} .result{padding:.5rem 0;border-bottom:1px solid #8882}
</style></head><body>
<h1>${esc(ingest.packageJson?.name ?? 'RepoBrief')}</h1>
<p class="sub">${badge} · <code>${esc(repoPath)}</code></p>
<h2>Purpose</h2><p>${esc(sum.purpose)}</p>
<h2>Run</h2><ul>${run}</ul>
<h2>Setup</h2><ol>${setup}</ol>
<h2>Search</h2>
<form class="search" id="searchForm"><input type="search" id="q" placeholder="Search README, docs, commits, issues…" autofocus><button type="submit">Search</button></form>
<div class="results" id="results"></div>
<h2>Recent commits</h2><ul>${commits}</ul>
<h2>Issues &amp; PRs <span class="meta">(${esc(ingest.issues.source)})</span></h2><ul>${issues}</ul>
<h2>Key docs</h2><ul>${docs}</ul>
<script>
const form=document.getElementById('searchForm'),q=document.getElementById('q'),out=document.getElementById('results');
form.addEventListener('submit',async e=>{e.preventDefault();const r=await fetch('/api/search?q='+encodeURIComponent(q.value));const d=await r.json();
out.innerHTML=(d.results||[]).map(x=>'<div class="result"><strong>'+escapeHtml(x.title)+'</strong> <span class="meta">'+escapeHtml(x.kind)+(x.path?' · '+escapeHtml(x.path):'')+'</span><div>'+escapeHtml(x.snippet)+'</div></div>').join('')||'<p>No matches.</p>';});
function escapeHtml(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');}
</script></body></html>`;
}

function send(res: ServerResponse, status: number, body: string, type = 'text/html; charset=utf-8') {
  res.writeHead(status, { 'content-type': type, 'cache-control': 'no-store' });
  res.end(body);
}

async function handle(req: IncomingMessage, res: ServerResponse, repoPath = REPO) {
  const url = new URL(req.url ?? '/', `http://${req.headers.host ?? 'localhost'}`);
  if (url.pathname === '/' || url.pathname === '/index.html') {
    const data = await ingest(repoPath);
    send(res, 200, pageHtml(data, repoPath));
    return;
  }
  if (url.pathname === '/api/search') {
    const q = url.searchParams.get('q') ?? '';
    const data = await ingest(repoPath);
    const results = q.trim() ? searchIngest(data, q, 20) : [];
    send(res, 200, JSON.stringify({ query: q, results }), 'application/json; charset=utf-8');
    return;
  }
  if (url.pathname === '/api/ingest') {
    const data = await ingest(repoPath);
    send(res, 200, JSON.stringify(data, null, 2), 'application/json; charset=utf-8');
    return;
  }
  send(res, 404, 'Not found', 'text/plain; charset=utf-8');
}

export function createApp(repoPath = REPO) {
  return createServer((req, res) => {
    handle(req, res, repoPath).catch(err => {
      send(res, 500, `Error: ${err?.message ?? err}`, 'text/plain; charset=utf-8');
    });
  });
}

const isMain = process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, '/').split('/').slice(-2).join('/'));
if (process.env.REPOBRIEF_NO_LISTEN !== '1' && (process.argv[1]?.endsWith('server.ts') || process.argv[1]?.endsWith('server.js'))) {
  const server = createApp();
  server.listen(PORT, () => {
    console.log(`RepoBrief serving ${REPO} at http://localhost:${PORT}/`);
  });
}
