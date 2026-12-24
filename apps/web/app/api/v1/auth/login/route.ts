import crypto from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getDb } from '@/lib/db/sqlite';
import {
  createSession,
  getSessionCookieOptions,
  hashPassword,
  verifyPassword,
  consumeRateLimit,
  getClientAddress,
} from '@/lib/auth/security';
import type { UserRole } from '@/lib/acl/types';

const LoginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'بيانات غير صالحة.' }, { status: 400 });
  }

  const parsed = LoginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'يرجى إدخال البريد الإلكتروني وكلمة المرور.' }, { status: 400 });
  }

  const email = parsed.data.email.toLowerCase().trim();
  const clientAddress = getClientAddress(req);
  const allowedByAddress = consumeRateLimit('login-ip', clientAddress, 30, 15 * 60 * 1000);
  const allowedByEmail = consumeRateLimit('login-email', email, 8, 15 * 60 * 1000);
  if (!allowedByAddress || !allowedByEmail) {
    return NextResponse.json(
      { error: 'تم تجاوز عدد محاولات تسجيل الدخول. يرجى المحاولة لاحقاً.' },
      { status: 429, headers: { 'Retry-After': '900' } }
    );
  }

  const db = getDb();
  const envPasscode = process.env.ACL_ADMIN_PASSCODE?.trim();

  // Optional env-level passcode override for super_admin access
  if (envPasscode && parsed.data.password.length === envPasscode.length) {
    const ok = crypto.timingSafeEqual(
      Buffer.from(parsed.data.password),
      Buffer.from(envPasscode)
    );
    if (ok) {
      let existing = db
        .prepare('SELECT id, email, display_name, role, organization FROM acl_user WHERE email = ?')
        .get(email) as
        | { id: string; email: string; display_name: string; role: UserRole; organization: string | null }
        | undefined;
      if (!existing) {
        const id = crypto.randomUUID();
        db.prepare(
          `INSERT INTO acl_user(id, email, display_name, password_hash, role, organization, is_active)
           VALUES (?, ?, ?, ?, 'super_admin', 'ACL Environment Admin', 1)`
        ).run(id, email, email.split('@')[0], hashPassword(envPasscode));
        existing = {
          id,
          email,
          display_name: email.split('@')[0],
          role: 'super_admin',
          organization: 'ACL Environment Admin',
        };
      }
      const session = createSession(existing.id);
      const res = NextResponse.json({
        token: session.token,
        user: {
          id: existing.id,
          email: existing.email,
          displayName: existing.display_name,
          role: existing.role,
          organization: existing.organization,
        },
      });
      res.cookies.set(
        'acl_session',
        session.token,
        getSessionCookieOptions(req, { expires: new Date(session.expiresAt) })
      );
      return res;
    }
  }

  const row = db
    .prepare(
      `SELECT id, email, display_name, password_hash, role, organization, is_active
       FROM acl_user WHERE email = ?`
    )
    .get(email) as
    | {
        id: string;
        email: string;
        display_name: string;
        password_hash: string;
        role: UserRole;
        organization: string | null;
        is_active: number;
      }
    | undefined;

  if (!row || row.is_active !== 1 || !verifyPassword(parsed.data.password, row.password_hash)) {
    return NextResponse.json(
      { error: 'بيانات الدخول غير صحيحة.' },
      { status: 401 }
    );
  }

  const session = createSession(row.id);
  const res = NextResponse.json({
    token: session.token,
    user: {
      id: row.id,
      email: row.email,
      displayName: row.display_name,
      role: row.role,
      organization: row.organization,
    },
  });

  res.cookies.set(
    'acl_session',
    session.token,
    getSessionCookieOptions(req, { expires: new Date(session.expiresAt) })
  );

  return res;
}
