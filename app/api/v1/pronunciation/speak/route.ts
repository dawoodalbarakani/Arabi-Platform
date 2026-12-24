import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import {
  generateArabicPronunciationSpeech,
  isGeminiTtsConfigured,
} from '@/lib/ai/gemini-tts';

const SpeakSchema = z.object({
  text: z.string().min(1).max(120),
  style: z.enum(['classical', 'standard', 'syllable']).optional(),
  voice: z.enum(['Charon', 'Kore', 'Fenrir', 'Puck', 'Zephyr']).optional(),
});

export async function GET() {
  return NextResponse.json({
    available: isGeminiTtsConfigured(),
    model: 'gemini-3.8-flash-lite-tts',
  });
}

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'بيانات JSON غير صالحة.' }, { status: 400 });
  }

  const parsed = SpeakSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'يرجى إدخال لفظ عربي صالح لتوليد النطق.' },
      { status: 400 }
    );
  }

  try {
    const result = await generateArabicPronunciationSpeech(parsed.data);
    return NextResponse.json(result);
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'TTS_FAILED';
    if (msg === 'TTS_NOT_CONFIGURED') {
      return NextResponse.json(
        {
          error: 'ميزة النطق العصبي تتطلب ضبط مفتاح الخدمة على الخادم.',
          code: 'TTS_NOT_CONFIGURED',
        },
        { status: 503 }
      );
    }
    return NextResponse.json(
      {
        error: `تعذّر توليد الصوت العربي (${msg}).`,
        code: 'TTS_UPSTREAM_ERROR',
      },
      { status: 502 }
    );
  }
}
