import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAuth } from '@/lib/auth/security';
import { createSource, listSources } from '@/lib/services/lexicon-service';

const CreateSourceSchema = z.object({
  title: z.string().min(2).max(240),
  sourceType: z.enum([
    'book', 'journal', 'corpus', 'website', 'dictionary', 'manuscript', 'recording', 'archive', 'other',
  ]),
  creator: z.string().max(180).nullable().optional(),
  publisher: z.string().max(180).nullable().optional(),
  publicationYear: z.number().int().min(0).max(2100).nullable().optional(),
  edition: z.string().max(80).nullable().optional(),
  url: z.string().url().nullable().optional().or(z.literal('')),
  rightsStatus: z.enum(['public_domain', 'open_license', 'permission_granted', 'restricted', 'unknown']).optional(),
  licenseName: z.string().max(120).nullable().optional(),
  citation: z.string().max(600).nullable().optional(),
  reliabilityNote: z.string().max(600).nullable().optional(),
});

export async function GET() {
  return NextResponse.json({ sources: listSources() });
}

export async function POST(req: NextRequest) {
  const auth = requireAuth(req, 'sources:write');
  if ('errorStatus' in auth) {
    return NextResponse.json({ error: auth.errorMessage }, { status: auth.errorStatus });
  }
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'بيانات JSON غير صالحة.' }, { status: 400 });
  }
  const parsed = CreateSourceSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'يرجى التحقق من بيانات المصدر.' }, { status: 400 });
  }
  const source = createSource({
    ...parsed.data,
    url: parsed.data.url || null,
  });
  return NextResponse.json({ source }, { status: 201 });
}
