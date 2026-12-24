import React from 'react';
import { notFound } from 'next/navigation';
import { getEntryDetail } from '@/lib/services/lexicon-service';
import { EntryDetailClient } from '@/components/lexicon/entry-detail-client';

export const dynamic = 'force-dynamic';

export default async function EntryPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const entry = getEntryDetail(decodeURIComponent(id));
  if (!entry || entry.editorialStatus !== 'published') {
    notFound();
  }
  return <EntryDetailClient entry={entry} />;
}
