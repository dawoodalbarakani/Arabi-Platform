import assert from 'node:assert/strict';
import test from 'node:test';
import { buildPronunciationPlan } from './pronunciation.ts';

test('segments vocalized كتاب into phonetic syllables with long ā vowel', () => {
  const plan = buildPronunciationPlan('كِتَاب', 'classical');
  assert.ok(plan.segments.length >= 2, 'should produce at least 2 phonetic segments');
  assert.equal(plan.segments[0].vowel.code, 'kasra');
  assert.equal(plan.segments[0].weight, 'short');
  assert.equal(plan.segments[1].vowel.code, 'long_a');
  assert.ok(plan.longCount + plan.overlongCount >= 1);
  assert.match(plan.ipaCombined, /aː/);
  assert.ok(plan.totalDurationMs > 0);
});

test('marks geminated shadda on كَتَّبَ with doubled articulation', () => {
  const plan = buildPronunciationPlan('كَتَّبَ', 'classical');
  const geminated = plan.segments.find((s) => s.hasShadda);
  assert.ok(geminated, 'should detect shadda gemination');
  assert.equal(geminated.weight, 'long');
  assert.match(geminated.ipa, /tt/);
});

test('handles unvocalized emphatic Arabic consonants and makhraj metadata', () => {
  const plan = buildPronunciationPlan('قَهْوَة', 'syllable');
  assert.equal(plan.segments[0].makhraj.isGuttural, true);
  assert.equal(plan.segments[0].makhraj.isEmphatic, true);
  assert.equal(plan.style, 'syllable');
  assert.ok(plan.segments[0].pauseAfterMs >= 180);
});

test('classical recitation timing is slower than standard pacing', () => {
  const classical = buildPronunciationPlan('حِكْمَة', 'classical');
  const standard = buildPronunciationPlan('حِكْمَة', 'standard');
  assert.ok(classical.totalDurationMs > standard.totalDurationMs);
});
