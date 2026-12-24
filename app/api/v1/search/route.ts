import { NextRequest, NextResponse } from 'next/server';
import { searchEntries } from '@/lib/services/lexicon-service';

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const q = sp.get('q') ?? undefined;
  const mode = (sp.get('mode') ?? 'conservative') as
    | 'conservative'
    | 'extended'
    | 'exact'
    | 'root'
    | 'definition'
    | 'fuzzy';

  const result = searchEntries({
    q,
    mode,
    status: sp.get('status') ?? undefined,
    pos: sp.get('pos') ?? undefined,
    domain: sp.get('domain') ?? undefined,
    region: sp.get('region') ?? undefined,
    register: sp.get('register') ?? undefined,
    period: sp.get('period') ?? undefined,
    root: sp.get('root') ?? undefined,
    letter: sp.get('letter') ?? undefined,
    certainty: sp.get('certainty') ?? undefined,
    includeUnpublished: sp.get('publishedOnly') !== 'true',
    page: Number(sp.get('page') ?? 1) || 1,
    pageSize: Number(sp.get('pageSize') ?? 24) || 24,
  });

  return NextResponse.json(result);
}
