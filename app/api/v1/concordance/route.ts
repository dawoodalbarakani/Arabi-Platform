import { NextRequest, NextResponse } from 'next/server';
import {
  searchConcordance,
  getConcordanceStats,
  type ClassicalLexiconWork,
  type AttestationEra,
  type CitationGenre,
} from '@/lib/corpus/concordance';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const q = searchParams.get('q') || undefined;
  const root = searchParams.get('root') || undefined;
  const work = (searchParams.get('work') as ClassicalLexiconWork | 'all') || 'all';
  const era = (searchParams.get('era') as AttestationEra | 'all') || 'all';
  const genre = (searchParams.get('genre') as CitationGenre | 'all') || 'all';
  const poeticOnly = searchParams.get('poetic') === 'true';

  const result = searchConcordance({
    query: q,
    root,
    work,
    era,
    genre,
    poeticOnly,
  });

  const stats = getConcordanceStats();

  return NextResponse.json({
    ...result,
    stats,
  });
}
