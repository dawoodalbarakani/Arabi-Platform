import crypto from 'node:crypto';
import type { NextRequest } from 'next/server';
import { getDb } from '@/lib/db/sqlite';
import { hasPermission } from '@/lib/acl/constants';
import type { SessionUser, UserRole } from '@/lib/acl/types';

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `scrypt:${salt}:${derived}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const parts = stored.split(':');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  const [, salt, hexHash] = parts;
  const expected = Buffer.from(hexHash, 'hex');
  const actual = crypto.scryptSync(password, salt, 64);
  if (expected.length !== actual.length) return false;
  return crypto.timingSafeEqual(expected, actual);
}

export function hashToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}

export function createSession(userId: string): { token: string; expiresAt: string } {
  const db = getDb();
  const rawToken = crypto.randomBytes(32).toString('base64url');
  const tokenHash = hashToken(rawToken);
  const expiresAt = new Date(Date.now() + 1000 * 60 * 60 * 24 * 7).toISOString();

  db.prepare(
    'INSERT INTO acl_session(token_hash, user_id, expires_at) VALUES (?, ?, ?)'
  ).run(tokenHash, userId, expiresAt);

  return { token: rawToken, expiresAt };
}

export function revokeSession(rawToken: string): void {
  const db = getDb();
  db.prepare('DELETE FROM acl_session WHERE token_hash = ?').run(hashToken(rawToken));
}

export function hasAnyAdminUser(): boolean {
  const db = getDb();
  const row = db
    .prepare(
      "SELECT COUNT(*) as c FROM acl_user WHERE role IN ('super_admin','project_admin')"
    )
    .get() as { c: number };
  return row.c > 0;
}

export function extractBearerToken(req: NextRequest): string | null {
  const auth = req.headers.get('authorization');
  if (auth && auth.toLowerCase().startsWith('bearer ')) {
    const token = auth.slice(7).trim();
    if (token) return token;
  }
  const cookie = req.cookies.get('acl_session')?.value;
  return cookie ?? null;
}

export function getSessionCookieOptions(
  req: NextRequest,
  opts: { expires?: Date; maxAge?: number }
) {
  const forwardedProto =
    req.headers.get('x-forwarded-proto')?.split(',')[0]?.trim().toLowerCase() ?? '';
  const isHttps = forwardedProto === 'https' || req.nextUrl.protocol === 'https:';
  return {
    httpOnly: true,
    secure: isHttps,
    sameSite: (isHttps ? 'none' : 'lax') as 'none' | 'lax',
    ...(isHttps ? { partitioned: true } : {}),
    path: '/',
    ...opts,
  };
}

export function getSessionUser(req: NextRequest): SessionUser | null {
  return getSessionUserFromToken(extractBearerToken(req));
}

export function getSessionUserFromToken(token: string | null | undefined): SessionUser | null {
  if (!token) return null;
  const db = getDb();
  const row = db
    .prepare(
      `SELECT u.id, u.email, u.display_name, u.role, u.organization, s.expires_at
       FROM acl_session s
       JOIN acl_user u ON u.id = s.user_id
       WHERE s.token_hash = ? AND u.is_active = 1`
    )
    .get(hashToken(token)) as
    | {
        id: string;
        email: string;
        display_name: string;
        role: UserRole;
        organization: string | null;
        expires_at: string;
      }
    | undefined;

  if (!row) return null;
  if (new Date(row.expires_at).getTime() < Date.now()) {
    db.prepare('DELETE FROM acl_session WHERE token_hash = ?').run(hashToken(token));
    return null;
  }

  return {
    id: row.id,
    email: row.email,
    displayName: row.display_name,
    role: row.role,
    organization: row.organization,
  };
}

export function consumeRateLimit(
  scope: string,
  identifier: string,
  maxAttempts: number,
  windowMs: number
): boolean {
  const db = getDb();
  const keyHash = crypto
    .createHash('sha256')
    .update(`${scope}:${identifier}`)
    .digest('hex');
  const now = Date.now();

  try {
    db.exec('BEGIN IMMEDIATE');
    const existing = db
      .prepare('SELECT window_started_at, attempts FROM acl_rate_limit WHERE key_hash = ?')
      .get(keyHash) as { window_started_at: number; attempts: number } | undefined;

    if (!existing) {
      db.prepare(
        'INSERT INTO acl_rate_limit(key_hash, window_started_at, attempts) VALUES (?, ?, 1)'
      ).run(keyHash, now);
    } else if (now - existing.window_started_at >= windowMs) {
      db.prepare(
        'UPDATE acl_rate_limit SET window_started_at = ?, attempts = 1 WHERE key_hash = ?'
      ).run(now, keyHash);
    } else if (existing.attempts >= maxAttempts) {
      db.exec('COMMIT');
      return false;
    } else {
      db.prepare('UPDATE acl_rate_limit SET attempts = attempts + 1 WHERE key_hash = ?').run(keyHash);
    }

    db.exec('COMMIT');
    return true;
  } catch {
    try {
      db.exec('ROLLBACK');
    } catch {
      // The transaction may already have been rolled back.
    }
    // Fail closed when rate-limit state cannot be persisted.
    return false;
  }
}

export function getClientAddress(req: NextRequest): string {
  return (
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    req.headers.get('x-real-ip')?.trim() ||
    'unknown'
  );
}

export function canReadUnpublishedEntries(user: SessionUser | null): boolean {
  if (!user) return false;
  return (
    hasPermission(user.role, 'entries:write') ||
    hasPermission(user.role, 'entries:review') ||
    hasPermission(user.role, 'entries:approve') ||
    hasPermission(user.role, 'entries:publish') ||
    hasPermission(user.role, 'entries:arbitrate')
  );
}

export function requireAuth(
  req: NextRequest,
  permission?: string
): { user: SessionUser } | { errorStatus: number; errorMessage: string } {
  const user = getSessionUser(req);
  if (!user) {
    return {
      errorStatus: 401,
      errorMessage: 'يجب تسجيل الدخول لتنفيذ هذا الإجراء.',
    };
  }
  if (permission && !hasPermission(user.role, permission)) {
    return {
      errorStatus: 403,
      errorMessage: 'لا يملك دورك الصلاحية الكافية لتنفيذ هذا الإجراء.',
    };
  }
  return { user };
}
