'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import * as d3 from 'd3';
import {
  ArrowUpLeft,
  ArrowUpRight,
  GitBranch,
  Maximize2,
  Network,
  RefreshCw,
  Tag,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useApp } from '@/components/providers/app-providers';
import { Button } from '@/components/ui/button';
import {
  CERTAINTY_LABELS,
  EDITORIAL_STATUS_LABELS,
  POS_LABELS,
  RELATION_LABELS,
} from '@/lib/acl/constants';
import {
  filterRootNetworkGraph,
  type RootGraphEdge,
  type RootGraphNode,
  type RootGraphNodeKind,
  type RootNetworkFilter,
  type RootNetworkGraphData,
} from '@/lib/arabic/root-network';
import { cn } from '@/lib/utils';

type SimNode = RootGraphNode & d3.SimulationNodeDatum;
type SimLink = Omit<RootGraphEdge, 'source' | 'target'> &
  d3.SimulationLinkDatum<SimNode> & {
    source: string | SimNode;
    target: string | SimNode;
  };

interface GraphPalette {
  bgDots: string;
  rootFill: string;
  rootStroke: string;
  rootText: string;
  entryFill: string;
  entryStroke: string;
  entryText: string;
  derivFill: string;
  derivStroke: string;
  derivText: string;
  relatedFill: string;
  relatedStroke: string;
  relatedText: string;
  edgeRoot: string;
  edgeSample: string;
  edgeSemantic: string;
  halo: string;
  mutedText: string;
  selectRing: string;
}

function getPalette(isDark: boolean): GraphPalette {
  if (isDark) {
    return {
      bgDots: 'rgba(210, 166, 96, 0.14)',
      rootFill: '#1e354d',
      rootStroke: '#d2a660',
      rootText: '#faf6ee',
      entryFill: '#182432',
      entryStroke: '#7da9d4',
      entryText: '#f0e9db',
      derivFill: '#1b1d22',
      derivStroke: '#a89c8a',
      derivText: '#e5dccb',
      relatedFill: '#291a19',
      relatedStroke: '#df7b71',
      relatedText: '#f5dedb',
      edgeRoot: '#587898',
      edgeSample: '#554d42',
      edgeSemantic: '#df7b71',
      halo: '#151a20',
      mutedText: '#a89c8a',
      selectRing: '#d2a660',
    };
  }
  return {
    bgDots: 'rgba(135, 91, 33, 0.13)',
    rootFill: '#16324c',
    rootStroke: '#875b21',
    rootText: '#faf6ee',
    entryFill: '#fffdfa',
    entryStroke: '#16324c',
    entryText: '#1c1611',
    derivFill: '#faf6ee',
    derivStroke: '#875b21',
    derivText: '#3d332a',
    relatedFill: '#fdf5f4',
    relatedStroke: '#8d2c26',
    relatedText: '#1c1611',
    edgeRoot: '#6c859d',
    edgeSample: '#bfa98a',
    edgeSemantic: '#8d2c26',
    halo: '#fffdfa',
    mutedText: '#5c5043',
    selectRing: '#875b21',
  };
}

function getKindMeta(kind: RootGraphNodeKind, locale: 'ar' | 'en') {
  switch (kind) {
    case 'root':
      return {
        label: locale === 'ar' ? 'الجذر الصرفي المحوري' : 'Root Hub',
        dotClass: 'bg-primary border-bronze',
      };
    case 'entry':
      return {
        label: locale === 'ar' ? 'مدخل معجمي محرَّر' : 'ACL Editorial Entry',
        dotClass: 'bg-card border-primary',
      };
    case 'derivative':
      return {
        label: locale === 'ar' ? 'مشتق معجمي شائع' : 'Representative Derivative',
        dotClass: 'bg-surface-elevated border-bronze',
      };
    case 'related':
      return {
        label: locale === 'ar' ? 'مدخل مرتبط دلالياً' : 'Semantic Neighbor',
        dotClass: 'bg-card border-destructive',
      };
  }
}

