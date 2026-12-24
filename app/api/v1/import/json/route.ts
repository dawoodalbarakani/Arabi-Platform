import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth/security';
import { validateAclEntryJson } from '@/lib/acl/schema-validator';
import { importAclEntryJson } from '@/lib/services/lexicon-service';
import type { ACLEntryJSONv1 } from '@/lib/acl/types';

export async function POST(req: NextRequest) {
  const auth = requireAuth(req, 'import:run');
  if ('errorStatus' in auth) {
    return NextResponse.json({ error: auth.errorMessage }, { status: auth.errorStatus });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'بيانات JSON غير صالحة.' }, { status: 400 });
  }

  const items = Array.isArray(body) ? body : [body];
  const results: Array<{ id: string; ok: boolean; error?: string }> = [];

  for (const item of items) {
    const check = validateAclEntryJson(item);
    if (!check.valid) {
      results.push({
        id: typeof item === 'object' && item && 'id' in item ? String((item as { id?: unknown }).id ?? '') : 'unknown',
        ok: false,
        error: check.errors.map((e) => `${e.path}: ${e.message}`).join('; '),
      });
      continue;
    }
    try {
      const saved = importAclEntryJson(item as ACLEntryJSONv1, auth.user);
      results.push({ id: saved.publicId, ok: true });
    } catch (err) {
      results.push({
        id: (item as ACLEntryJSONv1).id,
        ok: false,
        error: err instanceof Error ? err.message : 'Import failed',
      });
    }
  }

  return NextResponse.json({
    imported: results.filter((r) => r.ok).length,
    failed: results.filter((r) => !r.ok).length,
    results,
  });
}
