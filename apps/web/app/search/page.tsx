import React from 'react';
import { listTags } from '@/lib/services/lexicon-service';
import { SearchClient } from '@/components/lexicon/search-client';

export const dynamic = 'force-dynamic';

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const pick = (k: string) => (typeof sp[k] === 'string' ? (sp[k] as string) : '');

  const domains = listTags('domain');
  const regions = listTags('region');
  const registers = listTags('register');

  return (
    <SearchClient
      initialQuery={{
        q: pick('q'),
        mode: pick('mode') || 'conservative',
        status: pick('status') || 'all',
        pos: pick('pos') || 'all',
        domain: pick('domain') || 'all',
        region: pick('region') || 'all',
        register: pick('register') || 'all',
        certainty: pick('certainty') || 'all',
        letter: pick('letter') || 'all',
        root: pick('root'),
      }}
      domains={domains}
      regions={regions}
      registers={registers}
    />
  );
}
