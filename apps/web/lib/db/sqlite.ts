import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { seedDatabaseIfEmpty } from './seed';
import { ensureAndSeedArabicRoots } from './seed-roots';
import { getWorkspaceRoot } from '@/lib/paths';

let dbInstance: DatabaseSync | null = null;

function resolveSqlitePath(): string {
  const configured = process.env.ACL_SQLITE_PATH;
  const workspaceRoot = getWorkspaceRoot();
  const target = configured
    ? path.resolve(workspaceRoot, configured)
    : path.resolve(workspaceRoot, 'data', 'acl.sqlite');
  fs.mkdirSync(path.dirname(target), { recursive: true });
  return target;
}

export function getDb(): DatabaseSync {
  if (dbInstance) return dbInstance;

  const dbPath = resolveSqlitePath();
  const db = new DatabaseSync(dbPath);
  db.exec('PRAGMA foreign_keys = ON;');
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec('PRAGMA busy_timeout = 5000;');

  const migrationPath = path.resolve(
    getWorkspaceRoot(),
    'database',
    'migrations',
    '001_sqlite_schema.sql'
  );
  const ddl = fs.readFileSync(migrationPath, 'utf-8');
  db.exec(ddl);

  // Additive migration for account-synced saved entries across devices
  db.exec(`
    CREATE TABLE IF NOT EXISTS user_saved_entries (
      user_id TEXT NOT NULL REFERENCES acl_user(id) ON DELETE CASCADE,
      entry_public_id TEXT NOT NULL,
      lemma_text TEXT NOT NULL,
      root_text TEXT,
      saved_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
      PRIMARY KEY (user_id, entry_public_id)
    );
    CREATE INDEX IF NOT EXISTS idx_user_saved_entries_user_saved_at
      ON user_saved_entries (user_id, saved_at DESC);
  `);

  // Persistent, process-independent rate-limit counters for sensitive endpoints.
  db.exec(`
    CREATE TABLE IF NOT EXISTS acl_rate_limit (
      key_hash TEXT PRIMARY KEY,
      window_started_at INTEGER NOT NULL,
      attempts INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_acl_rate_limit_window
      ON acl_rate_limit (window_started_at);
  `);

  dbInstance = db;
  seedDatabaseIfEmpty(db);
  ensureAndSeedArabicRoots(db);
  return db;
}

export function allocatePublicId(db: DatabaseSync, prefix: string): string {
  const row = db
    .prepare('SELECT next_val FROM id_sequence WHERE prefix = ?')
    .get(prefix) as { next_val: number } | undefined;

  let seq = 1;
  if (!row) {
    db.prepare('INSERT INTO id_sequence(prefix, next_val) VALUES (?, ?)').run(
      prefix,
      2
    );
  } else {
    seq = row.next_val;
    db.prepare('UPDATE id_sequence SET next_val = ? WHERE prefix = ?').run(
      seq + 1,
      prefix
    );
  }

  return `${prefix}-${String(seq).padStart(6, '0')}`;
}

export function syncSequenceAtLeast(
  db: DatabaseSync,
  prefix: string,
  publicId: string
): void {
  const match = publicId.match(/(\d+)$/);
  if (!match) return;
  const num = parseInt(match[1], 10);
  if (!Number.isFinite(num)) return;
  const next = num + 1;
  const existing = db
    .prepare('SELECT next_val FROM id_sequence WHERE prefix = ?')
    .get(prefix) as { next_val: number } | undefined;
  if (!existing) {
    db.prepare('INSERT INTO id_sequence(prefix, next_val) VALUES (?, ?)').run(
      prefix,
      next
    );
  } else if (next > existing.next_val) {
    db.prepare('UPDATE id_sequence SET next_val = ? WHERE prefix = ?').run(
      next,
      prefix
    );
  }
}

export function rebuildFtsForEntry(db: DatabaseSync, entryId: string): void {
  db.prepare('DELETE FROM lexical_fts WHERE entry_id = ?').run(entryId);

  const entry = db
    .prepare(
      `SELECT e.id, e.public_id, l.text_original, l.search_key, l.search_key_extended
       FROM lexical_entry e
       JOIN lemma l ON l.entry_id = e.id
       WHERE e.id = ?`
    )
    .get(entryId) as
    | {
        id: string;
        public_id: string;
        text_original: string;
        search_key: string;
        search_key_extended: string;
      }
    | undefined;

  if (!entry) return;

  const forms = db
    .prepare('SELECT search_key, search_key_extended FROM lexical_form WHERE entry_id = ?')
    .all(entryId) as Array<{ search_key: string; search_key_extended: string }>;

  const roots = db
    .prepare(
      `SELECT r.root_text, r.search_key
       FROM entry_root er
       JOIN root r ON r.id = er.root_id
       WHERE er.entry_id = ?`
    )
    .all(entryId) as Array<{ root_text: string; search_key: string }>;

  const defs = db
    .prepare(
      `SELECT d.definition_text
       FROM definition d
       JOIN sense s ON s.id = d.sense_id
       WHERE s.entry_id = ?`
    )
    .all(entryId) as Array<{ definition_text: string }>;

  const formsText = forms
    .map((f) => `${f.search_key} ${f.search_key_extended}`)
    .join(' ');
  const rootsText = roots.map((r) => `${r.root_text} ${r.search_key}`).join(' ');
  const defsText = defs.map((d) => d.definition_text).join(' ');

  db.prepare(
    `INSERT INTO lexical_fts (
      entry_id, public_id, lemma_original, lemma_key, lemma_ext,
      forms_key, roots_text, definitions_text
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    entry.id,
    entry.public_id,
    entry.text_original,
    entry.search_key,
    entry.search_key_extended,
    formsText,
    rootsText,
    defsText
  );
}
