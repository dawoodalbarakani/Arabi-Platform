import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildArabicSearchKeys,
  normalizeArabic,
  normalizeArabicRoot,
  buildFtsPrefixQuery,
  getArabicIndexLetter,
  editDistance,
} from './normalize';

test('preserves original Arabic text untouched while generating search keys', () => {
  const source = 'كِتَـابٌ';
  const keys = buildArabicSearchKeys(source);
  assert.equal(keys.original, 'كِتَـابٌ');
  assert.equal(keys.conservative, 'كتاب');
  assert.equal(keys.extended, 'كتاب');
});

test('conservative normalization does not conflate hamza or ta marbuta', () => {
  const keys1 = buildArabicSearchKeys('أَمْر');
  assert.equal(keys1.conservative, 'أمر');
  assert.equal(keys1.extended, 'امر');

  const keys2 = buildArabicSearchKeys('مَدْرَسَة');
  assert.equal(keys2.conservative, 'مدرسة');
  assert.equal(keys2.extended, 'مدرسه');
});

test('extended normalization unifies alef, ya, hamza, and ta marbuta for fuzzy lookup', () => {
  assert.equal(
    normalizeArabic('إِيش', { normalizeAlef: true, stripDiacritics: true }),
    'ايش'
  );
  assert.equal(
    normalizeArabic('مُسْتَشْفَى', {
      stripDiacritics: true,
      normalizeYa: true,
    }),
    'مستشفي'
  );
});

test('normalizes Arabic roots consistently across input styles', () => {
  const r1 = normalizeArabicRoot('ك-ت-ب');
  const r2 = normalizeArabicRoot('كتب');
  const r3 = normalizeArabicRoot('كُ تَ بِ');
  assert.equal(r1.display, 'ك ت ب');
  assert.equal(r1.compact, 'كتب');
  assert.equal(r1.rootType, 'consonantal');
  assert.deepEqual(r1, r2);
  assert.deepEqual(r2, r3);

  const quad = normalizeArabicRoot('ترجم');
  assert.equal(quad.rootType, 'quadriliteral');
  assert.equal(quad.display, 'ت ر ج م');
});

test('computes alphabetical index letter and safe FTS5 prefix queries', () => {
  assert.equal(getArabicIndexLetter('إِيش'), 'أ');
  assert.equal(getArabicIndexLetter('عَيْن'), 'ع');
  assert.equal(buildFtsPrefixQuery('كتاب "النحو"*'), '"كتاب"* AND "النحو"*');
  assert.equal(buildFtsPrefixQuery('   '), '');
});

test('edit distance supports fuzzy fallback ranking', () => {
  assert.equal(editDistance('كتاب', 'كتاب'), 0);
  assert.equal(editDistance('كاتب', 'كتاب'), 2);
  assert.equal(editDistance('عين', 'غين'), 1);
});
