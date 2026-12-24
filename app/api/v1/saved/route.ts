import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db/sqlite';
import { requireAuth } from '@/lib/auth/security';

export interface SavedEntryRow {
  publicId: string;
  lemmaText: string;
  root: string | null;
  savedAt: string;
}

const MAX_SAVED_PER_USER = 200;
const PUBLIC_ID_RE = /^[A-Za-z0-9._:-]{1,80}$/;

function readUserSavedEntries(userId: string): SavedEntryRow[] {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT entry_public_id, lemma_text, root_text, saved_at
       FROM user_saved_entries
       WHERE user_id = ?
       ORDER BY saved_at DESC
       LIMIT ?`
    )
    .all(userId, MAX_SAVED_PER_USER) as Array<{
    entry_public_id: string;
    lemma_text: string;
    root_text: string | null;
    saved_at: string;
  }>;

  return rows.map((row) => ({
    publicId: String(row.entry_public_id),
    lemmaText: String(row.lemma_text),
    root: row.root_text ? String(row.root_text) : null,
    savedAt: String(row.saved_at),
  }));
}

function sanitizeSavedInput(
  raw: unknown
): { publicId: string; lemmaText: string; root: string | null; savedAt: string } | null {
  if (!raw || typeof raw !== 'object') return null;
  const candidate = raw as Record<string, unknown>;
  const publicId = typeof candidate.publicId === 'string' ? candidate.publicId.trim() : '';
  const lemmaText = typeof candidate.lemmaText === 'string' ? candidate.lemmaText.trim() : '';
  if (!publicId || !PUBLIC_ID_RE.test(publicId) || !lemmaText || lemmaText.length > 200) {
    return null;
  }
  const root =
    typeof candidate.root === 'string' && candidate.root.trim().length > 0
      ? candidate.root.trim().slice(0, 64)
      : null;
  let savedAt = new Date().toISOString();
  if (typeof candidate.savedAt === 'string' && !Number.isNaN(Date.parse(candidate.savedAt))) {
    savedAt = new Date(candidate.savedAt).toISOString();
  }
  return { publicId, lemmaText, root, savedAt };
}

export async function GET(req: NextRequest) {
  const auth = requireAuth(req);
  if ('errorStatus' in auth) {
    return NextResponse.json({ error: auth.errorMessage }, { status: auth.errorStatus });
  }
  return NextResponse.json({ items: readUserSavedEntries(auth.user.id) });
}

export async function POST(req: NextRequest) {
  const auth = requireAuth(req);
  if ('errorStatus' in auth) {
    return NextResponse.json({ error: auth.errorMessage }, { status: auth.errorStatus });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'طلب JSON غير صالح.' }, { status: 400 });
  }

  const rawItems = Array.isArray((body as { items?: unknown }).items)
    ? ((body as { items: unknown[] }).items).slice(0, MAX_SAVED_PER_USER)
    : [body];

  const validItems = rawItems
    .map(sanitizeSavedInput)
    .filter((item): item is NonNullable<typeof item> => item !== null);

  if (validItems.length === 0) {
    return NextResponse.json(
      { error: 'لم تُمرَّر عناصر صالحة للحفظ.' },
      { status: 400 }
    );
  }

  const db = getDb();
  const upsert = db.prepare(`
    INSERT INTO user_saved_entries (user_id, entry_public_id, lemma_text, root_text, saved_at)
    VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(user_id, entry_public_id) DO UPDATE SET
      lemma_text = excluded.lemma_text,
      root_text = COALESCE(excluded.root_text, user_saved_entries.root_text)
  `);

  db.exec('BEGIN IMMEDIATE;');
  try {
    for (const item of validItems) {
      upsert.run(auth.user.id, item.publicId, item.lemmaText, item.root, item.savedAt);
    }
    db.exec('COMMIT;');
  } catch (err) {
    db.exec('ROLLBACK;');
    throw err;
  }

  return NextResponse.json({ items: readUserSavedEntries(auth.user.id) });
}

export async function DELETE(req: NextRequest) {
  const auth = requireAuth(req);
  if ('errorStatus' in auth) {
    return NextResponse.json({ error: auth.errorMessage }, { status: auth.errorStatus });
  }

  const publicId = req.nextUrl.searchParams.get('id')?.trim();
  const db = getDb();

  if (publicId) {
    if (!PUBLIC_ID_RE.test(publicId)) {
      return NextResponse.json({ error: 'معرّف المدخل غير صالح.' }, { status: 400 });
    }
    db.prepare(
      'DELETE FROM user_saved_entries WHERE user_id = ? AND entry_public_id = ?'
    ).run(auth.user.id, publicId);
  } else {
    db.prepare('DELETE FROM user_saved_entries WHERE user_id = ?').run(auth.user.id);
  }

  return NextResponse.json({ items: readUserSavedEntries(auth.user.id) });
}
