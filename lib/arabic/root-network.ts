/**
 * Pure D3 Root Derivative Network Graph Builder
 * Transforms an Arabic root, its linked ACL editorial entries, representative
 * morphological derivatives, and semantic relations into a deterministic,
 * filterable node-link topology ready for D3 force-directed layout.
 */

import { normalizeArabic } from './normalize';
import type { CertaintyCode, EditorialStatus, EntrySummaryDTO, RelationType } from '../acl/types';

export type RootGraphNodeKind = 'root' | 'entry' | 'derivative' | 'related';

export type RootGraphEdgeKind = 'derivation_entry' | 'derivation_sample' | 'semantic_relation';

export interface RootGraphNode {
  id: string;
  kind: RootGraphNodeKind;
  label: string;
  sublabel: string | null;
  href: string | null;
  entryPublicId: string | null;
  partOfSpeech: string[];
  pattern: string | null;
  definitionAr: string | null;
  definitionEn: string | null;
  editorialStatus: EditorialStatus | null;
  certaintyCode: CertaintyCode | null;
  senseCount: number;
  degree: number;
}

export interface RootGraphEdge {
  id: string;
  source: string;
  target: string;
  kind: RootGraphEdgeKind;
  relationType: RelationType | null;
  note: string | null;
}

export interface RootRelationInput {
  id: string;
  relationType: RelationType;
  sourceEntryId: string | null;
  sourcePublicId: string | null;
  sourceLemma: string | null;
  targetEntryId: string | null;
  targetPublicId: string | null;
  targetLemma: string | null;
  note: string | null;
}

export interface BuildRootNetworkInput {
  rootDisplay: string;
  rootType: string;
  morphClass?: string | null;
  glossAr?: string | null;
  glossEn?: string | null;
  entries: EntrySummaryDTO[];
  sampleLemmas?: string[];
  relations?: RootRelationInput[];
}

export interface RootNetworkGraphData {
  rootNodeId: string;
  nodes: RootGraphNode[];
  edges: RootGraphEdge[];
  stats: {
    entryNodes: number;
    derivativeNodes: number;
    relatedNodes: number;
    semanticEdges: number;
  };
}

function normalizedLemmaKey(text: string): string {
  return normalizeArabic(text, {
    stripDiacritics: true,
    stripTatweel: true,
    normalizeAlef: true,
    normalizeYa: true,
  });
}

