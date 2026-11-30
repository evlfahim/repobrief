#!/usr/bin/env node
import { resolve } from 'node:path';
import { ingest, summarize, getFreshness, searchIngest, exportHtml } from '@repobrief/core';

const USAGE = `repobrief — local-first repo onboarding

Usage:
  repobrief <path>                 Show onboarding summary
  repobrief <path> search <query>  Search README/docs/commits/issues
  repobrief <path> export [out]    Export static HTML (default: repobrief.html)
  repobrief <path> ingest          Print raw ingest JSON

Options:
  -h, --help     Show this help
  -v, --version  Show version
`;

function fail(msg: string): never {
  console.error(`repobrief: ${msg}`);
  process.exit(2);
}

async function main() {
  const args = process.argv.slice(2);
  if (args.includes('-h') || args.includes('--help')) { console.log(USAGE); return; }
  if (args.includes('-v') || args.includes('--version')) { console.log('0.1.0'); return; }

  const pathArg = args.find(a => !a.startsWith('-'));
  if (!pathArg) fail('missing repo path\n\n' + USAGE);
  const repoPath = resolve(pathArg);
  const rest = args.filter(a => a !== pathArg && !a.startsWith('-'));
  const cmd = rest[0] ?? 'summary';

  const data = await ingest(repoPath).catch(err => fail(err.message));

  if (cmd === 'summary' || cmd === 'show') {
    const sum = summarize(data);
    const fresh = getFreshness(data);
    console.log(`# ${data.packageJson?.name ?? repoPath}`);
    console.log(`HEAD: ${fresh.shortSha ?? 'none'} · ingested ${fresh.ageLabel} (${fresh.ingestedAt})`);
    console.log(`\nPurpose: ${sum.purpose}\n`);
    console.log('Run:');
    for (const c of sum.runCommands) console.log(`  ${c}`);
    console.log('\nSetup:');
    for (const s of sum.setupSteps) console.log(`  ${s}`);
    console.log(`\nDocs: ${sum.keyDocs.join(', ') || '(none)'}`);
    console.log(`Commits: ${data.commits.length} · Issues: ${data.issues.issues.length} (${data.issues.source})`);
    return;
  }

  if (cmd === 'ingest') {
    console.log(JSON.stringify(data, null, 2));
    return;
  }

  if (cmd === 'search') {
    const q = rest.slice(1).join(' ').trim();
    if (!q) fail('search requires a query');
    const results = searchIngest(data, q, 20);
    if (results.length === 0) { console.log('No matches.'); return; }
    for (const r of results) {
      console.log(`[${r.kind}] ${r.title}${r.path ? ` (${r.path})` : ''}`);
      console.log(`  ${r.snippet}`);
    }
    return;
  }

  if (cmd === 'export') {
    const out = rest[1] ?? 'repobrief.html';
    const dest = await exportHtml(data, out);
    console.log(`Exported: ${dest}`);
    return;
  }

  fail(`unknown command: ${cmd}\n\n${USAGE}`);
}

main().catch(err => fail(err?.message ?? String(err)));
