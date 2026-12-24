import React from 'react';
import { getEntryDetail, listAllRelations, searchEntries } from '@/lib/services/lexicon-service';
import { ResearchPortalClient } from '@/components/research/research-portal-client';
import type { EntryDetailDTO } from '@/lib/acl/types';

export const dynamic = 'force-dynamic';

export default function ResearchPage() {
  const entries = searchEntries({ pageSize: 100, includeUnpublished: false }).items;
  const publishedIds = new Set(entries.map((entry) => entry.publicId));
  const relations = listAllRelations().filter(
    (relation) =>
      publishedIds.has(relation.sourcePublicId ?? '') &&
      publishedIds.has(relation.targetPublicId ?? '')
  );
  const details = entries
    .map((e) => getEntryDetail(e.id))
    .filter((d): d is EntryDetailDTO => d !== null);

  return <ResearchPortalClient entries={entries} details={details} relations={relations} />;
}
