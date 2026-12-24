import test from 'node:test';
import assert from 'node:assert/strict';
import { classifyArabicRoot, canonicalFirstLetter } from './root-classifier.ts';
import { VERIFIED_ARABIC_ROOTS } from './roots-database.ts';
import { ARABIC_ALPHABET, normalizeArabicRoot } from './normalize.ts';

test('classifyArabicRoot identifies all classical sarf categories accurately', () => {
  assert.equal(classifyArabicRoot('ك ت ب').morphClass, 'sound');
  assert.equal(classifyArabicRoot('أ خ ذ').morphClass, 'hamzated');
  assert.equal(classifyArabicRoot('س أ ل').morphClass, 'hamzated');
  assert.equal(classifyArabicRoot('ق ر أ').morphClass, 'hamzated');
  assert.equal(classifyArabicRoot('م د د').morphClass, 'geminate');
  assert.equal(classifyArabicRoot('و ع د').morphClass, 'assimilated');
  assert.equal(classifyArabicRoot('ي س ر').morphClass, 'assimilated');
  assert.equal(classifyArabicRoot('ق و ل').morphClass, 'hollow');
  assert.equal(classifyArabicRoot('ب ي ع').morphClass, 'hollow');
  assert.equal(classifyArabicRoot('د ع و').morphClass, 'defective');
  assert.equal(classifyArabicRoot('ر م ي').morphClass, 'defective');
  assert.equal(classifyArabicRoot('و ق ي').morphClass, 'doubly_weak_sep');
  assert.equal(classifyArabicRoot('ح ي ي').morphClass, 'doubly_weak_adj');
  assert.equal(classifyArabicRoot('ت ر ج م').morphClass, 'quadriliteral');
  assert.equal(classifyArabicRoot('ز ل ز ل').rootType, 'quadriliteral');
});

test('canonicalFirstLetter maps hamza and alif variants to أ', () => {
  assert.equal(canonicalFirstLetter('أ'), 'أ');
  assert.equal(canonicalFirstLetter('إ'), 'أ');
  assert.equal(canonicalFirstLetter('آ'), 'أ');
  assert.equal(canonicalFirstLetter('ا'), 'أ');
  assert.equal(canonicalFirstLetter('ك'), 'ك');
});

test('VERIFIED_ARABIC_ROOTS covers all 28 Arabic letters without duplicates', () => {
  assert.ok(
    VERIFIED_ARABIC_ROOTS.length >= 600,
    `Expected at least 600 authentic Arabic roots, got ${VERIFIED_ARABIC_ROOTS.length}`
  );

  const seenKeys = new Set<string>();
  const coveredLetters = new Set<string>();
  let quadCount = 0;

  for (const [rootText, glossAr, glossEn, sampleCsv] of VERIFIED_ARABIC_ROOTS) {
    const norm = normalizeArabicRoot(rootText);
    assert.ok(norm.compact.length >= 3, `Invalid short root: ${rootText}`);
    assert.ok(!seenKeys.has(norm.compact), `Duplicate root detected: ${rootText} (${norm.compact})`);
    seenKeys.add(norm.compact);

    const cls = classifyArabicRoot(rootText);
    coveredLetters.add(cls.firstLetter);
    if (cls.morphClass === 'quadriliteral') quadCount += 1;

    assert.ok(glossAr.trim().length > 0, `Missing Arabic gloss for ${rootText}`);
    assert.ok(glossEn.trim().length > 0, `Missing English gloss for ${rootText}`);
    assert.ok(sampleCsv.trim().length > 0, `Missing sample lemmas for ${rootText}`);
  }

  for (const letter of ARABIC_ALPHABET) {
    assert.ok(coveredLetters.has(letter), `Missing coverage for Arabic letter: ${letter}`);
  }
  assert.ok(quadCount >= 30, `Expected at least 30 quadrilateral roots, got ${quadCount}`);
});
