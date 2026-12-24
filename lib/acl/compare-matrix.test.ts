import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildLinguisticComparisonMatrix,
  filterComparisonMatrixRows,
} from './compare-matrix';
import type { EntryDetailDTO } from './types';

function makeEntry(overrides: Partial<EntryDetailDTO> = {}): EntryDetailDTO {
  return {
    id: 'e1',
    publicId: 'ACL-LEX-000001',
    entryType: 'word',
    languageCode: 'ar',
    scriptCode: 'Arab',
    editorialStatus: 'published',
    partOfSpeech: ['noun'],
    isDemo: false,
    versionNo: 1,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    createdBy: null,
    updatedBy: null,
    approvedBy: null,
    extensions: {},
    lemma: {
      textOriginal: 'كِتاب',
      searchKey: 'كتاب',
      searchKeyExtended: 'كتاب',
      displayDiacritics: true,
      transliteration: 'kitāb',
    },
    roots: [
      {
        rootId: 'r1',
        publicId: 'ACL-RT-000001',
        rootText: 'ك ت ب',
        searchKey: 'كتب',
        rootType: 'consonantal',
        relationType: 'root_of',
        confidence: 0.98,
        certaintyCode: 'E1',
        editorialNote: null,
      },
    ],
    morphology: [
      {
        id: 'm1',
        analysisType: 'root_pattern',
        rootId: 'r1',
        rootText: 'ك ت ب',
        patternText: 'فِعال',
        features: {},
        clitics: [],
        confidence: 0.98,
        sourceNote: null,
      },
    ],
    pronunciations: [
      {
        id: 'p1',
        formId: null,
        system: 'IPA',
        value: '/kiˈtaːb/',
        varietyCode: 'الفصحى المعاصرة',
        regionCode: null,
        confidence: 0.95,
      },
    ],
    forms: [],
    senses: [
      {
        id: 's1',
        publicId: 'ACL-SNS-000001',
        senseKey: 'sense_1',
        label: 'Book',
        displayOrder: 1,
        partOfSpeech: 'noun',
        status: 'published',
        definitions: [],
        examples: [],
        attestations: [],
        tags: [
          {
            id: 't1',
            vocabulary: 'register',
            code: 'standard',
            labelAr: 'فصحى معاصرة',
            labelEn: 'Modern Standard',
            descriptionAr: null,
            descriptionEn: null,
          },
        ],
      },
    ],
    etymologies: [
      {
        id: 'et1',
        classification: 'inherited_arabic',
        explanation: 'Inherited Arabic root',
        sourceLanguage: null,
        sourceForm: null,
        certaintyCode: 'E1',
        competingHypotheses: [],
        isPreferred: true,
        sourceIds: [],
      },
    ],
    relations: [],
    sources: [],
    tags: [],
    events: [],
    revisions: [],
    ...overrides,
  };
}

test('buildLinguisticComparisonMatrix detects identical and divergent features across two entries', () => {
  const kitab = makeEntry();
  const qahwa = makeEntry({
    id: 'e2',
    publicId: 'ACL-LEX-000012',
    editorialStatus: 'under_arbitration',
    lemma: {
      textOriginal: 'قَهْوَة',
      searchKey: 'قهوة',
      searchKeyExtended: 'قهوه',
      displayDiacritics: true,
      transliteration: 'qahwa',
    },
    roots: [
      {
        rootId: 'r2',
        publicId: 'ACL-RT-000012',
        rootText: 'ق ه و',
        searchKey: 'قهو',
        rootType: 'consonantal',
        relationType: 'root_of',
        confidence: 0.6,
        certaintyCode: 'E4',
        editorialNote: null,
      },
    ],
    morphology: [
      {
        id: 'm2',
        analysisType: 'root_pattern',
        rootId: 'r2',
        rootText: 'ق ه و',
        patternText: 'فَعْلَة',
        features: {},
        clitics: [],
        confidence: 0.7,
        sourceNote: null,
      },
    ],
    pronunciations: [
      {
        id: 'p2',
        formId: null,
        system: 'IPA',
        value: '/ˈqahwa/',
        varietyCode: 'الفصحى المعاصرة',
        regionCode: null,
        confidence: 0.9,
      },
    ],
    etymologies: [
      {
        id: 'et2',
        classification: 'disputed',
        explanation: 'Disputed coffee etymology',
        sourceLanguage: null,
        sourceForm: null,
        certaintyCode: 'E4',
        competingHypotheses: ['H1 Arabic root', 'H2 Kaffa region'],
        isPreferred: true,
        sourceIds: [],
      },
    ],
  });

  const matrix = buildLinguisticComparisonMatrix([kitab, qahwa]);
  assert.equal(matrix.totalFeatures, 17);
  assert.ok(matrix.identicalCount >= 3);
  assert.ok(matrix.divergentCount >= 8);

  const posRow = matrix.rows.find((r) => r.id === 'part_of_speech');
  assert.equal(posRow?.agreement, 'identical');

  const keyRow = matrix.rows.find((r) => r.id === 'key_sensitivity');
  assert.equal(keyRow?.agreement, 'divergent');

  const rootClassRow = matrix.rows.find((r) => r.id === 'root_phonological_class');
  assert.equal(rootClassRow?.agreement, 'divergent');
});

test('filterComparisonMatrixRows narrows by divergentOnly, category, and query', () => {
  const kitab = makeEntry();
  const qahwa = makeEntry({
    id: 'e2',
    publicId: 'ACL-LEX-000012',
    partOfSpeech: ['noun'],
    etymologies: [
      {
        id: 'et2',
        classification: 'disputed',
        explanation: 'Disputed',
        sourceLanguage: null,
        sourceForm: null,
        certaintyCode: 'E4',
        competingHypotheses: ['H1', 'H2'],
        isPreferred: true,
        sourceIds: [],
      },
    ],
  });

  const matrix = buildLinguisticComparisonMatrix([kitab, qahwa]);
  const divRows = filterComparisonMatrixRows(matrix.rows, {
    category: 'all',
    divergentOnly: true,
  });
  assert.ok(divRows.every((r) => r.agreement !== 'identical'));

  const etyRows = filterComparisonMatrixRows(matrix.rows, {
    category: 'etymology',
    divergentOnly: true,
  });
  assert.ok(etyRows.some((r) => r.id === 'certainty_grade'));
});
