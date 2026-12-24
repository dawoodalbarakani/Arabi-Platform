import test from 'node:test';
import assert from 'node:assert/strict';
import { buildEntryCitations, getCitationFilename } from './citations.ts';
import type { EntryDetailDTO } from './types.ts';

const sampleEntry: EntryDetailDTO = {
  id: 'e-1',
  publicId: 'ACL-LEX-000012',
  entryType: 'word',
  languageCode: 'ar',
  scriptCode: 'Arab',
  editorialStatus: 'under_arbitration',
  partOfSpeech: ['noun'],
  isDemo: false,
  versionNo: 2,
  createdAt: '2025-02-01T00:00:00.000Z',
  updatedAt: '2026-04-12T10:30:00.000Z',
  createdBy: null,
  updatedBy: null,
  approvedBy: null,
  extensions: {},
  lemma: {
    textOriginal: 'قَهْوَة',
    searchKey: 'قهوة',
    searchKeyExtended: 'قهوه',
    displayDiacritics: true,
    transliteration: 'qahwa',
  },
  roots: [
    {
      rootId: 'r-1',
      publicId: 'ACL-ROOT-000010',
      rootText: 'ق ه و',
      searchKey: 'قهو',
      rootType: 'consonantal',
      relationType: 'primary',
      confidence: 0.7,
      certaintyCode: 'E4',
      editorialNote: null,
    },
  ],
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
};

test('buildEntryCitations formats BibTeX, APA 7, and Chicago 17 deterministically', () => {
  const bundle = buildEntryCitations(sampleEntry, {
    baseUrl: 'https://acl.example.org/',
    accessedDate: new Date('2026-12-24T00:00:00Z'),
  });

  assert.equal(bundle.citeKey, 'acl2026_acllex000012');
  assert.equal(bundle.year, 2026);
  assert.equal(bundle.accessedIso, '2026-12-24');
  assert.equal(bundle.entryUrl, 'https://acl.example.org/entry/ACL-LEX-000012');

  assert.match(bundle.bibtex, /^@inreference\{acl2026_acllex000012,/);
  assert.match(bundle.bibtex, /قَهْوَة \(qahwa\)/);
  assert.match(bundle.bibtex, /Root: ق ه و/);
  assert.match(bundle.bibtex, /urldate\s+=\s+\{2026-12-24\}/);

  assert.match(bundle.apa, /Arabic Comprehensive Lexicon Editorial Council\. \(2026\)\./);
  assert.match(bundle.apa, /\[ACL-LEX-000012, Version 2\]/);
  assert.match(bundle.apa, /Retrieved December 24, 2026/);

  assert.match(bundle.chicago, /"قَهْوَة \(qahwa\)\."/);
  assert.match(bundle.chicago, /Accessed December 24, 2026\./);

  assert.match(bundle.ris, /^TY  - DICT/m);
  assert.match(bundle.ris, /^TI  - قَهْوَة \(qahwa\)/m);
  assert.match(bundle.ris, /^PY  - 2026/m);
  assert.match(bundle.ris, /^ER  - /m);
});

test('getCitationFilename maps BibTeX to .bib, RIS to .ris, and prose styles to .txt', () => {
  assert.equal(getCitationFilename(sampleEntry, 'bibtex'), 'ACL-LEX-000012-bibtex.bib');
  assert.equal(getCitationFilename(sampleEntry, 'apa'), 'ACL-LEX-000012-apa.txt');
  assert.equal(getCitationFilename(sampleEntry, 'chicago'), 'ACL-LEX-000012-chicago.txt');
  assert.equal(getCitationFilename(sampleEntry, 'ris'), 'ACL-LEX-000012-ris.ris');
});
