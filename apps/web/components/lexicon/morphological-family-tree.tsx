'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Compass,
  ExternalLink,
  Eye,
  GitBranch,
  Layers,
  Search,
  Sparkles,
} from 'lucide-react';
import { useApp } from '@/components/providers/app-providers';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  buildMorphologicalTree,
  type DerivationNode,
  type DerivationTierCategory,
  type MorphologicalTreeData,
} from '@/lib/arabic/derivation-tree';
import { cn } from '@/lib/utils';

interface MorphologicalFamilyTreeProps {
  rootText: string;
  catalogEntries?: Array<{ publicId: string; lemmaText: string; searchKey: string }>;
  initialViewMode?: 'tree' | 'grid';
}

export function MorphologicalFamilyTree({
  rootText,
  catalogEntries,
  initialViewMode = 'tree',
}: MorphologicalFamilyTreeProps) {
  const { locale, dir } = useApp();
  const isAr = locale === 'ar';

  const [viewMode, setViewMode] = useState<'tree' | 'grid'>(initialViewMode);
  const [selectedCategory, setSelectedCategory] = useState<DerivationTierCategory | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeNode, setActiveNode] = useState<DerivationNode | null>(null);

  const treeData: MorphologicalTreeData = useMemo(() => {
    return buildMorphologicalTree(rootText, catalogEntries);
  }, [rootText, catalogEntries]);

  useEffect(() => {
    setActiveNode((current) => {
      const nodes = treeData.tiers.flatMap((tier) => tier.nodes);
      return nodes.find((node) => node.id === current?.id) ?? nodes[0] ?? null;
    });
  }, [treeData]);

  // Filtered nodes for grid view
  const filteredTiers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return treeData.tiers
      .filter((tier) => selectedCategory === 'all' || tier.id === selectedCategory)
      .map((tier) => {
        const matchingNodes = tier.nodes.filter((node) => {
          if (!q) return true;
          return (
            node.lemmaVocalized.includes(q) ||
            node.lemmaUnvocalized.includes(q) ||
            node.patternFormula.includes(q) ||
            node.glossAr.toLowerCase().includes(q) ||
            node.glossEn.toLowerCase().includes(q)
          );
        });
        return {
          ...tier,
          nodes: matchingNodes,
        };
      })
      .filter((tier) => tier.nodes.length > 0);
  }, [treeData, selectedCategory, searchQuery]);

  return (
    <div dir={dir} className="space-y-6">
      {/* Header Plate */}
      <section className="acl-archival-frame relative rounded-2xl bg-card/85 p-5 sm:p-7 space-y-4 overflow-hidden border border-border">
        <div
          aria-hidden="true"
          className="acl-research-grid pointer-events-none absolute inset-0 opacity-40 [mask-image:linear-gradient(to_bottom,black_40%,transparent_100%)]"
        />

        <div className="relative flex flex-wrap items-center justify-between gap-3 text-xs text-muted-foreground border-b border-border/80 pb-3">
          <div className="flex items-center gap-2">
            <GitBranch className="h-4 w-4 text-bronze" />
            <span dir="ltr" className="font-mono text-[11px] font-semibold text-bronze">
              MORPHOLOGICAL-TREE · SARF-DERIVATION
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="font-mono text-muted-foreground tabular-nums">
              {isAr ? `إجمالي المشتقات: ${treeData.totalNodes}` : `Total derivatives: ${treeData.totalNodes}`}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono text-foreground font-semibold tabular-nums">
              {isAr
                ? `مداخل مفصلة بالمعجم: ${treeData.catalogLinkedCount}`
                : `ACL catalog entries: ${treeData.catalogLinkedCount}`}
            </span>
          </div>
        </div>

        <div className="relative flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-2">
            <div className="flex items-center gap-3">
              <span className="font-mono text-xs text-muted-foreground">
                {isAr ? 'جذر العائلة الاشتقاقية:' : 'Family Root Nucleus:'}
              </span>
              <h2 className="font-arabic-display text-3xl sm:text-4xl font-bold text-foreground">
                {treeData.rootText}
              </h2>
              <span className="font-mono text-xs px-2 py-0.5 rounded border border-border/70 bg-muted/40 text-muted-foreground">
                {treeData.rootType === 'quadriliteral'
                  ? isAr ? 'رباعي' : 'Quadriliteral'
                  : isAr ? 'ثلاثي مجرد' : 'Triliteral'}
              </span>
            </div>
            <p className="max-w-3xl text-xs sm:text-sm leading-relaxed text-muted-foreground">
              {isAr
                ? 'خريطة تفاعلية لتفرع الأوزان الصرفية من جذر اللفظ إلى أفعاله المجردة والمزيدة (أوزان I–X)، ومصادره وهيئات الحدث، والمشتقات الفاعلية والمفعولية، وأسماء المكان والزمان، وصيغ المبالغة.'
                : 'Interactive structural tree of morphological derivation tracing verbal stems (Forms I–X), verbal nouns, active/passive participles, locatives, and intensive forms.'}
            </p>
          </div>

          {/* Mode Switcher */}
          <div className="flex items-center gap-1.5 p-1 rounded-lg border border-border bg-muted/40 shrink-0">
            <button
              type="button"
              onClick={() => setViewMode('tree')}
              className={cn(
                'flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-all',
                viewMode === 'tree'
                  ? 'bg-card text-foreground shadow-xs font-semibold'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              <GitBranch className="h-3.5 w-3.5" />
              <span>{isAr ? 'مخطط التشجير' : 'Tree Diagram'}</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={cn(
                'flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-all',
                viewMode === 'grid'
                  ? 'bg-card text-foreground shadow-xs font-semibold'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              <Layers className="h-3.5 w-3.5" />
              <span>{isAr ? 'الجدول الصرفي' : 'Sarf Grid'}</span>
            </button>
          </div>
        </div>

        {/* Category Filter Pills & Search */}
        <div className="relative pt-3 border-t border-border/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar py-0.5">
            <button
              type="button"
              onClick={() => setSelectedCategory('all')}
              className={cn(
                'px-2.5 py-1 text-xs rounded-md font-medium transition-colors whitespace-nowrap',
                selectedCategory === 'all'
                  ? 'bg-primary text-primary-foreground font-semibold'
                  : 'border border-border/70 text-muted-foreground hover:text-foreground'
              )}
            >
              {isAr ? 'جميع الفئات' : 'All Tiers'} ({treeData.totalNodes})
            </button>
            {treeData.tiers.map((tier) => (
              <button
                key={tier.id}
                type="button"
                onClick={() => setSelectedCategory(tier.id)}
                className={cn(
                  'px-2.5 py-1 text-xs rounded-md font-medium transition-colors whitespace-nowrap',
                  selectedCategory === tier.id
                    ? 'bg-primary text-primary-foreground font-semibold'
                    : 'border border-border/70 text-muted-foreground hover:text-foreground'
                )}
              >
                {isAr ? tier.titleAr : tier.titleEn} ({tier.nodes.length})
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-56 shrink-0">
            <Search className="absolute start-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={isAr ? 'تصفية المشتقات...' : 'Filter derivatives...'}
              className="h-8 ps-8 text-xs bg-background/80"
            />
          </div>
        </div>
      </section>

      {/* Main Content Area: Visual Tree vs Categorized Grid */}
      {viewMode === 'tree' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Tree Diagram Visual Canvas */}
          <div className="lg:col-span-8 rounded-2xl border border-border bg-card p-4 sm:p-6 space-y-6 overflow-hidden">
            <div className="flex items-center justify-between border-b border-border/70 pb-3">
              <span className="font-mono text-xs text-muted-foreground">
                {isAr ? 'تفرعات شجرة الاشتقاق الصرفي' : 'Morphological Tree Branches'}
              </span>
              <span className="text-[11px] text-muted-foreground">
                {isAr ? 'انقر على أي مشتق لمعاينة تفاصيله المعجمية' : 'Click any node to inspect details'}
              </span>
            </div>

            {/* Central Root Trunk Badge */}
            <div className="flex flex-col items-center justify-center pt-2">
              <div className="inline-flex flex-col items-center gap-1 rounded-xl border-2 border-primary/40 bg-primary/5 px-6 py-3 shadow-xs">
                <span className="font-mono text-[10px] tracking-wider text-bronze uppercase">
                  {isAr ? 'نواة الأصل المعجمي' : 'Root Nucleus'}
                </span>
                <span className="font-arabic-display text-3xl font-bold text-foreground">
                  {treeData.rootText}
                </span>
              </div>
              <div className="h-6 w-0.5 bg-gradient-to-b from-primary/40 to-border" />
            </div>

            {/* Tree Tiers / Branches */}
            <div className="space-y-6">
              {filteredTiers.map((tier) => (
                <div key={tier.id} className="relative rounded-xl border border-border/80 bg-background/50 p-4 space-y-3">
                  {/* Branch Tag Header */}
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 pb-2">
                    <div className="flex items-center gap-2">
                      <span className="h-2 w-2 rounded-full bg-bronze" />
                      <h3 className="font-arabic-display text-base font-bold text-foreground">
                        {isAr ? tier.titleAr : tier.titleEn}
                      </h3>
                    </div>
                    <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
                      {tier.nodes.length} {isAr ? 'صيغة' : 'patterns'}
                    </span>
                  </div>

                  {/* Leaf Nodes Grid */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                    {tier.nodes.map((node) => {
                      const isSelected = activeNode?.id === node.id;
                      return (
                        <button
                          key={node.id}
                          type="button"
                          onClick={() => setActiveNode(node)}
                          className={cn(
                            'group relative flex flex-col items-start p-2.5 rounded-lg border text-start transition-all duration-200',
                            isSelected
                              ? 'border-primary bg-primary/10 shadow-xs ring-1 ring-primary/30'
                              : 'border-border/70 bg-card hover:border-border hover:bg-muted/40'
                          )}
                        >
                          <div className="flex items-center justify-between w-full gap-1 mb-1">
                            <span className="font-mono text-[10px] text-muted-foreground group-hover:text-foreground">
                              {node.patternFormula}
                            </span>
                            {node.hasCatalogEntry && (
                              <span
                                title={isAr ? 'مدخل معتمد بالمعجم' : 'Verified catalog entry'}
                                className="h-1.5 w-1.5 rounded-full bg-primary shrink-0"
                              />
                            )}
                          </div>
                          <span className="font-arabic-display text-lg font-bold text-foreground leading-snug">
                            {node.lemmaVocalized}
                          </span>
                          <span className="text-[11px] text-muted-foreground line-clamp-1 mt-0.5">
                            {node.patternNameAr}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Active Node Inspector Plate */}
          <div className="lg:col-span-4">
            <div className="sticky top-20 rounded-2xl border border-border bg-card p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-border/80 pb-3">
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground font-mono">
                  <Compass className="h-3.5 w-3.5 text-bronze" />
                  <span>{isAr ? 'فاحص المشتق المعجمي' : 'Derivative Inspector'}</span>
                </div>
                {activeNode?.hasCatalogEntry && (
                  <span className="font-mono text-[10px] text-primary font-semibold px-2 py-0.5 rounded border border-primary/30 bg-primary/10">
                    {isAr ? 'موثق بالمعجم' : 'In ACL Catalog'}
                  </span>
                )}
              </div>

              {activeNode ? (
                <div className="space-y-4">
                  <div className="space-y-1">
                    <span className="font-mono text-xs text-bronze">
                      {activeNode.formRoman || activeNode.patternFormula}
                    </span>
                    <h3 className="font-arabic-display text-3xl font-bold text-foreground">
                      {activeNode.lemmaVocalized}
                    </h3>
                    <p className="font-mono text-xs text-muted-foreground">
                      {activeNode.patternFormula} · {isAr ? activeNode.patternNameAr : activeNode.patternNameEn}
                    </p>
                  </div>

                  <div className="space-y-2 rounded-lg border border-border/70 bg-background/60 p-3 text-xs">
                    <span className="font-medium text-foreground block">
                      {isAr ? 'الدلالة المعجمية والصرفية:' : 'Lexical & Semantic Value:'}
                    </span>
                    <p className="text-muted-foreground leading-relaxed">
                      {isAr ? activeNode.glossAr : activeNode.glossEn}
                    </p>
                  </div>

                  <div className="space-y-1 text-xs">
                    <span className="text-muted-foreground">{isAr ? 'الموقع الوظيفي:' : 'Syntactic Function:'}</span>
                    <p className="font-medium text-foreground">{activeNode.syntacticRole}</p>
                  </div>

                  {activeNode.examples.length > 0 && (
                    <div className="space-y-1.5 pt-2 border-t border-border/60">
                      <span className="font-mono text-[11px] text-muted-foreground">
                        {isAr ? 'سياقات وشواهد من التراث اللغوي:' : 'Classical & Attested Contexts:'}
                      </span>
                      <ul className="space-y-1.5">
                        {activeNode.examples.map((ex, i) => (
                          <li
                            key={i}
                            className="font-arabic-display text-sm text-foreground/90 bg-muted/30 p-2 rounded border border-border/40"
                          >
                            «{ex}»
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {selectedNode.hasCatalogEntry && activeNode.catalogPublicId ? (
                    <Button asChild className="w-full h-10 gap-2 text-xs font-semibold">
                      <Link href={`/entry/${encodeURIComponent(activeNode.catalogPublicId)}`}>
                        <BookOpen className="h-4 w-4" />
                        <span>{isAr ? 'فتح المدخل المفصل بالمعجم' : 'Open Full Catalog Entry'}</span>
                        <ExternalLink className="h-3.5 w-3.5" />
                      </Link>
                    </Button>
                  ) : (
                    <Button asChild variant="outline" className="w-full h-10 gap-2 text-xs">
                      <Link href={`/search?q=${encodeURIComponent(activeNode.lemmaUnvocalized)}`}>
                        <Search className="h-3.5 w-3.5" />
                        <span>{isAr ? 'البحث عن شواهد هذا اللفظ' : 'Search Concordance Citations'}</span>
                      </Link>
                    </Button>
                  )}
                </div>
              ) : (
                <div className="py-12 text-center text-xs text-muted-foreground">
                  {isAr ? 'اختر مشتقاً من المخطط لعرض بياناته.' : 'Select a node from the tree.'}
                </div>
              )}
            </div>
          </div>
        </div>
      ) : (
        /* Categorized Sarf Grid View */
        <div className="space-y-6">
          {filteredTiers.map((tier) => (
            <section
              key={tier.id}
              className="rounded-2xl border border-border bg-card p-5 sm:p-6 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/80 pb-3">
                <div className="space-y-0.5">
                  <h3 className="font-arabic-display text-lg font-bold text-foreground">
                    {isAr ? tier.titleAr : tier.titleEn}
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    {isAr ? tier.descriptionAr : tier.descriptionEn}
                  </p>
                </div>
                <span className="font-mono text-xs text-muted-foreground tabular-nums">
                  {tier.nodes.length} {isAr ? 'صيغة اشتقاقية' : 'forms'}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {tier.nodes.map((node) => (
                  <article
                    key={node.id}
                    className="flex flex-col justify-between rounded-xl border border-border/70 bg-background/60 p-4 space-y-3 hover:border-border hover:bg-card transition-all"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs font-semibold text-bronze">
                          {node.patternFormula}
                        </span>
                        {node.hasCatalogEntry && node.catalogPublicId ? (
                          <Link
                            href={`/entry/${encodeURIComponent(node.catalogPublicId)}`}
                            className="font-mono text-[10px] text-primary hover:underline"
                          >
                            {node.catalogPublicId}
                          </Link>
                        ) : (
                          <span className="font-mono text-[10px] text-muted-foreground">
                            {node.formRoman || 'Pattern'}
                          </span>
                        )}
                      </div>

                      <div className="space-y-0.5">
                        <h4 className="font-arabic-display text-2xl font-bold text-foreground">
                          {node.lemmaVocalized}
                        </h4>
                        <p className="text-xs text-muted-foreground font-medium">
                          {isAr ? node.patternNameAr : node.patternNameEn}
                        </p>
                      </div>

                      <p className="text-xs leading-relaxed text-muted-foreground">
                        {isAr ? node.glossAr : node.glossEn}
                      </p>
                    </div>

                    <div className="pt-2 border-t border-border/60 flex items-center justify-between gap-2 text-xs">
                      <span className="text-[11px] text-muted-foreground truncate">
                        {node.syntacticRole}
                      </span>
                      {node.hasCatalogEntry && node.catalogPublicId ? (
                        <Button asChild size="sm" variant="ghost" className="h-7 px-2 text-xs text-primary">
                          <Link href={`/entry/${encodeURIComponent(node.catalogPublicId)}`}>
                            <span>{isAr ? 'المدخل' : 'Entry'}</span>
                            <ChevronRight className="h-3 w-3 rtl:rotate-180" />
                          </Link>
                        </Button>
                      ) : (
                        <Button asChild size="sm" variant="ghost" className="h-7 px-2 text-xs text-muted-foreground hover:text-foreground">
                          <Link href={`/search?q=${encodeURIComponent(node.lemmaUnvocalized)}`}>
                            <span>{isAr ? 'بحث' : 'Search'}</span>
                            <Search className="h-3 w-3" />
                          </Link>
                        </Button>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
