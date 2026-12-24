import { NextRequest, NextResponse } from 'next/server';
import { searchEntries, searchMatchingRoots } from '@/lib/services/lexicon-service';
import { canReadUnpublishedEntries, getSessionUser } from '@/lib/auth/security';

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get('q')?.trim() ?? '';
  if (!q) {
    return NextResponse.json({
      suggestions: [],
      roots: [],
      detectedMorph: null,
    });
  }
  const includeUnpublished =
    canReadUnpublishedEntries(getSessionUser(req)) &&
    req.nextUrl.searchParams.get('includeUnpublished') === 'true';
  const result = searchEntries({
    q,
    mode: 'extended',
    pageSize: 8,
    includeUnpublished,
  });
  const rootMatch = searchMatchingRoots(q, 5);

  return NextResponse.json({
    suggestions: result.items.map((item) => ({
      publicId: item.publicId,
      lemmaText: item.lemmaText,
      searchKey: item.searchKey,
      roots: item.roots,
      primaryDefinitionAr: item.primaryDefinitionAr,
      editorialStatus: item.editorialStatus,
      matchMode: item.matchMode,
    })),
    roots: rootMatch.roots.map((r) => ({
      publicId: r.publicId,
      rootText: r.rootText,
      searchKey: r.searchKey,
      rootType: r.rootType,
      entryCount: r.entryCount,
      glossAr: r.glossAr,
      glossEn: r.glossEn,
      sampleLemmas: r.sampleLemmas.slice(0, 3),
    })),
    detectedMorph: rootMatch.detectedMorph,
  });
}
