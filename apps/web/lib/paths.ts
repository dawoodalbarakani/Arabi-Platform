import fs from 'node:fs';
import path from 'node:path';

export function getWorkspaceRoot(): string {
  const candidates = [process.cwd(), path.resolve(process.cwd(), '..'), path.resolve(process.cwd(), '../..')];
  const root = candidates.find((candidate) =>
    fs.existsSync(path.join(candidate, 'database', 'migrations', '001_sqlite_schema.sql')) &&
    fs.existsSync(path.join(candidate, 'schemas', 'acl-entry.schema.json'))
  );
  if (!root) throw new Error('Unable to locate the Arabi Platform workspace root.');
  return root;
}
