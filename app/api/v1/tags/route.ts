import { NextRequest, NextResponse } from 'next/server';
import { listTags } from '@/lib/services/lexicon-service';
import type { TagVocabulary } from '@/lib/acl/types';

export async function GET(req: NextRequest) {
  const vocab = req.nextUrl.searchParams.get('vocabulary') as TagVocabulary | null;
  return NextResponse.json({ tags: listTags(vocab ?? undefined) });
}
