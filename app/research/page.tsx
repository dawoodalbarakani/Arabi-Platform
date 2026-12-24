import React from 'react';
import { getEntryDetail, listAllRelations, searchEntries } from '@/lib/services/lexicon-service';
import { ResearchPortalClient } from '@/components/research/research-portal-client';
import type { EntryDetailDTO } from '@/lib/acl/types';

export const dynamic = 'force-dynamic';

export default function ResearchPage() {
  const entries = searchEntries({ pageSize: 100 }).items;
  const relations = listAllRelations();
  const details = entries
    .map((e) => getEntryDetail(e.id))
    .filter((d): d is EntryDetailDTO => d !== null);

  return <ResearchPortalClient entries={entries} details={details} relations={relations} />;
}
