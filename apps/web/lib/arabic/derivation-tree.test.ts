import test from 'node:test';
import assert from 'node:assert/strict';
import { buildMorphologicalTree } from './derivation-tree';

test('buildMorphologicalTree exposes linked catalog entries without inventing derivations', () => {
  const tree = buildMorphologicalTree('ك ت ب', [
    { publicId: 'ACL-LEX-000001', lemmaText: 'كِتَاب', searchKey: 'كتاب' },
    { publicId: 'ACL-LEX-000002', lemmaText: 'كَاتِب', searchKey: 'كاتب' },
  ]);

  assert.equal(tree.rootType, 'triliteral');
  assert.equal(tree.totalNodes, 2);
  assert.equal(tree.catalogLinkedCount, 2);
  assert.equal(tree.tiers[0].nodes[0].hasCatalogEntry, true);
  assert.equal(tree.tiers[0].nodes[0].patternFormula, 'غير مصنّف صرفياً');
});

test('buildMorphologicalTree returns an empty family when there are no linked entries', () => {
  const tree = buildMorphologicalTree('د ح ر ج', []);
  assert.equal(tree.rootType, 'quadriliteral');
  assert.equal(tree.totalNodes, 0);
  assert.deepEqual(tree.tiers, []);
});
