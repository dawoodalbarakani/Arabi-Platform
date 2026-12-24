import { NextRequest, NextResponse } from 'next/server';
import { canReadUnpublishedEntries, getSessionUser } from '@/lib/auth/security';
import {
  buildBulkJsonString,
  filterExportEntries,
  type JsonStructureMode,
} from '@/lib/acl/bulk-export';
import { toAclEntryJsonV1 } from '@/lib/acl/json-mapper';
import {
  getEntryDetail,
  listAllRelations,
  searchEntries,
} from '@/lib/services/lexicon-service';

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const canReadPrivate = canReadUnpublishedEntries(getSessionUser(req));
  const id = sp.get('id');
  if (id) {
    const entry = getEntryDetail(id);
    if (!entry || (entry.editorialStatus !== 'published' && !canReadPrivate)) {
      return NextResponse.json({ error: 'Entry not found' }, { status: 404 });
    }
    const payload = toAclEntryJsonV1(entry);
    return new NextResponse(JSON.stringify(payload, null, 2), {
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Content-Disposition': `attachment; filename="${entry.publicId}.acl.json"`,
      },
    });
  }

  const q = sp.get('q') ?? undefined;
  const certainty = sp.get('certainty') ?? 'all';
  const includeUnpublished = canReadPrivate && sp.get('includeUnpublished') === '1';
  const rawMode = sp.get('mode') ?? 'full_acl';
  const mode: JsonStructureMode =
    rawMode === 'compact' || rawMode === 'ndjson' ? rawMode : 'full_acl';
  const pretty = sp.get('pretty') !== '0';
  const includeRelations = sp.get('includeRelations') === '1';

  const all = searchEntries({ pageSize: 100, includeUnpublished });
  const filtered = filterExportEntries(all.items, {
    query: q,
    certainty,
    includeUnpublished,
  });

  const details =
    mode === 'compact'
      ? undefined
      : filtered
          .map((s) => getEntryDetail(s.id))
          .filter((d): d is NonNullable<typeof d> => d !== null);

  const includedIds = new Set(filtered.map((entry) => entry.publicId));
  const relations = includeRelations
    ? listAllRelations().filter(
        (relation) =>
          includedIds.has(relation.sourcePublicId ?? '') &&
          includedIds.has(relation.targetPublicId ?? '')
      )
    : undefined;

  const jsonBody = buildBulkJsonString({
    details,
    summaries: filtered,
    relations,
    mode,
    pretty,
    includeRelations,
  });

  const ext = mode === 'ndjson' ? 'ndjson' : 'json';
  const contentType =
    mode === 'ndjson'
      ? 'application/x-ndjson; charset=utf-8'
      : 'application/json; charset=utf-8';

  return new NextResponse(jsonBody, {
    headers: {
      'Content-Type': contentType,
      'Content-Disposition': `attachment; filename="acl-lexicon-export.${ext}"`,
    },
  });
}
