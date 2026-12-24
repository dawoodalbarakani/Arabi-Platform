import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAuth } from '@/lib/auth/security';
import { transitionEntryWorkflow } from '@/lib/services/lexicon-service';

const TransitionSchema = z.object({
  entryId: z.string().min(1),
  toStatus: z.enum([
    'discovered', 'candidate', 'under_research', 'draft', 'under_review',
    'under_arbitration', 'approved', 'published', 'revised', 'deprecated', 'rejected',
  ]),
  reason: z.string().max(600).optional(),
});

export async function POST(req: NextRequest) {
  const auth = requireAuth(req);
  if ('errorStatus' in auth) {
    return NextResponse.json({ error: auth.errorMessage }, { status: auth.errorStatus });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'بيانات JSON غير صالحة.' }, { status: 400 });
  }

  const parsed = TransitionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'بيانات الانتقال غير صالحة.' }, { status: 400 });
  }

  const result = transitionEntryWorkflow(
    parsed.data.entryId,
    parsed.data.toStatus,
    auth.user,
    parsed.data.reason
  );

  if (!result.ok) {
    return NextResponse.json(
      { error: result.message, code: result.code },
      { status: result.code === 'FORBIDDEN' || result.code === 'SELF_APPROVAL_FORBIDDEN' ? 403 : 400 }
    );
  }

  return NextResponse.json({ entry: result.entry });
}
