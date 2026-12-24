import { getEntryDetail, searchEntries } from '@/lib/services/lexicon-service';
import { CompareClient } from '@/components/lexicon/compare-client';
import type { EntryDetailDTO } from '@/lib/acl/types';

export const dynamic = 'force-dynamic';

const DEFAULT_COMPARE_IDS = ['ACL-LEX-000012', 'ACL-LEX-000001'];

export default async function ComparePage({
  searchParams,
}: {
  searchParams: Promise<{ ids?: string }>;
}) {
  const sp = await searchParams;
  const rawIds = (sp.ids ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  const uniqueIds = Array.from(
    new Set(rawIds.length > 0 ? rawIds : DEFAULT_COMPARE_IDS)
  ).slice(0, 3);

  const entries: EntryDetailDTO[] = [];
  for (const id of uniqueIds) {
    const found = getEntryDetail(id);
    if (found?.editorialStatus === 'published') entries.push(found);
  }

  // Fallback if requested IDs didn't exist
  if (entries.length === 0) {
    for (const id of DEFAULT_COMPARE_IDS) {
      const found = getEntryDetail(id);
      if (found?.editorialStatus === 'published') entries.push(found);
    }
  }

  const catalog = searchEntries({ pageSize: 20, includeUnpublished: false }).items.map(
    (item) => ({
      publicId: item.publicId,
      lemmaText: item.lemmaText,
      roots: item.roots,
      certaintyCode: item.certaintyCode,
    })
  );

  return <CompareClient initialEntries={entries} catalog={catalog} />;
}
