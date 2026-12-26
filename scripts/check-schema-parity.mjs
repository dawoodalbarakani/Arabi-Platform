#!/usr/bin/env node
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const read = (file) => readFileSync(path.join(root, file), 'utf8');
const sqliteSql = read('database/migrations/001_sqlite_schema.sql');
const postgresSql = read('database/migrations/001_postgresql_schema.sql');
const runtimeSql = read('apps/web/lib/db/sqlite.ts');
const readinessDoc = read('docs/architecture/postgresql-readiness.md');

function stripComments(sql) {
  return sql
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*--.*$/gm, '');
}

function parseTables(sql, dialect) {
  const source = stripComments(sql);
  const pattern = /\bCREATE\s+TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?(?:acl\s*\.\s*)?([a-z_][a-z0-9_]*)\s*\(/gi;
  const tables = new Map();
  let match;

  while ((match = pattern.exec(source))) {
    const tableName = match[1].toLowerCase();
    let cursor = pattern.lastIndex;
    let depth = 1;
    let quote = null;
    let body = '';

    for (; cursor < source.length && depth > 0; cursor += 1) {
      const char = source[cursor];
      const next = source[cursor + 1];

      if (quote === "'") {
        body += char;
        if (char === "'" && next === "'") {
          body += next;
          cursor += 1;
        } else if (char === "'") {
          quote = null;
        }
        continue;
      }

      if (quote === '"') {
        body += char;
        if (char === '"' && next === '"') {
          body += next;
          cursor += 1;
        } else if (char === '"') {
          quote = null;
        }
        continue;
      }

      if (char === "'" || char === '"') {
        quote = char;
        body += char;
      } else if (char === '(') {
        depth += 1;
        body += char;
      } else if (char === ')') {
        depth -= 1;
        if (depth > 0) body += char;
      } else {
        body += char;
      }
    }

    assert.equal(depth, 0, `Unbalanced CREATE TABLE statement: ${tableName} (${dialect})`);

    const definitions = [];
    let part = '';
    let nested = 0;
    quote = null;

    for (let index = 0; index < body.length; index += 1) {
      const char = body[index];
      const next = body[index + 1];

      if (quote === "'") {
        part += char;
        if (char === "'" && next === "'") {
          part += next;
          index += 1;
        } else if (char === "'") quote = null;
        continue;
      }
      if (quote === '"') {
        part += char;
        if (char === '"' && next === '"') {
          part += next;
          index += 1;
        } else if (char === '"') quote = null;
        continue;
      }
      if (char === "'" || char === '"') {
        quote = char;
        part += char;
      } else if (char === '(') {
        nested += 1;
        part += char;
      } else if (char === ')') {
        nested -= 1;
        part += char;
      } else if (char === ',' && nested === 0) {
        definitions.push(part.trim());
        part = '';
      } else {
        part += char;
      }
    }
    if (part.trim()) definitions.push(part.trim());

    const columns = new Map();
    for (const definition of definitions) {
      if (/^(PRIMARY|FOREIGN|UNIQUE|CHECK|CONSTRAINT|EXCLUDE)\b/i.test(definition)) continue;
      const column = definition.match(/^"?([a-z_][a-z0-9_]*)"?\s+([a-z][a-z0-9_]*(?:\s*\([^)]*\))?)/i);
      if (column) columns.set(column[1].toLowerCase(), column[2].replace(/\s+/g, ' ').toLowerCase());
    }
    assert.equal(tables.has(tableName), false, `Duplicate table declaration: ${tableName} (${dialect})`);
    tables.set(tableName, columns);
    pattern.lastIndex = cursor;
  }

  return tables;
}

const sqliteTables = parseTables(sqliteSql, 'sqlite');
const postgresTables = parseTables(postgresSql, 'postgres');
const sorted = (values) => [...values].sort();
const sqliteOnly = sorted([...sqliteTables.keys()].filter((name) => !postgresTables.has(name)));
const postgresOnly = sorted([...postgresTables.keys()].filter((name) => !sqliteTables.has(name)));
const expectedSqliteOnly = sorted([
  'acl_user',
  'acl_session',
  'sense_example',
  'revision_snapshot',
  'ai_suggestion',
  'research_collection',
  'id_sequence',
]);
const expectedPostgresOnly = ['entry_root_source'];

assert.equal(sqliteTables.size, 28, 'SQLite migration table inventory changed; review the parity report.');
assert.equal(postgresTables.size, 22, 'PostgreSQL draft table inventory changed; review the parity report.');
assert.deepEqual(sqliteOnly, expectedSqliteOnly, 'SQLite-only tables changed; review the parity report.');
assert.deepEqual(postgresOnly, expectedPostgresOnly, 'PostgreSQL-only tables changed; review the parity report.');

const shared = [...sqliteTables.keys()].filter((name) => postgresTables.has(name));
const columnDrift = shared.filter((name) => {
  const sqliteColumns = sqliteTables.get(name);
  const postgresColumns = postgresTables.get(name);
  return [...sqliteColumns.keys()].some((column) => !postgresColumns.has(column)) ||
    [...postgresColumns.keys()].some((column) => !sqliteColumns.has(column));
});
const expectedColumnDrift = sorted([
  'lexical_entry',
  'lemma',
  'lexical_form',
  'root',
  'sense',
  'morphology_analysis',
  'etymology_hypothesis',
  'source',
  'tag',
  'editorial_event',
]);
assert.deepEqual(sorted(columnDrift), expectedColumnDrift, 'Shared-table column drift changed; review the parity report.');

let typeDifferences = 0;
for (const name of shared) {
  const sqliteColumns = sqliteTables.get(name);
  const postgresColumns = postgresTables.get(name);
  for (const [column, sqliteType] of sqliteColumns) {
    if (postgresColumns.has(column) && postgresColumns.get(column) !== sqliteType) typeDifferences += 1;
  }
}

for (const table of ['user_saved_entries', 'acl_rate_limit']) {
  assert.match(runtimeSql, new RegExp(`CREATE TABLE IF NOT EXISTS\\s+${table}\\b`, 'i'), `Missing runtime table: ${table}`);
}
assert.match(runtimeSql, /CREATE VIRTUAL TABLE IF NOT EXISTS\s+lexical_fts\s+USING\s+fts5/i, 'Missing SQLite FTS5 virtual table.');
assert.match(readinessDoc, /not production-ready/i, 'PostgreSQL readiness warning missing from report.');
for (const name of [...expectedSqliteOnly, ...expectedPostgresOnly, ...expectedColumnDrift]) {
  assert.ok(readinessDoc.includes(name), `PostgreSQL readiness report does not mention drift item: ${name}`);
}

console.log(
  `Schema drift guard passed: SQLite ${sqliteTables.size} tables, PostgreSQL ${postgresTables.size}, ` +
  `${sqliteOnly.length} SQLite-only, ${postgresOnly.length} PostgreSQL-only, ` +
  `${columnDrift.length} shared tables with column drift, ${typeDifferences} shared-column type differences. ` +
  'PostgreSQL remains intentionally disabled for application runtime.'
);