export function RootNetworkGraph({ graph }: { graph: RootNetworkGraphData }) {
  const { locale, dir, theme } = useApp();
  const [filter, setFilter] = useState<RootNetworkFilter>('all');
  const [showPatterns, setShowPatterns] = useState(true);
  const [selectedNodeId, setSelectedNodeId] = useState<string>(graph.rootNodeId);
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);
  const [layoutSeed, setLayoutSeed] = useState(0);

  const svgRef = useRef<SVGSVGElement | null>(null);
  const zoomRef = useRef<d3.ZoomBehavior<SVGSVGElement, unknown> | null>(null);
  const svgSelectionRef = useRef<d3.Selection<SVGSVGElement, unknown, null, undefined> | null>(
    null
  );
  const nodeGroupRef = useRef<d3.Selection<SVGGElement, SimNode, SVGGElement, unknown> | null>(
    null
  );
  const linkGroupRef = useRef<d3.Selection<SVGLineElement, SimLink, SVGGElement, unknown> | null>(
    null
  );

  const isDark = theme === 'dark';
  const palette = useMemo(() => getPalette(isDark), [isDark]);
  const OpenIcon = dir === 'rtl' ? ArrowUpLeft : ArrowUpRight;

  const filteredGraph = useMemo(
    () => filterRootNetworkGraph(graph, filter),
    [graph, filter]
  );

  const activeNodeId = useMemo(() => {
    const exists = filteredGraph.nodes.some((n) => n.id === selectedNodeId);
    return exists ? selectedNodeId : filteredGraph.rootNodeId;
  }, [filteredGraph, selectedNodeId]);

  const activeNode = useMemo(
    () =>
      filteredGraph.nodes.find((n) => n.id === activeNodeId) ?? filteredGraph.nodes[0],
    [filteredGraph.nodes, activeNodeId]
  );

  const activeConnections = useMemo(() => {
    if (!activeNode) return [];
    const nodeById = new Map(filteredGraph.nodes.map((n) => [n.id, n]));
    return filteredGraph.edges
      .filter((e) => e.source === activeNode.id || e.target === activeNode.id)
      .map((edge) => {
        const isSource = edge.source === activeNode.id;
        const otherId = isSource ? edge.target : edge.source;
        const other = nodeById.get(otherId);
        let relationLabel =
          locale === 'ar' ? 'اشتقاق جذري' : 'Root derivation';
        if (edge.kind === 'semantic_relation' && edge.relationType) {
          relationLabel = RELATION_LABELS[edge.relationType]?.[locale] ?? edge.relationType;
        } else if (edge.kind === 'derivation_sample') {
          relationLabel = locale === 'ar' ? 'مشتق تمثيلي' : 'Representative derivative';
        }
        return {
          edgeId: edge.id,
          other,
          relationLabel,
          kind: edge.kind,
        };
      })
      .filter((c): c is { edgeId: string; other: RootGraphNode; relationLabel: string; kind: RootGraphEdge['kind'] } => Boolean(c.other));
  }, [activeNode, filteredGraph, locale]);

  // Build & run D3 force-directed simulation
  useEffect(() => {
    const svgEl = svgRef.current;
    if (!svgEl) return;

    const width = 760;
    const height = 470;
    const cx = width / 2;
    const cy = height / 2;

    const svg = d3.select(svgEl);
    svg.selectAll('*').remove();
    svgSelectionRef.current = svg;

    // Cloned mutable arrays for D3 force simulation
    const entryCount = Math.max(1, filteredGraph.nodes.filter((n) => n.kind === 'entry').length);
    const derivCount = Math.max(
      1,
      filteredGraph.nodes.filter((n) => n.kind === 'derivative').length
    );
    let entryIdx = 0;
    let derivIdx = 0;
    let relatedIdx = 0;

    const simNodes: SimNode[] = filteredGraph.nodes.map((node) => {
      if (node.kind === 'root') {
        return { ...node, x: cx, y: cy, fx: cx, fy: cy };
      }
      if (node.kind === 'entry') {
        const angle = (entryIdx / entryCount) * Math.PI * 2 - Math.PI / 2;
        entryIdx += 1;
        return {
          ...node,
          x: cx + Math.cos(angle) * 145,
          y: cy + Math.sin(angle) * 145,
        };
      }
      if (node.kind === 'derivative') {
        const angle = (derivIdx / derivCount) * Math.PI * 2 + Math.PI / 6;
        derivIdx += 1;
        return {
          ...node,
          x: cx + Math.cos(angle) * 205,
          y: cy + Math.sin(angle) * 205,
        };
      }
      const angle = relatedIdx * 1.4 - Math.PI / 3;
      relatedIdx += 1;
      return {
        ...node,
        x: cx + Math.cos(angle) * 235,
        y: cy + Math.sin(angle) * 215,
      };
    });

    const simLinks: SimLink[] = filteredGraph.edges.map((e) => ({ ...e }));

    // SVG Definitions: arrowhead marker & parchment dot background
    const defs = svg.append('defs');

    defs
      .append('pattern')
      .attr('id', 'acl-graph-dots')
      .attr('width', 22)
      .attr('height', 22)
      .attr('patternUnits', 'userSpaceOnUse')
      .append('circle')
      .attr('cx', 11)
      .attr('cy', 11)
      .attr('r', 0.9)
      .attr('fill', palette.bgDots);

    svg.style(
      'font-family',
      'var(--font-ibm-plex-sans-arabic), "IBM Plex Sans Arabic", sans-serif'
    );

    defs
      .append('marker')
      .attr('id', 'acl-arrow-semantic')
      .attr('viewBox', '0 -4 8 8')
      .attr('refX', 7)
      .attr('refY', 0)
      .attr('markerWidth', 6)
      .attr('markerHeight', 6)
      .attr('orient', 'auto')
      .append('path')
      .attr('d', 'M0,-4L8,0L0,4')
      .attr('fill', palette.edgeSemantic);

    svg
      .append('rect')
      .attr('width', width)
      .attr('height', height)
      .attr('fill', 'url(#acl-graph-dots)');

    const viewport = svg.append('g').attr('class', 'acl-graph-viewport');

    // Subtle concentric orbital guide rings centered on root hub
    const guideGroup = viewport.append('g').attr('pointer-events', 'none');
    [145, 210].forEach((r) => {
      guideGroup
        .append('circle')
        .attr('cx', cx)
        .attr('cy', cy)
        .attr('r', r)
        .attr('fill', 'none')
        .attr('stroke', palette.edgeSample)
        .attr('stroke-opacity', 0.22)
        .attr('stroke-dasharray', '3 5')
        .attr('stroke-width', 1);
    });

    const zoomBehavior = d3
      .zoom<SVGSVGElement, unknown>()
      .scaleExtent([0.45, 2.6])
      .on('zoom', (event) => {
        viewport.attr('transform', event.transform.toString());
      });

    svg.call(zoomBehavior);
    zoomRef.current = zoomBehavior;

    const linksLayer = viewport.append('g').attr('class', 'acl-graph-links');
    const linkLabelsLayer = viewport.append('g').attr('class', 'acl-graph-link-labels');
    const nodesLayer = viewport.append('g').attr('class', 'acl-graph-nodes');

    const linkSel = linksLayer
      .selectAll<SVGLineElement, SimLink>('line')
      .data(simLinks, (d) => d.id)
      .join('line')
      .attr('stroke', (d) => {
        if (d.kind === 'semantic_relation') return palette.edgeSemantic;
        if (d.kind === 'derivation_entry') return palette.edgeRoot;
        return palette.edgeSample;
      })
      .attr('stroke-width', (d) =>
        d.kind === 'semantic_relation' ? 2 : d.kind === 'derivation_entry' ? 1.8 : 1.35
      )
      .attr('stroke-dasharray', (d) => {
        if (d.kind === 'semantic_relation') return '5 3';
        if (d.kind === 'derivation_sample') return '2.5 3';
        return null;
      })
      .attr('marker-end', (d) =>
        d.kind === 'semantic_relation' ? 'url(#acl-arrow-semantic)' : null
      )
      .attr('stroke-opacity', 0.82);

    linkGroupRef.current = linkSel;

    const linkLabelSel = linkLabelsLayer
      .selectAll<SVGTextElement, SimLink>('text')
      .data(simLinks.filter((l) => l.kind === 'semantic_relation' && Boolean(l.relationType)))
      .join('text')
      .attr('text-anchor', 'middle')
      .attr('dy', -5)
      .attr('font-size', 10)
      .attr('font-weight', 600)
      .attr('fill', palette.edgeSemantic)
      .attr('stroke', palette.halo)
      .attr('stroke-width', 3)
      .attr('paint-order', 'stroke')
      .style('pointer-events', 'none')
      .text((d) =>
        d.relationType ? RELATION_LABELS[d.relationType]?.[locale] ?? d.relationType : ''
      );

    const nodeRadius = (d: SimNode) => {
      if (d.kind === 'root') return 40;
      if (d.kind === 'entry') return 28;
      if (d.kind === 'related') return 23;
      return 21;
    };

    const nodeSel = nodesLayer
      .selectAll<SVGGElement, SimNode>('g')
      .data(simNodes, (d) => d.id)
      .join('g')
      .style('cursor', 'grab')
      .attr('tabindex', 0)
      .attr('role', 'button')
      .attr('aria-label', (d) => d.label);

    nodeGroupRef.current = nodeSel;

    // Outer double-rule ring for root hub
    nodeSel
      .filter((d) => d.kind === 'root')
      .append('circle')
      .attr('r', 47)
      .attr('fill', 'none')
      .attr('stroke', palette.rootStroke)
      .attr('stroke-width', 1.25)
      .attr('stroke-dasharray', '4 3')
      .attr('opacity', 0.85);

    // Selection indicator ring (toggled dynamically in highlight effect)
    nodeSel
      .append('circle')
      .attr('class', 'acl-node-select-ring')
      .attr('r', (d) => nodeRadius(d) + 6)
      .attr('fill', 'none')
      .attr('stroke', palette.selectRing)
      .attr('stroke-width', 2)
      .attr('opacity', 0);

    // Main node circle
    nodeSel
      .append('circle')
      .attr('r', nodeRadius)
      .attr('fill', (d) => {
        if (d.kind === 'root') return palette.rootFill;
        if (d.kind === 'entry') return palette.entryFill;
        if (d.kind === 'related') return palette.relatedFill;
        return palette.derivFill;
      })
      .attr('stroke', (d) => {
        if (d.kind === 'root') return palette.rootStroke;
        if (d.kind === 'entry') return palette.entryStroke;
        if (d.kind === 'related') return palette.relatedStroke;
        return palette.derivStroke;
      })
      .attr('stroke-width', (d) => (d.kind === 'root' ? 2.5 : d.kind === 'entry' ? 2.2 : 1.6))
      .attr('stroke-dasharray', (d) => (d.kind === 'derivative' ? '4 2.5' : null));

    // Primary Arabic label inside/beside node
    nodeSel
      .append('text')
      .attr('text-anchor', 'middle')
      .attr('dominant-baseline', 'central')
      .attr('y', (d) => (d.kind === 'root' ? -4 : 0))
      .attr('font-size', (d) => (d.kind === 'root' ? 17 : d.kind === 'entry' ? 14.5 : 13))
      .attr('font-weight', (d) => (d.kind === 'root' || d.kind === 'entry' ? 700 : 600))
      .attr('fill', (d) => {
        if (d.kind === 'root') return palette.rootText;
        if (d.kind === 'entry') return palette.entryText;
        if (d.kind === 'related') return palette.relatedText;
        return palette.derivText;
      })
      .text((d) => d.label);

    // Pattern / sublabel badge directly beneath non-sample nodes
    if (showPatterns) {
      nodeSel
        .filter((d) => Boolean(d.sublabel))
        .append('text')
        .attr('text-anchor', 'middle')
        .attr('y', (d) => (d.kind === 'root' ? 16 : nodeRadius(d) + 14))
        .attr('font-size', (d) => (d.kind === 'root' ? 10.5 : 10.5))
        .attr('font-weight', 500)
        .attr('fill', (d) => (d.kind === 'root' ? palette.rootText : palette.mutedText))
        .attr('stroke', (d) => (d.kind === 'root' ? 'none' : palette.halo))
        .attr('stroke-width', 3)
        .attr('paint-order', 'stroke')
        .text((d) => d.sublabel ?? '');
    }

    // Force simulation
    const simulation = d3
      .forceSimulation<SimNode>(simNodes)
      .force(
        'link',
        d3
          .forceLink<SimNode, SimLink>(simLinks)
          .id((d) => d.id)
          .distance((d) =>
            d.kind === 'semantic_relation'
              ? 145
              : d.kind === 'derivation_entry'
                ? 150
                : 200
          )
          .strength((d) => (d.kind === 'semantic_relation' ? 0.45 : 0.72))
      )
      .force('charge', d3.forceManyBody<SimNode>().strength(-560))
      .force('collide', d3.forceCollide<SimNode>().radius((d) => nodeRadius(d) + 34).iterations(3))
      .force('x', d3.forceX<SimNode>(cx).strength(0.065))
      .force('y', d3.forceY<SimNode>(cy).strength(0.085));

    const updatePositions = () => {
      linkSel
        .attr('x1', (d) => (d.source as SimNode).x ?? cx)
        .attr('y1', (d) => (d.source as SimNode).y ?? cy)
        .attr('x2', (d) => {
          const sx = (d.source as SimNode).x ?? cx;
          const sy = (d.source as SimNode).y ?? cy;
          const target = d.target as SimNode;
          const tx = target.x ?? cx;
          const ty = target.y ?? cy;
          if (d.kind !== 'semantic_relation') return tx;
          const dx = tx - sx;
          const dy = ty - sy;
          const dist = Math.hypot(dx, dy) || 1;
          const offset = nodeRadius(target) + 4;
          return dist > offset ? tx - (dx / dist) * offset : tx;
        })
        .attr('y2', (d) => {
          const sx = (d.source as SimNode).x ?? cx;
          const sy = (d.source as SimNode).y ?? cy;
          const target = d.target as SimNode;
          const tx = target.x ?? cx;
          const ty = target.y ?? cy;
          if (d.kind !== 'semantic_relation') return ty;
          const dx = tx - sx;
          const dy = ty - sy;
          const dist = Math.hypot(dx, dy) || 1;
          const offset = nodeRadius(target) + 4;
          return dist > offset ? ty - (dy / dist) * offset : ty;
        });

      linkLabelSel
        .attr('x', (d) => {
          const sx = (d.source as SimNode).x ?? cx;
          const sy = (d.source as SimNode).y ?? cy;
          const tx = (d.target as SimNode).x ?? cx;
          const ty = (d.target as SimNode).y ?? cy;
          const dist = Math.hypot(tx - sx, ty - sy) || 1;
          const nx = -(ty - sy) / dist;
          return (sx + tx) / 2 + nx * 10;
        })
        .attr('y', (d) => {
          const sx = (d.source as SimNode).x ?? cx;
          const sy = (d.source as SimNode).y ?? cy;
          const tx = (d.target as SimNode).x ?? cx;
          const ty = (d.target as SimNode).y ?? cy;
          const dist = Math.hypot(tx - sx, ty - sy) || 1;
          const ny = (tx - sx) / dist;
          return (sy + ty) / 2 + ny * 10;
        });

      nodeSel.attr('transform', (d) => `translate(${d.x ?? cx},${d.y ?? cy})`);
    };

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (reducedMotion) {
      simulation.stop();
      for (let i = 0; i < 160; i += 1) simulation.tick();
      updatePositions();
    } else {
      simulation.on('tick', updatePositions);
    }

    // D3 Drag interaction
    let dragged = false;
    const dragBehavior = d3
      .drag<SVGGElement, SimNode>()
      .on('start', (event, d) => {
        dragged = false;
        if (!event.active) simulation.alphaTarget(0.28).restart();
        d.fx = d.x;
        d.fy = d.y;
      })
      .on('drag', (event, d) => {
        dragged = true;
        d.fx = event.x;
        d.fy = event.y;
      })
      .on('end', (event, d) => {
        if (!event.active) simulation.alphaTarget(0);
        if (d.kind !== 'root') {
          d.fx = null;
          d.fy = null;
        }
        if (!dragged) {
          setSelectedNodeId(d.id);
        }
      });

    nodeSel.call(dragBehavior);

    nodeSel
      .on('click', (event, d) => {
        event.stopPropagation();
        setSelectedNodeId(d.id);
      })
      .on('keydown', (event, d) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          setSelectedNodeId(d.id);
        }
      })
      .on('mouseenter', (_event, d) => setHoveredNodeId(d.id))
      .on('mouseleave', () => setHoveredNodeId(null));

    return () => {
      simulation.stop();
    };
  }, [filteredGraph, palette, locale, showPatterns, layoutSeed]);

  // Fast highlight update on hover/selection without restarting physics
  useEffect(() => {
    const focusId = hoveredNodeId ?? activeNodeId;
    const connectedIds = new Set<string>([focusId]);
    for (const e of filteredGraph.edges) {
      if (e.source === focusId) connectedIds.add(e.target);
      if (e.target === focusId) connectedIds.add(e.source);
    }

    if (nodeGroupRef.current) {
      nodeGroupRef.current
        .transition()
        .duration(140)
        .style('opacity', (d) => (connectedIds.has(d.id) ? 1 : 0.28));

      nodeGroupRef.current
        .select<SVGCircleElement>('.acl-node-select-ring')
        .attr('opacity', (d) => (d.id === activeNodeId ? 1 : 0));
    }

    if (linkGroupRef.current) {
      linkGroupRef.current
        .transition()
        .duration(140)
        .attr('stroke-opacity', (d) => {
          const src = typeof d.source === 'string' ? d.source : d.source.id;
          const tgt = typeof d.target === 'string' ? d.target : d.target.id;
          return src === focusId || tgt === focusId ? 0.95 : 0.2;
        });
    }
  }, [activeNodeId, hoveredNodeId, filteredGraph]);

  const handleZoomBy = (factor: number) => {
    if (!svgSelectionRef.current || !zoomRef.current) return;
    svgSelectionRef.current.transition().duration(200).call(zoomRef.current.scaleBy, factor);
  };

  const handleResetView = () => {
    if (!svgSelectionRef.current || !zoomRef.current) return;
    svgSelectionRef.current
      .transition()
      .duration(220)
      .call(zoomRef.current.transform, d3.zoomIdentity);
  };

  const activeKindMeta = activeNode
    ? getKindMeta(activeNode.kind, locale)
    : getKindMeta('root', locale);

  return (
    <section
      dir={dir}
      data-testid="root-network-graph"
      data-node-count={filteredGraph.nodes.length}
      data-edge-count={filteredGraph.edges.length}
      data-selected-node={activeNode?.id ?? ''}
      aria-label={
        locale === 'ar'
          ? 'شبكة المشتقات والعلاقات الدلالية للجذر'
          : 'Interactive Root Derivative Network Graph'
      }
      className="space-y-4"
    >
      {/* Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-border pb-3">
        <div className="space-y-1">
          <p className="font-mono text-[11px] text-bronze tabular-nums">
            {locale === 'ar'
              ? `شبكة الاشتقاق الصرفي · ${filteredGraph.nodes.length} عقدة · ${filteredGraph.edges.length} رابطاً`
              : `MORPHOLOGICAL NETWORK · ${filteredGraph.nodes.length} NODES · ${filteredGraph.edges.length} LINKS`}
          </p>
          <h2 className="font-arabic-display text-2xl font-bold text-foreground flex items-center gap-2">
            <Network className="h-5 w-5 text-primary shrink-0" />
            <span>
              {locale === 'ar'
                ? 'شبكة الألفاظ المشتقة والعلاقات'
                : 'Derivative Lexemes Network'}
            </span>
          </h2>
          <p className="text-xs text-muted-foreground max-w-2xl">
            {locale === 'ar'
              ? 'اسحب العقد أو كبّر الرسم لاستكشاف المداخل المحررة والمشتقات الشائعة والروابط الدلالية المتفرعة عن الجذر.'
              : 'Drag nodes or zoom to inspect editorial entries, representative derivatives, and semantic links radiating from this root.'}
          </p>
        </div>

        {/* Interactive filter & zoom controls */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div
            role="group"
            aria-label={locale === 'ar' ? 'تصفية عقد الشبكة' : 'Filter graph nodes'}
            className="inline-flex rounded-lg border border-border bg-muted/45 p-0.5 text-xs"
          >
            {(
              [
                ['all', locale === 'ar' ? 'جميع المشتقات' : 'All Lexemes'],
                ['entries_only', locale === 'ar' ? 'المداخل المحررة' : 'ACL Entries'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                className={cn(
                  'rounded-md px-2.5 py-1.5 font-medium transition-colors whitespace-nowrap min-h-[34px]',
                  filter === key
                    ? 'bg-card text-foreground shadow-xs'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                {label}
              </button>
            ))}
          </div>

          <Button
            type="button"
            variant={showPatterns ? 'secondary' : 'outline'}
            size="sm"
            onClick={() => setShowPatterns((p) => !p)}
            aria-pressed={showPatterns}
            className="h-9 px-3 text-xs whitespace-nowrap"
          >
            <Tag className="h-3.5 w-3.5" />
            <span>{locale === 'ar' ? 'الأوزان' : 'Patterns'}</span>
          </Button>

          <div className="inline-flex items-center gap-1 rounded-lg border border-border bg-card p-0.5">
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              onClick={() => handleZoomBy(1.25)}
              aria-label={locale === 'ar' ? 'تكبير الشبكة' : 'Zoom in graph'}
              className="h-8 w-8"
            >
              <ZoomIn className="h-3.5 w-3.5" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              onClick={() => handleZoomBy(0.8)}
              aria-label={locale === 'ar' ? 'تصغير الشبكة' : 'Zoom out graph'}
              className="h-8 w-8"
            >
              <ZoomOut className="h-3.5 w-3.5" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              onClick={handleResetView}
              aria-label={locale === 'ar' ? 'إعادة ضبط المنظور' : 'Reset graph view'}
              className="h-8 w-8"
            >
              <Maximize2 className="h-3.5 w-3.5" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              onClick={() => setLayoutSeed((n) => n + 1)}
              aria-label={locale === 'ar' ? 'إعادة توزيع الشبكة' : 'Re-layout graph'}
              className="h-8 w-8"
            >
              <RefreshCw className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      </div>

      {/* Main Split View: D3 Force Graph + Scholarly Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* D3 Canvas Frame (8 cols) */}
        <div className="lg:col-span-8 flex flex-col gap-2">
          <div className="acl-archival-frame rounded-lg bg-card overflow-hidden relative">
            <svg
              ref={svgRef}
              viewBox="0 0 760 470"
              className="w-full h-[360px] sm:h-[460px] lg:h-[500px] block select-none touch-none"
              role="img"
              aria-label={
                locale === 'ar'
                  ? `رسم شبكي للمشتقات المتصلة بالجذر ${graph.rootNodeId.replace('root:', '')}`
                  : `Force-directed graph of lexemes connected to root ${graph.rootNodeId.replace('root:', '')}`
              }
            />
          </div>

          {/* Clean unboxed legend */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground px-1">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-primary border border-bronze inline-block" />
                <span>{locale === 'ar' ? 'الجذر المحوري' : 'Root hub'}</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-card border-2 border-primary inline-block" />
                <span>{locale === 'ar' ? 'مدخل ACL محرر' : 'ACL editorial entry'}</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-surface-elevated border border-dashed border-bronze inline-block" />
                <span>{locale === 'ar' ? 'مشتق معجمي شائع' : 'Representative derivative'}</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-4 border-t-2 border-dashed border-destructive inline-block" />
                <span>{locale === 'ar' ? 'علاقة دلالية' : 'Semantic relation'}</span>
              </span>
            </div>
            <span className="text-[10px]">
              {locale === 'ar' ? 'انقر أي عقدة للمعاينة' : 'Click any node to inspect'}
            </span>
          </div>

          {/* Accessible Node Selector Strip (for keyboard / screen-reader navigation) */}
          <div
            className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar touch-pan-x"
            role="list"
            aria-label={locale === 'ar' ? 'اختيار سريع لعقد الشبكة' : 'Quick select graph nodes'}
          >
            {filteredGraph.nodes.map((node) => {
              const selected = node.id === activeNode?.id;
              return (
                <button
                  key={node.id}
                  type="button"
                  onClick={() => setSelectedNodeId(node.id)}
                  aria-pressed={selected}
                  className={cn(
                    'shrink-0 min-h-[36px] rounded-md border px-2.5 text-xs font-medium transition-colors whitespace-nowrap',
                    selected
                      ? 'border-primary bg-primary text-primary-foreground font-semibold'
                      : 'border-border bg-card text-foreground hover:border-primary/40 hover:bg-muted/50'
                  )}
                >
                  <span className="font-arabic-display text-sm">{node.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected Node Inspector (4 cols) */}
        <aside className="lg:col-span-4 rounded-lg border border-border bg-card p-5 flex flex-col justify-between gap-4">
          {activeNode ? (
            <div className="space-y-4">
              <div className="space-y-1 border-b border-border pb-3">
                <div className="flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
                  <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
                    <span className={cn('h-2.5 w-2.5 rounded-full border-2', activeKindMeta.dotClass)} />
                    <span>{activeKindMeta.label}</span>
                  </span>
                  {activeNode.entryPublicId && (
                    <span dir="ltr" className="font-mono tabular-nums">
                      {activeNode.entryPublicId}
                    </span>
                  )}
                </div>

                <h3 className="font-arabic-display text-3xl font-bold leading-snug text-foreground pt-1">
                  <bdi dir="rtl">{activeNode.label}</bdi>
                </h3>

                {/* Quiet unboxed metadata line */}
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground">
                  {activeNode.pattern && (
                    <span>
                      {locale === 'ar' ? 'الوزن: ' : 'Pattern: '}
                      <strong className="text-foreground font-arabic-display">
                        {activeNode.pattern}
                      </strong>
                    </span>
                  )}
                  {activeNode.partOfSpeech.length > 0 && (
                    <>
                      {activeNode.pattern && <span aria-hidden="true">·</span>}
                      <span>
                        {activeNode.partOfSpeech
                          .map((p) => POS_LABELS[p]?.[locale] ?? p)
                          .join(' / ')}
                      </span>
                    </>
                  )}
                  {activeNode.certaintyCode && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono text-bronze font-semibold">
                        {activeNode.certaintyCode} ·{' '}
                        {CERTAINTY_LABELS[activeNode.certaintyCode]?.[locale]}
                      </span>
                    </>
                  )}
                  {activeNode.editorialStatus && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>
                        {EDITORIAL_STATUS_LABELS[activeNode.editorialStatus]?.[locale]}
                      </span>
                    </>
                  )}
                </div>
              </div>

              {/* Bilingual Gloss / Definition */}
              {(activeNode.definitionAr || activeNode.definitionEn) && (
                <div className="space-y-2">
                  {activeNode.definitionAr && (
                    <p dir="rtl" className="text-sm leading-relaxed text-foreground text-right">
                      {activeNode.definitionAr}
                    </p>
                  )}
                  {activeNode.definitionEn && (
                    <p dir="ltr" className="text-xs leading-relaxed text-muted-foreground text-left">
                      {activeNode.definitionEn}
                    </p>
                  )}
                </div>
              )}

              {/* Direct Graph Connections */}
              <div className="space-y-2 pt-2 border-t border-border/70">
                <p className="text-[11px] font-semibold text-muted-foreground flex items-center gap-1.5">
                  <GitBranch className="h-3.5 w-3.5 text-bronze" />
                  <span>
                    {locale === 'ar'
                      ? `الروابط المباشرة في الشبكة (${activeConnections.length})`
                      : `Direct Network Connections (${activeConnections.length})`}
                  </span>
                </p>
                {activeConnections.length === 0 ? (
                  <p className="text-xs text-muted-foreground">
                    {locale === 'ar' ? 'لا توجد روابط ظاهرة في التصفية الحالية.' : 'No visible connections under current filter.'}
                  </p>
                ) : (
                  <ul className="space-y-1.5 max-h-64 overflow-y-auto pe-1">
                    {activeConnections.map((conn) => (
                      <li key={conn.edgeId}>
                        <button
                          type="button"
                          onClick={() => setSelectedNodeId(conn.other.id)}
                          className="w-full flex items-center justify-between gap-2 rounded-md border border-border/80 bg-background/60 px-2.5 py-2 text-start hover:border-primary/50 hover:bg-surface-elevated transition-colors min-h-[38px]"
                        >
                          <span className="font-arabic-display text-sm font-bold text-foreground truncate">
                            {conn.other.label}
                          </span>
                          <span className="text-[11px] text-muted-foreground shrink-0">
                            {conn.relationLabel}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          ) : null}

          {activeNode?.href && (
            <Button asChild size="sm" className="w-full h-10 text-xs font-semibold">
              <Link href={activeNode.href}>
                <span>
                  {activeNode.kind === 'entry' || activeNode.kind === 'related'
                    ? locale === 'ar'
                      ? 'فتح المدخل المعجمي الكامل'
                      : 'Open Full Lexicon Entry'
                    : activeNode.kind === 'root'
                      ? locale === 'ar'
                        ? 'البحث الشامل في هذا الجذر'
                        : 'Search All Entries for Root'
                      : locale === 'ar'
                        ? `البحث عن «${activeNode.label}» في المعجم`
                        : `Search "${activeNode.label}" in Lexicon`}
                </span>
                <OpenIcon className="h-3.5 w-3.5 shrink-0" />
              </Link>
            </Button>
          )}
        </aside>
      </div>
    </section>
  );
}
