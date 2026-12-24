import React from 'react';
import { listSources } from '@/lib/services/lexicon-service';
import { EntryEditorClient } from '@/components/admin/entry-editor-client';

export const dynamic = 'force-dynamic';

export default function NewEntryPage() {
  const sources = listSources();
  return <EntryEditorClient initialEntry={null} allSources={sources} />;
}
