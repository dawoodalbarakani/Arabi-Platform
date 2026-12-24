import React from 'react';
import {
  getRootMeta,
  getRootSemanticRelations,
  searchEntries,
} from '@/lib/services/lexicon-service';
import { normalizeArabicRoot } from '@/lib/arabic/normalize';
import { buildRootNetworkGraph } from '@/lib/arabic/root-network';
import { RootDetailClient } from '@/components/lexicon/root-detail-client';

export const dynamic = 'force-dynamic';

export default async function RootDetailPage({
  params,
}: {
  params: Promise<{ root: string }>;
}) {
  const { root } = await params;
  const decoded = decodeURIComponent(root);
  const norm = normalizeArabicRoot(decoded);
  const result = searchEntries({ root: norm.display, pageSize: 100, includeUnpublished: false });
  const meta = getRootMeta(norm.compact);

  const rootDisplay = meta?.rootText ?? norm.display;
  const rootType = meta?.rootType ?? norm.rootType;
  const morphClass = meta?.morphClass ?? null;
  const glossAr = meta?.glossAr ?? null;
  const glossEn = meta?.glossEn ?? null;
  const sampleLemmas = meta?.sampleLemmas ?? [];

  const relations = getRootSemanticRelations(result.items.map((e) => e.id));
  const networkGraph = buildRootNetworkGraph({
    rootDisplay,
    rootType,
    morphClass,
    glossAr,
    glossEn,
    entries: result.items,
    sampleLemmas,
    relations,
  });

  return (
    <RootDetailClient
      rootDisplay={rootDisplay}
      rootType={rootType}
      morphClass={morphClass}
      publicId={meta?.publicId ?? null}
      glossAr={glossAr}
      glossEn={glossEn}
      sampleLemmas={sampleLemmas}
      total={result.total}
      entries={result.items}
      networkGraph={networkGraph}
    />
  );
}
