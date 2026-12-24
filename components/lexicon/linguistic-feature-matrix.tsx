'use client';

import React, { useMemo, useState } from 'react';
import {
  Check,
  GitCompareArrows,
  Layers,
  Minus,
  Search,
} from 'lucide-react';
import { useApp } from '@/components/providers/app-providers';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  buildLinguisticComparisonMatrix,
  filterComparisonMatrixRows,
  type FeatureAgreement,
  type MatrixCategory,
} from '@/lib/acl/compare-matrix';
import type { EntryDetailDTO } from '@/lib/acl/types';
import { cn } from '@/lib/utils';

const CATEGORY_TABS: Array<{
  id: MatrixCategory;
  labelAr: string;
  labelEn: string;
}> = [
  { id: 'all', labelAr: 'الكل', labelEn: 'All' },
  { id: 'orthography', labelAr: 'الإملاء والمفاتيح', labelEn: 'Orthography' },
  { id: 'phonology', labelAr: 'الصوتيات', labelEn: 'Phonology' },
  { id: 'morphology', labelAr: 'الصرف والأوزان', labelEn: 'Morphology' },
  { id: 'semantics', labelAr: 'الدلالة والنطاق', labelEn: 'Semantics & Region' },
  { id: 'etymology', labelAr: 'التأصيل والأدلة', labelEn: 'Etymology' },
];

function getAgreementMeta(agreement: FeatureAgreement, locale: 'ar' | 'en') {
  switch (agreement) {
    case 'identical':
      return {
        label: locale === 'ar' ? 'متطابق' : 'Match',
        Icon: Check,
        className: 'text-emerald-700 dark:text-emerald-400',
      };
    case 'partial':
      return {
        label: locale === 'ar' ? 'جزئي' : 'Partial',
        Icon: Minus,
        className: 'text-bronze',
      };
    case 'divergent':
      return {
        label: locale === 'ar' ? 'متباين' : 'Diverges',
        Icon: GitCompareArrows,
        className: 'text-primary',
      };
    case 'single':
      return {
        label: locale === 'ar' ? 'منفرد' : 'Single',
        Icon: Minus,
        className: 'text-muted-foreground',
      };
  }
}

