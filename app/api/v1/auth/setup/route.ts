import crypto from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getDb } from '@/lib/db/sqlite';
import {
  createSession,
  getSessionCookieOptions,
  hasAnyAdminUser,
  hashPassword,
} from '@/lib/auth/security';

const SetupSchema = z.object({
  email: z.string().email(),
  displayName: z.string().min(2).max(80),
  password: z.string().min(8).max(128),
  organization: z.string().max(120).optional(),
});

export async function POST(req: NextRequest) {
  if (hasAnyAdminUser()) {
    return NextResponse.json(
      { error: 'تم إعداد حساب المدير مسبقاً؛ يرجى تسجيل الدخول.' },
      { status: 409 }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'بيانات غير صالحة.' }, { status: 400 });
  }

  const parsed = SetupSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'يرجى التحقق من البريد والاسم وكلمة المرور (8 أحرف على الأقل).' },
      { status: 400 }
    );
  }

  const db = getDb();
  const id = crypto.randomUUID();
  const passwordHash = hashPassword(parsed.data.password);

  db.prepare(
    `INSERT INTO acl_user(id, email, display_name, password_hash, role, organization, is_active)
     VALUES (?, ?, ?, ?, 'super_admin', ?, 1)`
  ).run(
    id,
    parsed.data.email.toLowerCase().trim(),
    parsed.data.displayName.trim(),
    passwordHash,
    parsed.data.organization?.trim() ?? 'المعجم العربي الشامل ACL'
  );

  const session = createSession(id);
  const res = NextResponse.json({
    token: session.token,
    user: {
      id,
      email: parsed.data.email.toLowerCase().trim(),
      displayName: parsed.data.displayName.trim(),
      role: 'super_admin',
      organization: parsed.data.organization?.trim() ?? 'المعجم العربي الشامل ACL',
    },
  });

  res.cookies.set(
    'acl_session',
    session.token,
    getSessionCookieOptions(req, { expires: new Date(session.expiresAt) })
  );

  return res;
}
