import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { canReadUnpublishedEntries, getSessionUser, requireAuth } from '@/lib/auth/security';
import { createEntry, searchEntries } from '@/lib/services/lexicon-service';

const UpsertSchema = z.object({
  publicId: z.string().optional(),
  entryType: z.enum(['word', 'multiword_expression', 'idiom', 'abbreviation', 'symbol']).optional(),
  lemmaText: z.string().min(1).max(120),
  displayDiacritics: z.boolean().optional(),
  transliteration: z.string().max(120).nullable().optional(),
  partOfSpeech: z.array(z.string()).optional(),
  rootText: z.string().max(40).nullable().optional(),
  rootCertainty: z.enum(['E1', 'E2', 'E3', 'E4', 'E5']).nullable().optional(),
  patternText: z.string().max(40).nullable().optional(),
  pronunciations: z
    .array(
      z.object({
        system: z.enum(['IPA', 'phonetic_arabic', 'transliteration', 'audio_reference']),
        value: z.string().min(1),
        varietyCode: z.string().nullable().optional(),
        regionCode: z.string().nullable().optional(),
        confidence: z.number().min(0).max(1).nullable().optional(),
      })
    )
    .optional(),
  forms: z
    .array(
      z.object({
        formText: z.string().min(1),
        formType: z.enum([
          'inflected', 'derived', 'orthographic_variant', 'dialectal_variant', 'alternate_lemma', 'other',
        ]),
        registerCode: z.string().nullable().optional(),
        regionCode: z.string().nullable().optional(),
        features: z.record(z.string(), z.union([z.string(), z.number(), z.boolean(), z.null()])).optional(),
      })
    )
    .optional(),
  senses: z
    .array(
      z.object({
        label: z.string().nullable().optional(),
        partOfSpeech: z.string().nullable().optional(),
        status: z.enum(['draft', 'under_review', 'approved', 'published', 'deprecated']).optional(),
        definitionAr: z.string().min(1),
        definitionEn: z.string().nullable().optional(),
        usageNote: z.string().nullable().optional(),
        domains: z.array(z.string()).optional(),
        registers: z.array(z.string()).optional(),
        periods: z.array(z.string()).optional(),
        regions: z.array(z.string()).optional(),
        examples: z
          .array(
            z.object({
              text: z.string().min(1),
              translation: z.string().nullable().optional(),
              exampleType: z.enum(['editorial', 'attested']).optional(),
              note: z.string().nullable().optional(),
            })
          )
          .optional(),
        attestations: z
          .array(
            z.object({
              sourceId: z.string().min(1),
              originalText: z.string().min(1),
              locator: z.string().max(200).nullable().optional(),
              quotationContext: z.string().max(400).nullable().optional(),
              attestationType: z
                .enum(['textual', 'spoken', 'lexicographic', 'corpus', 'editorial_example'])
                .optional(),
              dateFrom: z.number().int().nullable().optional(),
              dateTo: z.number().int().nullable().optional(),
              dateNote: z.string().max(160).nullable().optional(),
            })
          )
          .optional(),
      })
    )
    .min(1),
  etymology: z
    .object({
      classification: z.enum([
        'inherited_arabic', 'arabic_derivation', 'arabized', 'loanword',
        'coined', 'modern_formation', 'unknown', 'disputed',
      ]),
      certaintyCode: z.enum(['E1', 'E2', 'E3', 'E4', 'E5']),
      explanation: z.string().nullable().optional(),
      sourceLanguage: z.string().nullable().optional(),
      sourceForm: z.string().nullable().optional(),
      competingHypotheses: z.array(z.string()).optional(),
    })
    .nullable()
    .optional(),
  relations: z
    .array(
      z.object({
        targetEntryId: z.string().min(1),
        relationType: z.enum([
          'synonym', 'near_synonym', 'antonym', 'hypernym', 'hyponym', 'meronym', 'holonym',
          'derived_from', 'derives', 'inflection_of', 'variant_of', 'loan_relation', 'see_also', 'collocation',
        ]),
        direction: z.enum(['outgoing', 'incoming', 'symmetric']).optional(),
        confidence: z.number().min(0).max(1).nullable().optional(),
        note: z.string().max(400).nullable().optional(),
      })
    )
    .optional(),
  sourceIds: z.array(z.string()).optional(),
  note: z.string().max(500).optional(),
  isDemo: z.boolean().optional(),
});

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const includeUnpublished =
    canReadUnpublishedEntries(getSessionUser(req)) &&
    sp.get('includeUnpublished') === 'true';
  const result = searchEntries({
    q: sp.get('q') ?? undefined,
    status: sp.get('status') ?? undefined,
    pos: sp.get('pos') ?? undefined,
    domain: sp.get('domain') ?? undefined,
    region: sp.get('region') ?? undefined,
    root: sp.get('root') ?? undefined,
    page: Number(sp.get('page') ?? 1) || 1,
    pageSize: Number(sp.get('pageSize') ?? 50) || 50,
    includeUnpublished,
  });
  return NextResponse.json(result);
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

  const parsed = UpsertSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'فشل التحقق من الحقول المطلوبة.', details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  try {
    const entry = createEntry(parsed.data, auth.user);
    return NextResponse.json({ entry }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'تعذّر إنشاء المدخل.' },
      { status: 409 }
    );
  }
}
