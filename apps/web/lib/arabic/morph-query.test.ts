import test from 'node:test';
import assert from 'node:assert/strict';
import { analyzeArabicMorphQuery } from './morph-query';

test('analyzeArabicMorphQuery recognizes explicit spaced root notation', () => {
  const res = analyzeArabicMorphQuery('ب ي ن');
  assert.equal(res.isExplicitRoot, true);
  assert.equal(res.explicitRootCompact, 'بين');
  assert.deepEqual(res.candidateRoots, ['بين']);
});

test('analyzeArabicMorphQuery extracts triliteral root candidates from derived words', () => {
  const library = analyzeArabicMorphQuery('المكتبة');
  assert.equal(library.isExplicitRoot, false);
  assert.ok(library.candidateRoots.includes('كتب'), `Expected كتب in ${library.candidateRoots.join(',')}`);

  const bayan = analyzeArabicMorphQuery('بَيَان');
  assert.ok(bayan.candidateRoots.includes('بين'), `Expected بين in ${bayan.candidateRoots.join(',')}`);

  const istiktab = analyzeArabicMorphQuery('استكتاب');
  assert.ok(istiktab.candidateRoots.includes('كتب'), `Expected كتب in ${istiktab.candidateRoots.join(',')}`);
});
