import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CLASSICAL_CITATIONS_CORPUS,
  searchConcordance,
  getCitationsByRoot,
  getCitationsByEntryPublicId,
  formatAcademicCitation,
  getConcordanceStats,
} from './concordance';

test('concordance corpus contains verified foundational citations', () => {
  assert.ok(CLASSICAL_CITATIONS_CORPUS.length >= 10);
  const stats = getConcordanceStats();
  assert.ok(stats.uniqueRoots >= 5);
  assert.ok(stats.uniqueWorks >= 5);
  assert.ok(stats.poeticVerses >= 3);
});

test('searchConcordance filters by query and roots correctly', () => {
  const res = searchConcordance({ query: 'الصحف' });
  assert.ok(res.total >= 1);
  assert.ok(res.items.some((c) => c.poetOrAttributed === 'المتلمس الضبعي'));

  const byRoot = searchConcordance({ root: 'ك ت ب' });
  assert.ok(byRoot.total >= 3);
  assert.ok(byRoot.items.every((c) => c.root === 'ك ت ب'));
});

test('searchConcordance filters by work and era correctly', () => {
  const lisanRes = searchConcordance({ work: 'lisan_al_arab' });
  assert.ok(lisanRes.total >= 3);
  assert.ok(lisanRes.items.every((c) => c.work === 'lisan_al_arab'));

  const jahiliRes = searchConcordance({ era: 'pre_islamic' });
  assert.ok(jahiliRes.total >= 3);
  assert.ok(jahiliRes.items.every((c) => c.era === 'pre_islamic'));
});

test('getCitationsByEntryPublicId retrieves all linked citations for ACL entries', () => {
  const entry001 = getCitationsByEntryPublicId('ACL-LEX-000001');
  assert.ok(entry001.length >= 4);

  const entry017 = getCitationsByEntryPublicId('ACL-LEX-000017');
  assert.ok(entry017.length >= 3);
  assert.ok(entry017.some((c) => c.matchedExcerpt.includes('لَسِحْراً')));
});

test('formatAcademicCitation renders traditional, APA, and Chicago formats accurately', () => {
  const sample = CLASSICAL_CITATIONS_CORPUS[0];
  const traditional = formatAcademicCitation(sample, 'traditional');
  assert.ok(traditional.includes(sample.authorAr));
  assert.ok(traditional.includes(sample.workTitleAr));

  const apa = formatAcademicCitation(sample, 'apa');
  assert.ok(apa.includes('(395 هـ)'));
  assert.ok(apa.includes('ACL v1.0'));

  const chicago = formatAcademicCitation(sample, 'chicago');
  assert.ok(chicago.includes(sample.id));
});
