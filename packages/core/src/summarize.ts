import type { RepoIngest } from './ingest.js';

export interface SummarizeResult {
  purpose: string;
  runCommands: string[];
  setupSteps: string[];
  keyDocs: string[];
}

function extractPurpose(ingest: RepoIngest): string {
  if (ingest.packageJson?.description) return ingest.packageJson.description;
  if (ingest.readme) {
    const lines = ingest.readme.split('\n').map((l) => l.trim()).filter(Boolean);
    for (const line of lines) {
      if (line.startsWith('#')) continue;
      if (/^(run|install|setup|usage|getting started|quickstart)/i.test(line)) continue;
      return line.replace(/^[-*]\s*/, '');
    }
  }
  return 'No description found.';
}

function extractRunCommands(ingest: RepoIngest): string[] {
  const cmds: string[] = [];
  const scripts = ingest.packageJson?.scripts ?? {};
  for (const name of ['start', 'dev', 'serve', 'build', 'test']) {
    if (scripts[name]) cmds.push(`npm run ${name}`);
  }
  if (ingest.makefile) {
    const targets = [...ingest.makefile.matchAll(/^([a-zA-Z][\w-]*)\s*:/gm)].map((m) => m[1]);
    for (const t of targets) {
      if (!['all', 'default'].includes(t)) cmds.push(`make ${t}`);
    }
  }
  if (ingest.readme) {
    const fenced = [...ingest.readme.matchAll(/```(?:sh|bash|shell)?\n([\s\S]*?)```/g)];
    for (const block of fenced) {
      for (const line of block[1].split('\n')) {
        const l = line.trim();
        if (/^(npm|pnpm|yarn|make|node|npx|bun)\s/.test(l)) cmds.push(l);
      }
    }
  }
  return [...new Set(cmds)];
}

function extractSetupSteps(ingest: RepoIngest): string[] {
  const steps: string[] = [];
  if (ingest.packageJson) {
    steps.push('Install dependencies: npm install');
  }
  if (ingest.readme) {
    const fenced = [...ingest.readme.matchAll(/```(?:sh|bash|shell)?\n([\s\S]*?)```/g)];
    for (const block of fenced) {
      for (const line of block[1].split('\n')) {
        const l = line.trim();
        if (/^(npm|pnpm|yarn|make|node|npx|bun)\s/.test(l) && !steps.includes(l)) steps.push(l);
      }
    }
  }
  if (ingest.makefile && /^install\s*:/m.test(ingest.makefile)) steps.push('make install');
  return [...new Set(steps)];
}

export function summarize(ingest: RepoIngest): SummarizeResult {
  return {
    purpose: extractPurpose(ingest),
    runCommands: extractRunCommands(ingest),
    setupSteps: extractSetupSteps(ingest),
    keyDocs: ingest.docs.map((d) => d.path),
  };
}
