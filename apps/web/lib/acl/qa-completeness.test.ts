import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluateEntryCompleteness } from './qa-completeness';

test('evaluateEntryCompleteness scores a complete entry as publication_grade', () => {
  const report = evaluateEntryCompleteness({
    lemmaText: 'بَيَان',
    transliteration: 'bayān',
    partOfSpeech: ['noun'],
    rootText: 'ب ي ن',
    rootCertainty: 'E1',
    patternText: 'فَعَال',
    pronunciationCount: 1,
    formCount: 2,
    senses: [
      {
        definitionAr: 'الكلام الفصيح المُفصِح عمّا في النفس.',
        definitionEn: 'Eloquent, lucid expression.',
        usageNote: 'شائع في البلاغة.',
        exampleCount: 1,
        attestationCount: 1,
        domainCount: 2,
      },
    ],
    etymology: {
      classification: 'inherited_arabic',
      certaintyCode: 'E1',
      explanation: 'مشتق من الجذر السامي المشترك الدال على الانكشاف والوضوح.',
    },
    sourceCount: 2,
    relationCount: 1,
  });

  assert.equal(report.score, 100);
  assert.equal(report.readyForReview, true);
  assert.equal(report.readyForPublication, true);
  assert.equal(report.tier, 'publication_grade');
  assert.equal(report.requiredPassed, report.requiredTotal);
});

test('evaluateEntryCompleteness identifies missing required checks on minimal draft', () => {
  const report = evaluateEntryCompleteness({
    lemmaText: 'قلم',
    transliteration: null,
    partOfSpeech: ['noun'],
    rootText: null,
    rootCertainty: null,
    patternText: null,
    pronunciationCount: 0,
    formCount: 0,
    senses: [
      {
        definitionAr: 'أداة للكتابة.',
        definitionEn: null,
        usageNote: null,
        exampleCount: 0,
        attestationCount: 0,
        domainCount: 0,
      },
    ],
    etymology: null,
    sourceCount: 0,
    relationCount: 0,
  });

  assert.equal(report.readyForReview, false);
  assert.equal(report.readyForPublication, false);
  assert.equal(report.tier, 'incomplete');
  const failedRequired = report.checks
    .filter((c) => c.severity === 'required' && !c.passed)
    .map((c) => c.id);
  assert.ok(failedRequired.includes('headword_vocalized'));
  assert.ok(failedRequired.includes('morphology_root_pattern'));
  assert.ok(failedRequired.includes('etymology_certainty'));
  assert.ok(failedRequired.includes('reference_sources'));
});
