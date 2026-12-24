import React from 'react';
import {
  getPublicDashboardStats,
  listRoots,
  listTags,
  searchEntries,
} from '@/lib/services/lexicon-service';
import { HomeClient } from '@/components/lexicon/home-client';

export const dynamic = 'force-dynamic';

export default function HomePage() {
  const stats = getPublicDashboardStats();
  const allEntries = searchEntries({ pageSize: 24, includeUnpublished: false }).items;
  const preferredOrder = [
    'ACL-LEX-000001',
    'ACL-LEX-000002',
    'ACL-LEX-000003',
    'ACL-LEX-000004',
    'ACL-LEX-000010',
    'ACL-LEX-000014',
  ];
  const featured = [
    ...preferredOrder
      .map((id) => allEntries.find((e) => e.publicId === id))
      .filter((e): e is (typeof allEntries)[number] => Boolean(e)),
    ...allEntries.filter((e) => !preferredOrder.includes(e.publicId)),
  ].slice(0, 6);
  const roots = listRoots();
  const domains = listTags('domain');
  const regions = listTags('region');

  return (
    <HomeClient
      stats={stats}
      featured={featured}
      roots={roots}
      domains={domains}
      regions={regions}
    />
  );
}
