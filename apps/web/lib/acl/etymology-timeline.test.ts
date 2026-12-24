import test from 'node:test';
import assert from 'node:assert/strict';
import { buildEtymologicalTimeline } from './etymology-timeline.ts';
import type { EntryDetailDTO } from './types.ts';

function makeEntry(overrides: Partial<EntryDetailDTO>): EntryDetailDTO {
  return {
    id: 'e-test',
    publicId: 'ACL-LEX-999999',
    entryType: 'word',
    languageCode: 'ar',
    scriptCode: 'Arab',
    editorialStatus: 'draft',
    partOfSpeech: ['noun'],
    isDemo: false,
    versionNo: 1,
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
    createdBy: null,
    updatedBy: null,
    approvedBy: null,
    extensions: {},
    lemma: {
      textOriginal: 'مِثال',
      searchKey: 'مثال',
      searchKeyExtended: 'مثال',
      displayDiacritics: true,
      transliteration: 'mithāl',
    },
    roots: [],
    forms: [],
    senses: [],
    morphology: [],
    pronunciations: [],
    etymologies: [],
    relations: [],
    sources: [],
    tags: [],
    events: [],
    revisions: [],
    ...overrides,
  };
}

test('buildEtymologicalTimeline returns curated Proto-Semitic to Modern stages for ACL-LEX-000001', () => {
  const tl = buildEtymologicalTimeline(makeEntry({ publicId: 'ACL-LEX-000001', lemma: { textOriginal: 'كِتاب', searchKey: 'كتاب', searchKeyExtended: 'كتاب', displayDiacritics: true, transliteration: 'kitāb' } }));
  assert.equal(tl.isCuratedSpecimen, true);
  assert.equal(tl.stages.length, 5);
  assert.equal(tl.stages[0].status, 'reconstructed');
  assert.equal(tl.stages[4].status, 'contemporary');
});

test('buildEtymologicalTimeline preserves E4 disputed classification for ACL-LEX-000012', () => {
  const tl = buildEtymologicalTimeline(makeEntry({ publicId: 'ACL-LEX-000012', lemma: { textOriginal: 'قَهْوَة', searchKey: 'قهوة', searchKeyExtended: 'قهوه', displayDiacritics: true, transliteration: 'qahwa' } }));
  assert.equal(tl.isCuratedSpecimen, true);
  assert.equal(tl.stages[0].status, 'disputed');
  assert.equal(tl.stages[0].certainty, 'E4');
});

test('buildEtymologicalTimeline produces honest non-curated fallback without fake attestations', () => {
  const tl = buildEtymologicalTimeline(
    makeEntry({
      publicId: 'ACL-LEX-000777',
      roots: [
        {
          rootId: 'r-1',
          publicId: 'ACL-ROOT-000050',
          rootText: 'م ث ل',
          searchKey: 'مثل',
          rootType: 'consonantal',
          relationType: 'root_of',
          confidence: 0.9,
          certaintyCode: 'E1',
          editorialNote: null,
        },
      ],
    })
  );
  assert.equal(tl.isCuratedSpecimen, false);
  assert.equal(tl.stages.length, 3);
  assert.equal(tl.stages[0].status, 'reconstructed');
});
