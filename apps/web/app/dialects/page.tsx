import React from 'react';
import { getRegionalDialectStats, listTags } from '@/lib/services/lexicon-service';
import { DialectsClient } from '@/components/lexicon/dialects-client';

export const dynamic = 'force-dynamic';

export default function DialectsPage() {
  const regions = listTags('region');
  const varieties = listTags('variety');
  const regionalStats = getRegionalDialectStats();
  return (
    <DialectsClient
      regions={regions}
      varieties={varieties}
      regionalStats={regionalStats}
    />
  );
}
