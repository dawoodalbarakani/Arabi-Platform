import crypto from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getDb } from '@/lib/db/sqlite';
import {
  createSession,
  getSessionCookieOptions,
  hashPassword,
} from '@/lib/auth/security';

const SetupSchema = z.object({
  email: z.string().email(),
  displayName: z.string().min(2).max(80),
  password: z.string().min(8).max(128),
  organization: z.string().max(120).optional(),
});

export async function POST(req: NextRequest) {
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
  let session: ReturnType<typeof createSession>;

  try {
    // Serialize first-admin claims so concurrent requests cannot both pass the check.
    db.exec('BEGIN IMMEDIATE');
    const adminCount = db
      .prepare(
        "SELECT COUNT(*) as c FROM acl_user WHERE role IN ('super_admin','project_admin')"
      )
      .get() as { c: number };

    if (adminCount.c > 0) {
      db.exec('ROLLBACK');
      return NextResponse.json(
        { error: 'تم إعداد حساب المدير مسبقاً؛ يرجى تسجيل الدخول.' },
        { status: 409 }
      );
    }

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

    session = createSession(id);
    db.exec('COMMIT');
  } catch {
    try {
      db.exec('ROLLBACK');
    } catch {
      // The transaction may already have been rolled back.
    }
    return NextResponse.json(
      { error: 'تعذّر إكمال إعداد المدير الأول.' },
      { status: 500 }
    );
  }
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
