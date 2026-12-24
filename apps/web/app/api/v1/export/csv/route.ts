import { NextRequest, NextResponse } from 'next/server';
import {
  BULK_CSV_COLUMNS,
  buildBulkCsvString,
  DEFAULT_CSV_COLUMNS,
  filterExportEntries,
  type CsvColumnId,
} from '@/lib/acl/bulk-export';
import { searchEntries } from '@/lib/services/lexicon-service';
import { canReadUnpublishedEntries, getSessionUser } from '@/lib/auth/security';

const VALID_COLUMNS = new Set<string>(BULK_CSV_COLUMNS.map((c) => c.id));

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const canReadPrivate = canReadUnpublishedEntries(getSessionUser(req));
  const q = sp.get('q') ?? undefined;
  const certainty = sp.get('certainty') ?? 'all';
  const includeUnpublished = canReadPrivate && sp.get('includeUnpublished') === '1';
  const rawCols = (sp.get('columns') ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter((c): c is CsvColumnId => VALID_COLUMNS.has(c));
  const columns = rawCols.length > 0 ? rawCols : DEFAULT_CSV_COLUMNS;

  const all = searchEntries({ pageSize: 100, includeUnpublished });
  const filtered = filterExportEntries(all.items, {
    query: q,
    certainty,
    includeUnpublished,
  });

  const csv = buildBulkCsvString(filtered, columns, { includeBom: true });
  return new NextResponse(csv, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'attachment; filename="acl-lexicon-export.csv"',
    },
  });
}
