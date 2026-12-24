import React from 'react';
import { notFound } from 'next/navigation';
import { getEntryDetail, listSources } from '@/lib/services/lexicon-service';
import { EntryEditorClient } from '@/components/admin/entry-editor-client';

export const dynamic = 'force-dynamic';

export default async function EditEntryPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const entry = getEntryDetail(decodeURIComponent(id));
  if (!entry) {
    notFound();
  }
  const sources = listSources();
  return <EntryEditorClient initialEntry={entry} allSources={sources} />;
}
