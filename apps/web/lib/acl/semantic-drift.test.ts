import test from 'node:test';
import assert from 'node:assert/strict';
import { buildSemanticDriftReport } from './semantic-drift';
import type { EntryDetailDTO } from './types';

const mockEntryDetail = (publicId: string, lemma: string, root = 'ك ت ب'): EntryDetailDTO => ({
  id: 'uuid-1',
  publicId,
  lemma: {
    textOriginal: lemma,
    searchKey: lemma,
    searchKeyExtended: lemma,
    displayDiacritics: true,
    transliteration: null,
  },
  entryType: 'word',
  editorialStatus: 'published',
  versionNo: 1,
  isDemo: false,
  partOfSpeech: ['noun'],
  roots: [
    {
      rootId: 'r1',
      publicId: 'ACL-ROOT-001',
      rootText: root,
      searchKey: root,
      rootType: 'consonantal',
      relationType: 'primary',
      confidence: 1.0,
      certaintyCode: 'E1',
      editorialNote: null,
    },
  ],
  morphology: [],
  pronunciations: [],
  senses: [
    {
      id: 's1',
      publicId: 'ACL-SNS-001',
      senseKey: 'S1',
      displayOrder: 1,
      label: 'معنى أول',
      partOfSpeech: 'noun',
      status: 'published',
      definitions: [{ id: 'd1', languageCode: 'ar', audience: 'general', definitionText: 'تعريف أساسي', usageNote: null, isPreferred: true, reviewed: true }],
      examples: [],
      attestations: [],
      tags: [],
    },
  ],
  forms: [],
  etymologies: [],
  relations: [],
  sources: [],
  events: [],
}) as unknown as EntryDetailDTO;

test('buildSemanticDriftReport retrieves curated report for ACL-LEX-000001 (كتاب)', () => {
  const entry = mockEntryDetail('ACL-LEX-000001', 'كِتَاب');
  const report = buildSemanticDriftReport(entry);

  assert.equal(report.entryPublicId, 'ACL-LEX-000001');
  assert.equal(report.root, 'ك ت ب');
  assert.ok(report.eras.length >= 4);
  assert.ok(report.eras[0].citations.length >= 2);
  assert.ok(report.trajectorySummaryAr.includes('الضم والخرز'));
});

test('buildSemanticDriftReport retrieves curated report for ACL-LEX-000017 (بيان)', () => {
  const entry = mockEntryDetail('ACL-LEX-000017', 'بَيَان', 'ب ي ن');
  const report = buildSemanticDriftReport(entry);

  assert.equal(report.entryPublicId, 'ACL-LEX-000017');
  assert.ok(report.eras.some((e) => e.eraNameAr.includes('الفصاحة') || e.eraNameAr.includes('البلاغي')));
  assert.ok(report.originalNucleusAr.includes('الانفصال'));
});

test('buildSemanticDriftReport builds an honest structured fallback for uncurated entries', () => {
  const entry = mockEntryDetail('ACL-LEX-999999', 'مَبْنَى', 'ب ن ي');
  const report = buildSemanticDriftReport(entry);

  assert.equal(report.entryPublicId, 'ACL-LEX-999999');
  assert.ok(report.eras.length >= 2);
  assert.ok(report.trajectorySummaryAr.length > 0);
});
