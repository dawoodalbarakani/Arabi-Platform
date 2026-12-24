import { NextRequest, NextResponse } from 'next/server';
import { validateAclEntryJson } from '@/lib/acl/schema-validator';

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ valid: false, errors: [{ path: '/', message: 'Invalid JSON syntax', keyword: 'parse' }] }, { status: 400 });
  }

  const items = Array.isArray(body) ? body : [body];
  const reports = items.map((item, idx) => {
    const res = validateAclEntryJson(item);
    return {
      index: idx,
      id: typeof item === 'object' && item && 'id' in item ? String((item as { id?: unknown }).id ?? '') : undefined,
      valid: res.valid,
      errors: res.errors,
    };
  });

  return NextResponse.json({
    valid: reports.every((r) => r.valid),
    total: reports.length,
    validCount: reports.filter((r) => r.valid).length,
    reports,
  });
}