export function buildRootNetworkGraph(input: BuildRootNetworkInput): RootNetworkGraphData {
  const rootNodeId = `root:${input.rootDisplay}`;
  const nodes: RootGraphNode[] = [];
  const edges: RootGraphEdge[] = [];
  const nodeMap = new Map<string, RootGraphNode>();
  const entryIdToNodeId = new Map<string, string>();
  const entryLemmaKeys = new Set<string>();
  const seenSampleLabels = new Set<string>();

  const registerNode = (node: RootGraphNode) => {
    nodeMap.set(node.id, node);
    nodes.push(node);
  };

  registerNode({
    id: rootNodeId,
    kind: 'root',
    label: input.rootDisplay,
    sublabel: input.rootType === 'quadriliteral' ? 'رباعي' : 'ثلاثي',
    href: `/search?root=${encodeURIComponent(input.rootDisplay)}`,
    entryPublicId: null,
    partOfSpeech: [],
    pattern: null,
    definitionAr: input.glossAr ?? null,
    definitionEn: input.glossEn ?? null,
    editorialStatus: null,
    certaintyCode: null,
    senseCount: input.entries.length,
    degree: 0,
  });

  // 1. Add full ACL editorial entries linked to this root
  let entryNodes = 0;
  for (const entry of input.entries) {
    const nodeId = `entry:${entry.id}`;
    entryIdToNodeId.set(entry.id, nodeId);
    entryLemmaKeys.add(normalizedLemmaKey(entry.lemmaText));
    seenSampleLabels.add(entry.lemmaText.trim());
    entryNodes += 1;

    registerNode({
      id: nodeId,
      kind: 'entry',
      label: entry.lemmaText,
      sublabel: entry.primaryPattern ?? null,
      href: `/entry/${encodeURIComponent(entry.publicId)}`,
      entryPublicId: entry.publicId,
      partOfSpeech: entry.partOfSpeech,
      pattern: entry.primaryPattern,
      definitionAr: entry.primaryDefinitionAr,
      definitionEn: entry.primaryDefinitionEn,
      editorialStatus: entry.editorialStatus,
      certaintyCode: entry.certaintyCode,
      senseCount: entry.senseCount,
      degree: 0,
    });

    edges.push({
      id: `edge:${rootNodeId}->${nodeId}`,
      source: rootNodeId,
      target: nodeId,
      kind: 'derivation_entry',
      relationType: null,
      note: null,
    });
  }

  // 2. Add non-duplicate representative classical/modern derivatives from sampleLemmas
  let derivativeNodes = 0;
  for (const lemma of input.sampleLemmas ?? []) {
    const trimmed = lemma.trim();
    if (!trimmed) continue;
    const key = normalizedLemmaKey(trimmed);
    if (entryLemmaKeys.has(key) || seenSampleLabels.has(trimmed)) continue;
    seenSampleLabels.add(trimmed);

    const nodeId = `sample:${trimmed}`;
    derivativeNodes += 1;

    registerNode({
      id: nodeId,
      kind: 'derivative',
      label: trimmed,
      sublabel: null,
      href: `/search?q=${encodeURIComponent(trimmed)}`,
      entryPublicId: null,
      partOfSpeech: [],
      pattern: null,
      definitionAr: input.glossAr ? `مشتق من الجذر (${input.rootDisplay}) — ${input.glossAr}` : null,
      definitionEn: input.glossEn ? `Derived from root (${input.rootDisplay}) — ${input.glossEn}` : null,
      editorialStatus: null,
      certaintyCode: null,
      senseCount: 0,
      degree: 0,
    });

    edges.push({
      id: `edge:${rootNodeId}->${nodeId}`,
      source: rootNodeId,
      target: nodeId,
      kind: 'derivation_sample',
      relationType: null,
      note: null,
    });
  }

  // 3. Add semantic relation edges (both intra-root and cross-root neighbor entries)
  let relatedNodes = 0;
  let semanticEdges = 0;
  const seenEdgeKeys = new Set<string>();

  for (const rel of input.relations ?? []) {
    if (!rel.sourceEntryId || !rel.targetEntryId) continue;

    let srcNodeId = entryIdToNodeId.get(rel.sourceEntryId);
    if (!srcNodeId && rel.sourceLemma) {
      srcNodeId = `related:${rel.sourceEntryId}`;
      if (!nodeMap.has(srcNodeId)) {
        relatedNodes += 1;
        registerNode({
          id: srcNodeId,
          kind: 'related',
          label: rel.sourceLemma,
          sublabel: rel.sourcePublicId ?? null,
          href: rel.sourcePublicId ? `/entry/${encodeURIComponent(rel.sourcePublicId)}` : null,
          entryPublicId: rel.sourcePublicId ?? null,
          partOfSpeech: [],
          pattern: null,
          definitionAr: rel.note ?? null,
          definitionEn: null,
          editorialStatus: null,
          certaintyCode: null,
          senseCount: 0,
          degree: 0,
        });
      }
    }

    let tgtNodeId = entryIdToNodeId.get(rel.targetEntryId);
    if (!tgtNodeId && rel.targetLemma) {
      tgtNodeId = `related:${rel.targetEntryId}`;
      if (!nodeMap.has(tgtNodeId)) {
        relatedNodes += 1;
        registerNode({
          id: tgtNodeId,
          kind: 'related',
          label: rel.targetLemma,
          sublabel: rel.targetPublicId ?? null,
          href: rel.targetPublicId ? `/entry/${encodeURIComponent(rel.targetPublicId)}` : null,
          entryPublicId: rel.targetPublicId ?? null,
          partOfSpeech: [],
          pattern: null,
          definitionAr: rel.note ?? null,
          definitionEn: null,
          editorialStatus: null,
          certaintyCode: null,
          senseCount: 0,
          degree: 0,
        });
      }
    }

    if (!srcNodeId || !tgtNodeId || srcNodeId === tgtNodeId) continue;
    const dedupeKey = `${srcNodeId}|${tgtNodeId}|${rel.relationType}`;
    if (seenEdgeKeys.has(dedupeKey)) continue;
    seenEdgeKeys.add(dedupeKey);

    semanticEdges += 1;
    edges.push({
      id: `rel:${rel.id}`,
      source: srcNodeId,
      target: tgtNodeId,
      kind: 'semantic_relation',
      relationType: rel.relationType,
      note: rel.note,
    });
  }

  // Compute node degree for visual weighting
  for (const edge of edges) {
    const src = nodeMap.get(edge.source);
    const tgt = nodeMap.get(edge.target);
    if (src) src.degree += 1;
    if (tgt) tgt.degree += 1;
  }

  return {
    rootNodeId,
    nodes,
    edges,
    stats: {
      entryNodes,
      derivativeNodes,
      relatedNodes,
      semanticEdges,
    },
  };
}

export type RootNetworkFilter = 'all' | 'entries_only' | 'semantic';

export function filterRootNetworkGraph(
  graph: RootNetworkGraphData,
  filter: RootNetworkFilter
): RootNetworkGraphData {
  if (filter === 'all') return graph;

  const allowedNodeIds = new Set<string>([graph.rootNodeId]);

  if (filter === 'entries_only') {
    for (const node of graph.nodes) {
      if (node.kind === 'entry') allowedNodeIds.add(node.id);
    }
  } else if (filter === 'semantic') {
    for (const edge of graph.edges) {
      if (edge.kind === 'semantic_relation') {
        allowedNodeIds.add(edge.source);
        allowedNodeIds.add(edge.target);
      }
    }
    for (const node of graph.nodes) {
      if (node.kind === 'entry') allowedNodeIds.add(node.id);
    }
  }

  const nodes = graph.nodes.filter((n) => allowedNodeIds.has(n.id));
  const edges = graph.edges.filter(
    (e) => allowedNodeIds.has(e.source) && allowedNodeIds.has(e.target)
  );

  return {
    rootNodeId: graph.rootNodeId,
    nodes,
    edges,
    stats: {
      entryNodes: nodes.filter((n) => n.kind === 'entry').length,
      derivativeNodes: nodes.filter((n) => n.kind === 'derivative').length,
      relatedNodes: nodes.filter((n) => n.kind === 'related').length,
      semanticEdges: edges.filter((e) => e.kind === 'semantic_relation').length,
    },
  };
}
