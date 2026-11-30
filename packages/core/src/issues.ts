import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

export interface IssueInfo {
  number: number;
  title: string;
  state: 'open' | 'closed' | 'unknown';
  author?: string;
  url?: string;
  source: 'gh' | 'git';
}

export interface IssueSummary {
  issues: IssueInfo[];
  source: 'gh' | 'git' | 'none';
  error?: string;
}

async function ghJson(repoPath: string, args: string[]): Promise<any[] | null> {
  try {
    const { stdout } = await execFileAsync('gh', args, { cwd: repoPath, maxBuffer: 10 * 1024 * 1024 });
    const parsed = JSON.parse(stdout);
    return Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export async function fetchIssues(repoPath: string, commits: { message: string }[] = []): Promise<IssueSummary> {
  const ghIssues = await ghJson(repoPath, ['issue', 'list', '--state', 'all', '--limit', '20', '--json', 'number,title,state,author,url']);
  const ghPrs = await ghJson(repoPath, ['pr', 'list', '--state', 'all', '--limit', '20', '--json', 'number,title,state,author,url']);
  if (ghIssues || ghPrs) {
    const issues: IssueInfo[] = [];
    for (const i of ghIssues ?? []) {
      issues.push({
        number: i.number,
        title: i.title ?? '',
        state: (i.state ?? '').toLowerCase().includes('open') ? 'open' : (i.state ? 'closed' : 'unknown'),
        author: i.author?.login,
        url: i.url,
        source: 'gh',
      });
    }
    for (const p of ghPrs ?? []) {
      issues.push({
        number: p.number,
        title: `[PR] ${p.title ?? ''}`,
        state: (p.state ?? '').toLowerCase().includes('open') ? 'open' : (p.state ? 'closed' : 'unknown'),
        author: p.author?.login,
        url: p.url,
        source: 'gh',
      });
    }
    issues.sort((a, b) => b.number - a.number);
    return { issues, source: 'gh' };
  }

  // Fallback: derive issue references from commit messages
  const seen = new Map<number, IssueInfo>();
  for (const c of commits) {
    const matches = c.message.matchAll(/#(\d+)/g);
    for (const m of matches) {
      const n = Number(m[1]);
      if (!seen.has(n)) {
        seen.set(n, { number: n, title: c.message, state: 'unknown', source: 'git' });
      }
    }
  }
  const issues = [...seen.values()].sort((a, b) => b.number - a.number).slice(0, 20);
  if (issues.length > 0) return { issues, source: 'git' };
  return { issues: [], source: 'none', error: 'gh CLI unavailable and no issue references in git log' };
}
