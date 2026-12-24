'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowRight, PlusCircle, Search } from 'lucide-react';
import { useApp } from '@/components/providers/app-providers';
import { Button } from '@/components/ui/button';
import { EntryRowCard } from '@/components/lexicon/entry-row-card';
import { RootNetworkGraph } from '@/components/lexicon/root-network-graph';
import { MorphologicalFamilyTree } from '@/components/lexicon/morphological-family-tree';
import { MORPH_CLASS_META, type MorphClass } from '@/lib/arabic/root-classifier';
import type { RootNetworkGraphData } from '@/lib/arabic/root-network';
import type { EntrySummaryDTO } from '@/lib/acl/types';

interface RootDetailClientProps {
  rootDisplay: string;
  rootType: string;
  morphClass?: string | null;
  publicId?: string | null;
  glossAr?: string | null;
  glossEn?: string | null;
  sampleLemmas?: string[];
  total: number;
  entries: EntrySummaryDTO[];
  networkGraph: RootNetworkGraphData;
}

export function RootDetailClient({
  rootDisplay,
  rootType,
  morphClass,
  publicId,
  glossAr,
  glossEn,
  sampleLemmas = [],
  total,
  entries,
  networkGraph,
}: RootDetailClientProps) {
  const { locale, dir } = useApp();
  const classMeta = morphClass ? MORPH_CLASS_META[morphClass as MorphClass] : null;

  return (
    <div dir={dir} className="mx-auto max-w-7xl px-3 py-5 sm:px-6 sm:py-6 lg:px-8 space-y-6">
      <Link
        href="/roots"
        className="inline-flex min-h-[36px] items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground w-fit"
      >
        <ArrowRight className="h-3.5 w-3.5 rtl:rotate-0 ltr:rotate-180" />
        <span>
          {locale === 'ar' ? 'العودة إلى معجم الجذور الصرفية' : 'Back to Roots Database'}
        </span>
      </Link>

      {/* Clean Spaces Root Header */}
      <header className="rounded-2xl border border-border/80 bg-card p-6 sm:p-8 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-muted-foreground">
            <span className="font-mono text-bronze">
              {locale === 'ar'
                ? `عائلة الجذر الصرفي · ${rootType === 'quadriliteral' ? 'رباعي مجرد' : 'ثلاثي'}`
                : `Root Family · ${rootType === 'quadriliteral' ? 'Quadriliteral' : 'Triliteral'}`}
            </span>
            {publicId && (
              <>
                <span aria-hidden="true">·</span>
                <span dir="ltr" className="font-mono text-[11px] tabular-nums">
                  {publicId}
                </span>
              </>
            )}
            {classMeta && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-medium text-foreground">
                  {locale === 'ar' ? classMeta.labelAr : classMeta.labelEn}
                </span>
              </>
            )}
          </div>
          <span className="font-mono text-muted-foreground tabular-nums">
            {locale === 'ar'
              ? `إجمالي المداخل المرتبطة: ${total}`
              : `Linked entries: ${total}`}
          </span>
        </div>

        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-2">
            <h1 className="font-arabic-display text-4xl sm:text-5xl font-bold leading-snug text-foreground">
              {rootDisplay}
            </h1>
            {(glossAr || glossEn) && (
              <div className="space-y-0.5 text-start">
                {glossAr && (
                  <p className="text-base font-medium text-foreground">
                    <bdi dir="rtl">{glossAr}</bdi>
                  </p>
                )}
                {glossEn && (
                  <p className="text-xs text-muted-foreground">
                    <bdi dir="ltr">{glossEn}</bdi>
                  </p>
                )}
              </div>
            )}
            {classMeta && (
              <p className="text-xs text-muted-foreground max-w-2xl">
                {locale === 'ar' ? classMeta.descriptionAr : classMeta.descriptionEn}
              </p>
            )}
          </div>

          <div className="flex flex-wrap gap-2 shrink-0">
            <Button asChild variant="outline" size="sm" className="h-9 text-xs">
              <Link href={`/search?root=${encodeURIComponent(rootDisplay)}`}>
                <Search className="h-3.5 w-3.5" />
                <span>{locale === 'ar' ? 'بحث موسّع' : 'Search Root'}</span>
              </Link>
            </Button>
            <Button asChild size="sm" className="h-9 text-xs">
              <Link href="/admin/entries/new">
                <PlusCircle className="h-3.5 w-3.5" />
                <span>{locale === 'ar' ? 'إضافة مدخل' : 'Add Entry'}</span>
              </Link>
            </Button>
          </div>
        </div>

        {sampleLemmas.length > 0 && (
          <div className="pt-3 border-t border-border/70 space-y-2">
            <p className="text-[11px] font-medium text-muted-foreground">
              {locale === 'ar'
                ? 'أبرز الألفاظ والمشتقات الشائعة من هذا الجذر'
                : 'Representative Classical & Modern Derivatives'}
            </p>
            <div className="flex flex-wrap gap-1.5">
              {sampleLemmas.map((lemma) => (
                <Link
                  key={lemma}
                  href={`/search?q=${encodeURIComponent(lemma)}`}
                  className="inline-flex min-h-[34px] items-center rounded-md border border-border bg-background/80 px-3 font-arabic-display text-base font-semibold text-foreground hover:border-primary/50 hover:text-primary transition-colors"
                >
                  {lemma}
                </Link>
              ))}
            </div>
          </div>
        )}
      </header>

      {/* Interactive D3.js Derivative Lexemes Network */}
      <RootNetworkGraph graph={networkGraph} />

      {/* Interactive Morphological Derivation Family Tree */}
      <MorphologicalFamilyTree
        rootText={rootDisplay}
        catalogEntries={entries.map((e) => ({
          publicId: e.publicId,
          lemmaText: e.lemmaText,
          searchKey: e.searchKey,
        }))}
      />

      {/* Linked Entries */}
      <section className="space-y-3">
        <h2 className="font-arabic-display text-xl font-bold text-foreground">
          {locale === 'ar'
            ? `المداخل المحرّرة المرتبطة في المعجم (${entries.length})`
            : `Editorial Entries Linked in ACL (${entries.length})`}
        </h2>

        {entries.length === 0 ? (
          <div className="rounded-lg border border-dashed border-border bg-card p-8 text-center space-y-2">
            <p className="text-xs text-muted-foreground">
              {locale === 'ar'
                ? 'هذا الجذر مفهرس ومصنّف صرفياً في قاعدة بيانات الجذور؛ لم يُربط به مدخل تحريري مفصّل بعد.'
                : 'This root is indexed and morphologically classified in the roots database, with no detailed ACL entry linked yet.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {entries.map((entry) => (
              <EntryRowCard key={entry.id} entry={entry} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
