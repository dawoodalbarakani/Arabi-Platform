import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAuth } from '@/lib/auth/security';
import { createRelation, listAllRelations } from '@/lib/services/lexicon-service';

const RelSchema = z.object({
  sourceEntryId: z.string().min(1),
  targetEntryId: z.string().min(1),
  relationType: z.enum([
    'synonym', 'near_synonym', 'antonym', 'hypernym', 'hyponym', 'meronym', 'holonym',
    'derived_from', 'derives', 'inflection_of', 'variant_of', 'loan_relation', 'see_also', 'collocation',
  ]),
  direction: z.enum(['outgoing', 'incoming', 'symmetric']).optional(),
  confidence: z.number().min(0).max(1).optional(),
  note: z.string().max(400).optional(),
});

export async function GET() {
  return NextResponse.json({ relations: listAllRelations() });
}

export async function POST(req: NextRequest) {
  const auth = requireAuth(req, 'entries:write');
  if ('errorStatus' in auth) {
    return NextResponse.json({ error: auth.errorMessage }, { status: auth.errorStatus });
  }
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'بيانات JSON غير صالحة.' }, { status: 400 });
  }
  const parsed = RelSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'بيانات العلاقة غير صالحة.' }, { status: 400 });
  }
  try {
    const rel = createRelation(parsed.data);
    return NextResponse.json({ relation: rel }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'تعذّر إنشاء العلاقة.' },
      { status: 400 }
    );
  }
}
