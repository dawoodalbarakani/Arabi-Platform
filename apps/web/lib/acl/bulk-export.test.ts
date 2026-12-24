import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildBulkCsvString,
  buildBulkJsonString,
  filterExportEntries,
  formatByteSize,
} from './bulk-export';
import type { EntrySummaryDTO } from './types';

const SAMPLE_SUMMARIES: EntrySummaryDTO[] = [
  {
    id: '1',
    publicId: 'ACL-LEX-000001',
    entryType: 'word',
    lemmaText: 'كِتاب',
    searchKey: 'كتاب',
    partOfSpeech: ['noun'],
    roots: ['ك ت ب'],
    primaryPattern: 'فِعال',
    primaryDefinitionAr: 'مجموعة أوراق، "مجلّد" علمي',
    primaryDefinitionEn: 'A bound book, written volume',
    editorialStatus: 'published',
    certaintyCode: 'E1',
    domains: ['النشر والتأليف'],
    regions: [],
    registers: ['فصحى معاصرة'],
    senseCount: 2,
    formCount: 1,
    attestationCount: 1,
    versionNo: 1,
    isDemo: false,
    updatedAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: '2',
    publicId: 'ACL-LEX-000004',
    entryType: 'word',
    lemmaText: 'إيش',
    searchKey: 'إيش',
    partOfSpeech: ['pronoun'],
    roots: [],
    primaryPattern: null,
    primaryDefinitionAr: 'أداة استفهام لهجية',
    primaryDefinitionEn: 'Dialectal interrogative form',
    editorialStatus: 'under_review',
    certaintyCode: 'E5',
    domains: [],
    regions: ['اليمن', 'السعودية / الجزيرة العربية'],
    registers: ['دارج / محكي'],
    senseCount: 1,
    formCount: 2,
    attestationCount: 0,
    versionNo: 1,
    isDemo: false,
    updatedAt: '2026-01-01T00:00:00.000Z',
  },
];

test('filterExportEntries filters by certainty, query, and published-only flag', () => {
  const publishedOnly = filterExportEntries(SAMPLE_SUMMARIES, {
    includeUnpublished: false,
  });
  assert.equal(publishedOnly.length, 1);
  assert.equal(publishedOnly[0].publicId, 'ACL-LEX-000001');

  const e5Only = filterExportEntries(SAMPLE_SUMMARIES, {
    certainty: 'E5',
    includeUnpublished: true,
  });
  assert.equal(e5Only.length, 1);
  assert.equal(e5Only[0].publicId, 'ACL-LEX-000004');
});

test('buildBulkCsvString outputs UTF-8 BOM, selected columns, and RFC-4180 escaping', () => {
  const csv = buildBulkCsvString(SAMPLE_SUMMARIES, [
    'public_id',
    'lemma_original',
    'search_key_extended',
    'primary_definition_ar',
  ]);
  assert.ok(csv.startsWith('\uFEFFpublic_id,lemma_original,search_key_extended,primary_definition_ar'));
  assert.ok(csv.includes('"مجموعة أوراق، ""مجلّد"" علمي"'));
  assert.ok(csv.includes(',ايش,'));
});

test('buildBulkJsonString supports compact, ndjson, and full relation bundling', () => {
  const compact = JSON.parse(
    buildBulkJsonString({
      summaries: SAMPLE_SUMMARIES,
      mode: 'compact',
      includeRelations: true,
      relations: [{ id: 'rel1' }],
    })
  );
  assert.equal(compact.schema, 'acl-summary-export/v1.0');
  assert.equal(compact.count, 2);
  assert.equal(compact.relations.length, 1);

  const ndjson = buildBulkJsonString({
    summaries: SAMPLE_SUMMARIES,
    mode: 'ndjson',
  });
  const lines = ndjson.split('\n');
  assert.equal(lines.length, 2);
  assert.equal(JSON.parse(lines[1]).publicId, 'ACL-LEX-000004');
  assert.equal(formatByteSize(1536), '1.5 KB');
});
