import React from 'react';
import { listRoots } from '@/lib/services/lexicon-service';
import { RootsClient } from '@/components/lexicon/roots-client';

export const dynamic = 'force-dynamic';

export default function RootsPage() {
  const roots = listRoots();
  return <RootsClient roots={roots} />;
}
