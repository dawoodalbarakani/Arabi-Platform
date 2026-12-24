import test from 'node:test';
import assert from 'node:assert/strict';
import { buildRootNetworkGraph, filterRootNetworkGraph } from './root-network';
import type { EntrySummaryDTO } from '../acl/types';

function makeEntry(overrides: Partial<EntrySummaryDTO>): EntrySummaryDTO {
  return {
    id: 'e-1',
    publicId: 'ACL-LEX-000001',
    entryType: 'word',
    lemmaText: 'كِتاب',
    searchKey: 'كتاب',
    partOfSpeech: ['noun'],
    roots: ['ك ت ب'],
    primaryPattern: 'فِعال',
    primaryDefinitionAr: 'مجموعة من الأوراق المكتوبة أو المطبوعة.',
    primaryDefinitionEn: 'A bound collection of written or printed pages.',
    editorialStatus: 'published',
    certaintyCode: 'E1',
    domains: [],
    regions: [],
    registers: [],
    senseCount: 2,
    formCount: 3,
    attestationCount: 1,
    versionNo: 1,
    isDemo: false,
    updatedAt: '2026-01-01T00:00:00Z',
    ...overrides,
  };
}

test('buildRootNetworkGraph connects root, deduplicated entries, sample derivatives, and cross-root semantic relations', () => {
  const entries: EntrySummaryDTO[] = [
    makeEntry({ id: 'e-1', publicId: 'ACL-LEX-000001', lemmaText: 'كِتاب', primaryPattern: 'فِعال' }),
    makeEntry({ id: 'e-2', publicId: 'ACL-LEX-000002', lemmaText: 'كَتَبَ', partOfSpeech: ['verb'], primaryPattern: 'فَعَلَ' }),
    makeEntry({ id: 'e-6', publicId: 'ACL-LEX-000006', lemmaText: 'كاتِب', primaryPattern: 'فاعِل' }),
  ];

  const graph = buildRootNetworkGraph({
    rootDisplay: 'ك ت ب',
    rootType: 'consonantal',
    glossAr: 'الجمع والتدوين',
    glossEn: 'writing, book',
    entries,
    // كِتَاب and كَاتِب match e-1 and e-6 after diacritic/alef normalization; مَكْتَب and كِتَابَة are unique samples
    sampleLemmas: ['كِتَاب', 'كَاتِب', 'مَكْتَب', 'كِتَابَة'],
    relations: [
      {
        id: 'rel-1',
        relationType: 'derived_from',
        sourceEntryId: 'e-1',
        sourcePublicId: 'ACL-LEX-000001',
        sourceLemma: 'كِتاب',
        targetEntryId: 'e-2',
        targetPublicId: 'ACL-LEX-000002',
        targetLemma: 'كَتَبَ',
        note: null,
      },
      {
        id: 'rel-2',
        relationType: 'hyponym',
        sourceEntryId: 'e-9',
        sourcePublicId: 'ACL-LEX-000009',
        sourceLemma: 'مُعْجَم',
        targetEntryId: 'e-1',
        targetPublicId: 'ACL-LEX-000001',
        targetLemma: 'كِتاب',
        note: null,
      },
    ],
  });

  // 1 root + 3 entries + 2 non-duplicate sample derivatives + 1 cross-root related entry = 7 nodes
  assert.equal(graph.nodes.length, 7);
  assert.equal(graph.stats.entryNodes, 3);
  assert.equal(graph.stats.derivativeNodes, 2);
  assert.equal(graph.stats.relatedNodes, 1);
  assert.equal(graph.stats.semanticEdges, 2);
  // 5 radial derivation edges + 2 semantic edges = 7 edges
  assert.equal(graph.edges.length, 7);

  const rootNode = graph.nodes.find((n) => n.id === graph.rootNodeId);
  assert.ok(rootNode);
  assert.equal(rootNode.degree, 5);
});

test('filterRootNetworkGraph isolates editorial entries cleanly', () => {
  const graph = buildRootNetworkGraph({
    rootDisplay: 'ت ر ج م',
    rootType: 'quadriliteral',
    glossAr: 'النقل والترجمة',
    glossEn: 'translation',
    entries: [
      makeEntry({ id: 'e-50', publicId: 'ACL-LEX-000050', lemmaText: 'تَرْجَمَة', roots: ['ت ر ج م'] }),
    ],
    sampleLemmas: ['تَرْجَمَة', 'مُتَرْجِم', 'مُتَرْجَم'],
    relations: [],
  });

  assert.equal(graph.nodes.length, 4); // 1 root + 1 entry + 2 derivatives

  const entriesOnly = filterRootNetworkGraph(graph, 'entries_only');
  assert.equal(entriesOnly.nodes.length, 2); // root + entry
  assert.equal(entriesOnly.edges.length, 1);
  assert.equal(entriesOnly.stats.derivativeNodes, 0);
});
