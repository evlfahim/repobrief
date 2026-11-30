import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { DatabaseSync } = require('node:sqlite') as typeof import('node:sqlite');
import type { RepoIngest } from './ingest.js';

export type SearchKind = 'readme' | 'doc' | 'commit' | 'issue';

export interface SearchResult {
  kind: SearchKind;
  path?: string;
  title: string;
  snippet: string;
  score: number;
}

interface Row {
  kind: SearchKind;
  path: string | null;
  title: string;
  content: string;
}

function escapeQuery(q: string): string {
  const tokens = q.split(/\s+/).map(t => t.replace(/"/g, '""')).filter(Boolean);
  if (tokens.length === 0) return '""';
  return tokens.map(t => `"${t}"`).join(' AND ');
}

export class RepoBriefStore {
  private db: InstanceType<typeof DatabaseSync>;

  constructor(dbPath = ':memory:') {
    this.db = new DatabaseSync(dbPath);
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS rows (
        id INTEGER PRIMARY KEY,
        kind TEXT NOT NULL,
        path TEXT,
        title TEXT NOT NULL,
        content TEXT NOT NULL
      );
      CREATE VIRTUAL TABLE IF NOT EXISTS fts USING fts5(
        kind, path, title, content,
        content='rows', content_rowid='id',
        tokenize='porter unicode61'
      );
      CREATE TRIGGER IF NOT EXISTS rows_ai AFTER INSERT ON rows BEGIN
        INSERT INTO fts(rowid, kind, path, title, content) VALUES (new.id, new.kind, new.path, new.title, new.content);
      END;
      CREATE TRIGGER IF NOT EXISTS rows_ad AFTER DELETE ON rows BEGIN
        INSERT INTO fts(fts, rowid, kind, path, title, content) VALUES ('delete', old.id, old.kind, old.path, old.title, old.content);
      END;
      CREATE TRIGGER IF NOT EXISTS rows_au AFTER UPDATE ON rows BEGIN
        INSERT INTO fts(fts, rowid, kind, path, title, content) VALUES ('delete', old.id, old.kind, old.path, old.title, old.content);
        INSERT INTO fts(rowid, kind, path, title, content) VALUES (new.id, new.kind, new.path, new.title, new.content);
      END;
    `);
  }

  clear(): void {
    this.db.exec('DELETE FROM rows;');
  }

  addRow(row: Omit<Row, 'id'>): void {
    this.db.prepare('INSERT INTO rows(kind, path, title, content) VALUES (?, ?, ?, ?)').run(
      row.kind, row.path ?? null, row.title, row.content,
    );
  }

  addIngest(ingest: RepoIngest): void {
    if (ingest.readme) {
      this.addRow({ kind: 'readme', path: 'README.md', title: 'README', content: ingest.readme });
    }
    for (const d of ingest.docs) {
      this.addRow({ kind: 'doc', path: d.path, title: d.title, content: d.content });
    }
    for (const c of ingest.commits) {
      this.addRow({ kind: 'commit', path: c.sha.slice(0, 7), title: c.message, content: `${c.message} ${c.author} ${c.date}` });
    }
    for (const i of ingest.issues.issues) {
      this.addRow({ kind: 'issue', path: `#${i.number}`, title: `#${i.number} ${i.title}`, content: `${i.title} ${i.state} ${i.author ?? ''}` });
    }
  }

  search(query: string, limit = 20): SearchResult[] {
    const match = escapeQuery(query);
    let rows: any[];
    try {
      rows = this.db.prepare(`
        SELECT r.kind, r.path, r.title,
          snippet(fts, 3, '[', ']', '…', 12) AS snippet,
          bm25(fts) AS score
        FROM fts
        JOIN rows r ON r.id = fts.rowid
        WHERE fts MATCH ?
        ORDER BY score ASC
        LIMIT ?
      `).all(match, limit) as any[];
    } catch {
      return [];
    }
    return rows.map(r => ({
      kind: r.kind as SearchKind,
      path: r.path ?? undefined,
      title: r.title,
      snippet: r.snippet,
      score: r.score,
    }));
  }

  close(): void {
    this.db.close();
  }
}

export function searchIngest(ingest: RepoIngest, query: string, limit = 20): SearchResult[] {
  const store = new RepoBriefStore(':memory:');
  try {
    store.addIngest(ingest);
    return store.search(query, limit);
  } finally {
    store.close();
  }
}
