import { readFile, readdir, stat } from 'node:fs/promises';
import { join, relative, extname } from 'node:path';
import { execFile } from 'node:child_process';
import { fetchIssues, type IssueSummary } from './issues.js';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

export interface CommitInfo {
  sha: string;
  message: string;
  author: string;
  date: string;
}

export interface DocFile {
  path: string;
  title: string;
  content: string;
}

export interface PackageJsonInfo {
  name?: string;
  version?: string;
  description?: string;
  scripts?: Record<string, string>;
}

export interface RepoIngest {
  repoPath: string;
  readme: string | null;
  docs: DocFile[];
  packageJson: PackageJsonInfo | null;
  makefile: string | null;
  commits: CommitInfo[];
  headSha: string | null;
  issues: IssueSummary;
  ingestedAt: string;
}

async function readTextIfExists(path: string): Promise<string | null> {
  try {
    return await readFile(path, 'utf8');
  } catch {
    return null;
  }
}

async function listDocs(docsDir: string): Promise<DocFile[]> {
  const out: DocFile[] = [];
  async function walk(dir: string) {
    let entries;
    try {
      entries = await readdir(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const e of entries) {
      const p = join(dir, e.name);
      if (e.isDirectory()) {
        await walk(p);
      } else if (/\.(md|markdown|txt)$/i.test(e.name)) {
        const content = await readFile(p, 'utf8');
        const firstHeading = content.match(/^#\s+(.+)$/m);
        out.push({
          path: relative(docsDir, p),
          title: firstHeading ? firstHeading[1].trim() : e.name,
          content,
        });
      }
    }
  }
  await walk(docsDir);
  return out;
}

async function gitLog(repoPath: string, max = 50): Promise<CommitInfo[]> {
  try {
    const { stdout } = await execFileAsync('git', [
      'log', '--pretty=format:%H%x00%an%x00%ae%x00%ad%x00%s', '--date=iso', `-n`, String(max),
    ], { cwd: repoPath, maxBuffer: 10 * 1024 * 1024 });
    return stdout.split('\n').filter(Boolean).map((line) => {
      const [sha = '', author = '', , date = '', message = ''] = line.split('\0');
      return { sha, author, date, message };
    });
  } catch {
    return [];
  }
}

async function headSha(repoPath: string): Promise<string | null> {
  try {
    const { stdout } = await execFileAsync('git', ['rev-parse', 'HEAD'], { cwd: repoPath });
    return stdout.trim() || null;
  } catch {
    return null;
  }
}

export async function ingest(repoPath: string): Promise<RepoIngest> {
  const repoStat = await stat(repoPath).catch(() => null);
  if (!repoStat || !repoStat.isDirectory()) {
    throw new Error(`Repo path does not exist or is not a directory: ${repoPath}`);
  }

  const readme = await readTextIfExists(join(repoPath, 'README.md'))
    ?? await readTextIfExists(join(repoPath, 'README.markdown'))
    ?? await readTextIfExists(join(repoPath, 'README.txt'))
    ?? await readTextIfExists(join(repoPath, 'README'));

  const docs = await listDocs(join(repoPath, 'docs'));

  let packageJson: PackageJsonInfo | null = null;
  const pkgRaw = await readTextIfExists(join(repoPath, 'package.json'));
  if (pkgRaw) {
    try {
      const parsed = JSON.parse(pkgRaw);
      packageJson = {
        name: parsed.name,
        version: parsed.version,
        description: parsed.description,
        scripts: parsed.scripts,
      };
    } catch {
      packageJson = null;
    }
  }

  const makefile = await readTextIfExists(join(repoPath, 'Makefile'))
    ?? await readTextIfExists(join(repoPath, 'makefile'));

  const [commits, head] = await Promise.all([gitLog(repoPath), headSha(repoPath)]);
  const issues = await fetchIssues(repoPath, commits);

  return {
    repoPath,
    readme,
    docs,
    packageJson,
    makefile,
    commits,
    headSha: head,
    issues,
    ingestedAt: new Date().toISOString(),
  };
}
