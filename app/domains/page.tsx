import React from 'react';
import { listTags } from '@/lib/services/lexicon-service';
import { DomainsClient } from '@/components/lexicon/domains-client';

export const dynamic = 'force-dynamic';

export default function DomainsPage() {
  const domains = listTags('domain');
  return <DomainsClient domains={domains} />;
}
