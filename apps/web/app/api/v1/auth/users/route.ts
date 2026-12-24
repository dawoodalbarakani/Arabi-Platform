import crypto from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getDb } from '@/lib/db/sqlite';
import { hashPassword, requireAuth } from '@/lib/auth/security';

const CreateUserSchema = z.object({
  email: z.string().email(),
  displayName: z.string().min(2).max(80),
  password: z.string().min(8).max(128),
  role: z.enum([
    'super_admin', 'project_admin', 'scientific_council', 'chief_editor',
    'editor', 'reviewer', 'arbitrator', 'researcher', 'data_manager', 'public_user',
  ]),
  organization: z.string().max(120).optional(),
});

export async function GET(req: NextRequest) {
  const auth = requireAuth(req, 'users:manage');
  if ('errorStatus' in auth) {
    return NextResponse.json({ error: auth.errorMessage }, { status: auth.errorStatus });
  }

  const db = getDb();
  const users = (
    db
      .prepare(
        `SELECT id, email, display_name as displayName, role, organization, is_active as isActive, created_at as createdAt
         FROM acl_user ORDER BY created_at DESC`
      )
      .all() as Array<Record<string, unknown>>
  ).map((row) => ({ ...row }));

  return NextResponse.json({ users });
}

export async function POST(req: NextRequest) {
  const auth = requireAuth(req, 'users:manage');
  if ('errorStatus' in auth) {
    return NextResponse.json({ error: auth.errorMessage }, { status: auth.errorStatus });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'بيانات غير صالحة.' }, { status: 400 });
  }

  const parsed = CreateUserSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'يرجى التحقق من الحقول المطلوبة.' }, { status: 400 });
  }

  const db = getDb();
  const existing = db
    .prepare('SELECT id FROM acl_user WHERE email = ?')
    .get(parsed.data.email.toLowerCase().trim());
  if (existing) {
    return NextResponse.json({ error: 'هذا البريد الإلكتروني مسجل مسبقاً.' }, { status: 409 });
  }

  const id = crypto.randomUUID();
  db.prepare(
    `INSERT INTO acl_user(id, email, display_name, password_hash, role, organization, is_active)
     VALUES (?, ?, ?, ?, ?, ?, 1)`
  ).run(
    id,
    parsed.data.email.toLowerCase().trim(),
    parsed.data.displayName.trim(),
    hashPassword(parsed.data.password),
    parsed.data.role,
    parsed.data.organization?.trim() ?? null
  );

  return NextResponse.json(
    {
      user: {
        id,
        email: parsed.data.email.toLowerCase().trim(),
        displayName: parsed.data.displayName.trim(),
        role: parsed.data.role,
        organization: parsed.data.organization?.trim() ?? null,
      },
    },
    { status: 201 }
  );
}
