import type { EntryDetailDTO, EntrySummaryDTO } from '@/lib/acl/types';
import { toAclEntryJsonV1 } from '@/lib/acl/json-mapper';
import { buildArabicSearchKeys } from '@/lib/arabic/normalize';

export type BulkExportFormat = 'json' | 'csv';
export type JsonStructureMode = 'full_acl' | 'compact' | 'ndjson';

export interface CsvColumnDef {
  id:
    | 'public_id'
    | 'lemma_original'
    | 'search_key'
    | 'search_key_extended'
    | 'roots'
    | 'pattern'
    | 'part_of_speech'
    | 'certainty'
    | 'primary_definition_ar'
    | 'primary_definition_en'
    | 'domains'
    | 'regions'
    | 'editorial_status'
    | 'sense_count'
    | 'form_count'
    | 'version';
  labelAr: string;
  labelEn: string;
  defaultSelected: boolean;
}

export const BULK_CSV_COLUMNS: CsvColumnDef[] = [
  { id: 'public_id', labelAr: 'المعرّف', labelEn: 'Public ID', defaultSelected: true },
  { id: 'lemma_original', labelAr: 'اللفظ الأصلي', labelEn: 'Original Lemma', defaultSelected: true },
  { id: 'search_key', labelAr: 'مفتاح البحث المحافظ', labelEn: 'Conservative Key', defaultSelected: true },
  { id: 'search_key_extended', labelAr: 'المفتاح الموسّع', labelEn: 'Extended Key', defaultSelected: false },
  { id: 'roots', labelAr: 'الجذر الصرفي', labelEn: 'Consonantal Root', defaultSelected: true },
  { id: 'pattern', labelAr: 'الوزن الصرفي', labelEn: 'Morph Pattern', defaultSelected: true },
  { id: 'part_of_speech', labelAr: 'القسم الكلامي', labelEn: 'Part of Speech', defaultSelected: true },
  { id: 'certainty', labelAr: 'درجة اليقين', labelEn: 'Certainty (E1–E5)', defaultSelected: true },
  { id: 'primary_definition_ar', labelAr: 'التعريف العربي', labelEn: 'Arabic Definition', defaultSelected: true },
  { id: 'primary_definition_en', labelAr: 'التعريف الإنجليزي', labelEn: 'English Definition', defaultSelected: true },
  { id: 'domains', labelAr: 'المجالات', labelEn: 'Domains', defaultSelected: true },
  { id: 'regions', labelAr: 'المناطق', labelEn: 'Regions', defaultSelected: true },
  { id: 'editorial_status', labelAr: 'الحالة التحريرية', labelEn: 'Editorial Status', defaultSelected: true },
  { id: 'sense_count', labelAr: 'عدد المعاني', labelEn: 'Sense Count', defaultSelected: false },
  { id: 'form_count', labelAr: 'عدد الصيغ', labelEn: 'Form Count', defaultSelected: false },
  { id: 'version', labelAr: 'الإصدار', labelEn: 'Version', defaultSelected: false },
];

export type CsvColumnId = CsvColumnDef['id'];

export const DEFAULT_CSV_COLUMNS: CsvColumnId[] = BULK_CSV_COLUMNS.filter(
  (c) => c.defaultSelected
).map((c) => c.id);

export function csvCell(v: string | number | null | undefined): string {
  const s = String(v ?? '');
  if (/[",\n\r]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function filterExportEntries(
  entries: EntrySummaryDTO[],
  options: {
    query?: string;
    certainty?: string;
    includeUnpublished?: boolean;
  }
): EntrySummaryDTO[] {
  const q = (options.query ?? '').trim().toLowerCase();
  const cert = options.certainty ?? 'all';
  const includeUnpub = options.includeUnpublished ?? true;

  return entries.filter((entry) => {
    if (!includeUnpub && entry.editorialStatus !== 'published') return false;
    if (cert !== 'all' && entry.certaintyCode !== cert) return false;
    if (!q) return true;
    return (
      entry.publicId.toLowerCase().includes(q) ||
      entry.lemmaText.toLowerCase().includes(q) ||
      entry.searchKey.toLowerCase().includes(q) ||
      entry.roots.some((r) => r.toLowerCase().includes(q)) ||
      (entry.primaryDefinitionAr ?? '').toLowerCase().includes(q) ||
      (entry.primaryDefinitionEn ?? '').toLowerCase().includes(q)
    );
  });
}

function resolveCsvValue(entry: EntrySummaryDTO, column: CsvColumnId): string | number {
  switch (column) {
    case 'public_id':
      return entry.publicId;
    case 'lemma_original':
      return entry.lemmaText;
    case 'search_key':
      return entry.searchKey;
    case 'search_key_extended':
      return buildArabicSearchKeys(entry.lemmaText).extended;
    case 'roots':
      return entry.roots.join('; ');
    case 'pattern':
      return entry.primaryPattern ?? '';
    case 'part_of_speech':
      return entry.partOfSpeech.join('; ');
    case 'certainty':
      return entry.certaintyCode ?? '';
    case 'primary_definition_ar':
      return entry.primaryDefinitionAr ?? '';
    case 'primary_definition_en':
      return entry.primaryDefinitionEn ?? '';
    case 'domains':
      return entry.domains.join('; ');
    case 'regions':
      return entry.regions.join('; ');
    case 'editorial_status':
      return entry.editorialStatus;
    case 'sense_count':
      return entry.senseCount;
    case 'form_count':
      return entry.formCount;
    case 'version':
      return entry.versionNo;
  }
}

export function buildBulkCsvString(
  entries: EntrySummaryDTO[],
  columns: CsvColumnId[] = DEFAULT_CSV_COLUMNS,
  options: { includeBom?: boolean } = {}
): string {
  const safeCols = columns.length > 0 ? columns : DEFAULT_CSV_COLUMNS;
  const headerLine = safeCols.join(',');
  const rows = entries.map((entry) =>
    safeCols.map((col) => csvCell(resolveCsvValue(entry, col))).join(',')
  );
  const body = [headerLine, ...rows].join('\n');
  return options.includeBom !== false ? `\uFEFF${body}` : body;
}

export function buildBulkJsonString(input: {
  details?: EntryDetailDTO[];
  summaries: EntrySummaryDTO[];
  relations?: unknown[];
  mode: JsonStructureMode;
  pretty?: boolean;
  includeRelations?: boolean;
}): string {
  const indent = input.pretty === false ? undefined : 2;

  if (input.mode === 'ndjson') {
    const records =
      input.details && input.details.length > 0
        ? input.details.map((d) => toAclEntryJsonV1(d))
        : input.summaries;
    return records.map((r) => JSON.stringify(r)).join('\n');
  }

  if (input.mode === 'compact') {
    const payload = {
      schema: 'acl-summary-export/v1.0',
      count: input.summaries.length,
      entries: input.summaries,
      ...(input.includeRelations && input.relations
        ? { relations: input.relations }
        : {}),
    };
    return JSON.stringify(payload, null, indent);
  }

  const aclRecords =
    input.details && input.details.length > 0
      ? input.details.map((d) => toAclEntryJsonV1(d))
      : input.summaries;

  if (input.includeRelations && input.relations) {
    return JSON.stringify(
      {
        schema: 'ACL-DATA v1.0',
        count: aclRecords.length,
        entries: aclRecords,
        relations: input.relations,
      },
      null,
      indent
    );
  }

  return JSON.stringify(aclRecords, null, indent);
}

export function formatByteSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
