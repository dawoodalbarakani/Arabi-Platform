import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { resolveSqlitePath } from './sqlite-path';

function createWorkspace(): { root: string; cleanup: () => void } {
  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'arabi-sqlite-path-'));
  const root = path.join(tempRoot, 'workspace');
  fs.mkdirSync(root, { recursive: true });

  return {
    root,
    cleanup: () => fs.rmSync(tempRoot, { recursive: true, force: true }),
  };
}

test('defaults to the workspace data directory when no path is configured', () => {
  const workspace = createWorkspace();

  try {
    const resolved = resolveSqlitePath(workspace.root, undefined);

    assert.equal(resolved, path.join(workspace.root, 'data', 'acl.sqlite'));
    assert.equal(fs.existsSync(path.dirname(resolved)), true);
  } finally {
    workspace.cleanup();
  }
});

test('resolves relative ACL_SQLITE_PATH values from the workspace root', () => {
  const workspace = createWorkspace();

  try {
    const resolved = resolveSqlitePath(workspace.root, 'var/sqlite/acl.sqlite');

    assert.equal(resolved, path.join(workspace.root, 'var', 'sqlite', 'acl.sqlite'));
    assert.equal(fs.existsSync(path.dirname(resolved)), true);
  } finally {
    workspace.cleanup();
  }
});

test('preserves absolute ACL_SQLITE_PATH values instead of joining them to the workspace', () => {
  const workspace = createWorkspace();
  const absolutePath = path.join(path.dirname(workspace.root), 'persistent', 'acl.sqlite');

  try {
    const resolved = resolveSqlitePath(workspace.root, absolutePath);

    assert.equal(resolved, absolutePath);
    assert.equal(fs.existsSync(path.dirname(resolved)), true);
  } finally {
    workspace.cleanup();
  }
});

test('treats an empty ACL_SQLITE_PATH as unset', () => {
  const workspace = createWorkspace();

  try {
    const resolved = resolveSqlitePath(workspace.root, '');

    assert.equal(resolved, path.join(workspace.root, 'data', 'acl.sqlite'));
  } finally {
    workspace.cleanup();
  }
});