export function LinguisticFeatureMatrix({ entries }: { entries: EntryDetailDTO[] }) {
  const { locale, dir } = useApp();
  const [category, setCategory] = useState<MatrixCategory>('all');
  const [divergentOnly, setDivergentOnly] = useState(false);
  const [query, setQuery] = useState('');

  const summary = useMemo(() => buildLinguisticComparisonMatrix(entries), [entries]);
  const filteredRows = useMemo(
    () =>
      filterComparisonMatrixRows(summary.rows, {
        category,
        divergentOnly,
        query,
      }),
    [summary.rows, category, divergentOnly, query]
  );

  const categoryLabelMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const t of CATEGORY_TABS) {
      map.set(t.id, locale === 'ar' ? t.labelAr : t.labelEn);
    }
    return map;
  }, [locale]);

  return (
    <section
      dir={dir}
      data-testid="linguistic-feature-matrix"
      data-row-count={filteredRows.length}
      data-divergent-only={divergentOnly ? 'true' : 'false'}
      aria-label={
        locale === 'ar'
          ? 'مصفوفة مقارنة الخصائص اللغوية'
          : 'Linguistic Feature Comparison Matrix'
      }
      className="space-y-3 pt-2"
    >
      {/* Header & Agreement Summary */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-3 border-b border-border pb-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono tabular-nums text-muted-foreground">
            <span className="inline-flex items-center gap-1.5 text-bronze font-semibold">
              <Layers className="h-3.5 w-3.5" />
              <span>
                {locale === 'ar'
                  ? 'مصفوفة التحليل اللغوي المقارن'
                  : 'LINGUISTIC FEATURE MATRIX'}
              </span>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {locale === 'ar'
                ? `${summary.identicalCount} متطابق · ${summary.partialCount} جزئي · ${summary.divergentCount} متباين`
                : `${summary.identicalCount} match · ${summary.partialCount} partial · ${summary.divergentCount} divergent`}
            </span>
          </div>
          <h2 className="font-arabic-display text-xl sm:text-2xl font-bold text-foreground">
            {locale === 'ar'
              ? 'مصفوفة الخصائص اللغوية جنباً إلى جنب'
              : 'Side-by-Side Linguistic Feature Matrix'}
          </h2>
          <p className="text-xs text-muted-foreground max-w-2xl">
            {locale === 'ar'
              ? 'رصد تحليلي لأوجه التطابق والاختلاف الإملائي والصوتي والصرفي والدلالي والتأصيلي بين المداخل المختارة.'
              : 'Structured contrast of orthographic keys, syllabic prosody, root class, morphology, registers, and etymological confidence.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div className="relative w-full sm:w-48">
            <Search className="absolute start-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={locale === 'ar' ? 'تصفية الخصائص...' : 'Filter features...'}
              aria-label={locale === 'ar' ? 'تصفية الخصائص اللغوية' : 'Filter linguistic features'}
              className="ps-8 h-9 text-xs"
            />
          </div>
          <Button
            type="button"
            variant={divergentOnly ? 'default' : 'outline'}
            size="sm"
            aria-pressed={divergentOnly}
            onClick={() => setDivergentOnly((prev) => !prev)}
            className="h-9 text-xs whitespace-nowrap"
          >
            <GitCompareArrows className="h-3.5 w-3.5" />
            <span>
              {locale === 'ar' ? 'الفروق فقط' : 'Divergences Only'}
            </span>
          </Button>
        </div>
      </div>

      {/* Category Filter Tabs */}
      <div
        role="tablist"
        aria-label={locale === 'ar' ? 'تصنيفات الخصائص اللغوية' : 'Linguistic feature categories'}
        className="flex items-center gap-1 overflow-x-auto no-scrollbar rounded-lg border border-border/70 bg-muted/45 p-1 w-full sm:w-fit"
      >
        {CATEGORY_TABS.map((tab) => {
          const active = category === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setCategory(tab.id)}
              className={cn(
                'min-h-[34px] shrink-0 rounded-md px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap',
                active
                  ? 'bg-card text-foreground shadow-xs font-semibold'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              {locale === 'ar' ? tab.labelAr : tab.labelEn}
            </button>
          );
        })}
      </div>

      {/* Empty state */}
      {filteredRows.length === 0 ? (
        <div className="rounded-lg border border-dashed border-border bg-card p-8 text-center text-xs text-muted-foreground">
          {locale === 'ar'
            ? 'لا توجد خصائص مطابقة لمعايير التصفية الحالية.'
            : 'No linguistic features match the current filter.'}
        </div>
      ) : (
        <>
          {/* Mobile Feature-by-Feature Comparison Cards (< md) */}
          <div className="md:hidden space-y-2.5">
            {filteredRows.map((row) => {
              const ag = getAgreementMeta(row.agreement, locale);
              const AgIcon = ag.Icon;
              return (
                <article
                  key={row.id}
                  className="rounded-lg border border-border bg-card p-3 space-y-2"
                >
                  <div className="flex items-start justify-between gap-2 border-b border-border/60 pb-2">
                    <div className="min-w-0">
                      <p className="text-[10px] font-medium text-muted-foreground">
                        {categoryLabelMap.get(row.category)}
                      </p>
                      <h3 className="text-xs font-bold text-foreground">
                        {locale === 'ar' ? row.labelAr : row.labelEn}
                      </h3>
                    </div>
                    <span
                      className={cn(
                        'inline-flex items-center gap-1 text-[11px] font-semibold shrink-0',
                        ag.className
                      )}
                    >
                      <AgIcon className="h-3 w-3" />
                      <span>{ag.label}</span>
                    </span>
                  </div>

                  <dl className="divide-y divide-border/50 text-xs">
                    {row.cells.map((cell, idx) => {
                      const entry = entries[idx];
                      const val = locale === 'ar' ? cell.displayAr : cell.displayEn;
                      const sec = locale === 'ar' ? cell.secondaryAr : cell.secondaryEn;
                      return (
                        <div
                          key={cell.entryPublicId}
                          className="grid grid-cols-[88px_1fr] items-baseline gap-2 py-1.5 first:pt-0 last:pb-0"
                        >
                          <dt className="font-arabic-display text-sm font-bold text-primary truncate">
                            {entry?.lemma.textOriginal ?? cell.entryPublicId}
                          </dt>
                          <dd
                            className={cn(
                              'min-w-0 text-start',
                              cell.isMissing ? 'text-muted-foreground' : 'text-foreground'
                            )}
                          >
                            <span className="block break-words">{val}</span>
                            {sec && (
                              <span className="block font-mono text-[10px] text-muted-foreground truncate">
                                <bdi>{sec}</bdi>
                              </span>
                            )}
                          </dd>
                        </div>
                      );
                    })}
                  </dl>
                </article>
              );
            })}
          </div>

          {/* Desktop High-Density Feature Comparison Table (md+) */}
          <div className="hidden md:block overflow-x-auto rounded-lg border border-border bg-card">
            <table className="w-full border-collapse text-start">
              <thead>
                <tr className="border-b border-border bg-muted/45">
                  <th className="w-56 px-3 py-2.5 text-start text-[11px] font-semibold text-muted-foreground border-e border-border">
                    {locale === 'ar' ? 'الخاصية اللغوية' : 'Linguistic Feature'}
                  </th>
                  <th className="w-24 px-3 py-2.5 text-start text-[11px] font-semibold text-muted-foreground border-e border-border whitespace-nowrap">
                    {locale === 'ar' ? 'التقابل' : 'Alignment'}
                  </th>
                  {entries.map((entry) => (
                    <th
                      key={entry.publicId}
                      className="px-3 py-2.5 text-start border-e border-border/60 last:border-e-0 min-w-[200px]"
                    >
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="font-arabic-display text-lg font-bold text-foreground">
                          {entry.lemma.textOriginal}
                        </span>
                        <span dir="ltr" className="font-mono text-[10px] font-normal text-muted-foreground tabular-nums">
                          {entry.publicId}
                        </span>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filteredRows.map((row) => {
                  const ag = getAgreementMeta(row.agreement, locale);
                  const AgIcon = ag.Icon;
                  return (
                    <tr
                      key={row.id}
                      className="border-b border-border/70 last:border-b-0 align-top hover:bg-muted/20 transition-colors"
                    >
                      <th
                        scope="row"
                        className="bg-muted/25 px-3 py-2.5 text-start border-e border-border"
                      >
                        <span className="block text-xs font-semibold text-foreground">
                          {locale === 'ar' ? row.labelAr : row.labelEn}
                        </span>
                        <span className="block text-[10px] font-normal text-muted-foreground">
                          {categoryLabelMap.get(row.category)}
                        </span>
                      </th>
                      <td className="px-3 py-2.5 border-e border-border whitespace-nowrap">
                        <span
                          className={cn(
                            'inline-flex items-center gap-1 text-[11px] font-semibold',
                            ag.className
                          )}
                        >
                          <AgIcon className="h-3.5 w-3.5 shrink-0" />
                          <span>{ag.label}</span>
                        </span>
                      </td>
                      {row.cells.map((cell) => {
                        const val = locale === 'ar' ? cell.displayAr : cell.displayEn;
                        const sec = locale === 'ar' ? cell.secondaryAr : cell.secondaryEn;
                        return (
                          <td
                            key={cell.entryPublicId}
                            className={cn(
                              'px-3 py-2.5 text-xs border-e border-border/60 last:border-e-0 min-w-[200px]',
                              cell.isMissing ? 'text-muted-foreground' : 'text-foreground'
                            )}
                          >
                            <span className="block font-medium leading-relaxed">{val}</span>
                            {sec && (
                              <span className="block font-mono text-[10px] text-muted-foreground mt-0.5">
                                <bdi>{sec}</bdi>
                              </span>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}
