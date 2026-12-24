import React from 'react';
import { listSources } from '@/lib/services/lexicon-service';
import { SourcesClient } from '@/components/lexicon/sources-client';

export const dynamic = 'force-dynamic';

export default function SourcesPage() {
  const sources = listSources();
  return <SourcesClient sources={sources} />;
}
