import fs from 'node:fs';
import path from 'node:path';
import { getWorkspaceRoot } from '@/lib/paths';

/**
 * Resolve the SQLite file path against the monorepo root.
 *
 * Relative ACL_SQLITE_PATH values are workspace-relative; absolute values
 * remain absolute. The parent directory is created before SQLite opens the DB.
 */
export function resolveSqlitePath(
  workspaceRoot = getWorkspaceRoot(),
  configured = process.env.ACL_SQLITE_PATH
): string {
  const target = configured
    ? path.resolve(workspaceRoot, configured)
    : path.resolve(workspaceRoot, 'data', 'acl.sqlite');

  fs.mkdirSync(path.dirname(target), { recursive: true });
  return target;
}
