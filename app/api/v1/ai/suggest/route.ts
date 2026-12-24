import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAuth } from '@/lib/auth/security';
import { generateLexiconDraftSuggestion } from '@/lib/ai/gemini-research';

const SuggestSchema = z.object({
  lemmaText: z.string().min(1).max(120),
  entryId: z.string().nullable().optional(),
  contextNote: z.string().max(400).optional(),
});

export async function POST(req: NextRequest) {
  const auth = requireAuth(req, 'ai:assist');
  if ('errorStatus' in auth) {
    return NextResponse.json({ error: auth.errorMessage }, { status: auth.errorStatus });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'بيانات JSON غير صالحة.' }, { status: 400 });
  }

  const parsed = SuggestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'يرجى إدخال اللفظ المعجمي.' }, { status: 400 });
  }

  try {
    const result = await generateLexiconDraftSuggestion(parsed.data);
    return NextResponse.json(result);
  } catch (err) {
    if (err instanceof Error && err.message === 'AI_NOT_CONFIGURED') {
      return NextResponse.json(
        { error: 'ميزة المساعد البحثي الذكي اختيارية وتتطلب ضبط مفتاح الخدمة على الخادم.' },
        { status: 503 }
      );
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'تعذّر توليد المقترح المسودي.' },
      { status: 500 }
    );
  }
}
