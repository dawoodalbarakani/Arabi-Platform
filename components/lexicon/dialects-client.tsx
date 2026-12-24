'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useApp } from '@/components/providers/app-providers';
import { DialectGeoHeatmap } from '@/components/lexicon/dialect-geo-heatmap';
import type { RegionalDbStats } from '@/lib/arabic/dialect-heatmap';
import type { TagDTO } from '@/lib/acl/types';
import { cn } from '@/lib/utils';

type TagWithCount = TagDTO & { entryCount: number };

export function DialectsClient({
  regions,
  varieties,
  regionalStats,
}: {
  regions: TagWithCount[];
  varieties: TagWithCount[];
  regionalStats: RegionalDbStats[];
}) {
  const { locale, dir } = useApp();
  const [selectedRegionCode, setSelectedRegionCode] = useState<string>('yemen');
  const Chevron = dir === 'rtl' ? ChevronLeft : ChevronRight;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8 space-y-8">
      <header className="space-y-2 border-b border-border/80 pb-5">
        <p className="font-mono text-xs text-bronze">
          {locale === 'ar'
            ? `${regions.length} مناطق · ${varieties.length} تنوعات`
            : `${regions.length} Regions · ${varieties.length} Varieties`}
        </p>
        <h1 className="font-arabic-display text-3xl sm:text-4xl font-bold leading-snug text-foreground">
          {locale === 'ar'
            ? 'اللهجات والمناطق الجغرافية'
            : 'Dialects & Geographic Regions'}
        </h1>
        <p className="text-sm text-muted-foreground max-w-2xl leading-relaxed">
          {locale === 'ar'
            ? 'لا تُدمج اللهجات في الفصحى ولا تُقاس بوصفها أخطاءً؛ يحتفظ كل استعمال لهجي بوسمه الإقليمي والاجتماعي ومصادره الميدانية.'
            : 'Dialects are never collapsed into Modern Standard Arabic or framed as errors; each usage retains its regional, social, and field-source tagging.'}
        </p>
      </header>

      <DialectGeoHeatmap
        tags={regions}
        regionalStats={regionalStats}
        selectedCode={selectedRegionCode}
        onSelectRegion={setSelectedRegionCode}
      />

      <section className="space-y-4 pt-4">
        <h2 className="text-sm font-semibold text-foreground">
          {locale === 'ar' ? 'المناطق الجغرافية المفهرسة' : 'Indexed Geographic Regions'}
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {regions.map((rg) => {
            const primary = locale === 'ar' ? rg.labelAr : rg.labelEn ?? rg.labelAr;
            const secondary = locale === 'ar' ? rg.labelEn : rg.labelAr;
            const desc = locale === 'ar' ? rg.descriptionAr : rg.descriptionEn ?? rg.descriptionAr;
            const isHighlighted = rg.code === selectedRegionCode;
            return (
              <Link
                key={rg.id}
                href={`/search?region=${encodeURIComponent(rg.code)}`}
                className={cn(
                  'group rounded-xl border bg-card p-5 transition-all select-none hover:border-foreground/25 hover:shadow-xs active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring space-y-1.5',
                  isHighlighted ? 'border-primary/60' : 'border-border/80'
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-foreground group-hover:text-primary transition-colors">
                    {primary}
                  </span>
                  <span className="inline-flex items-center gap-1 font-mono text-xs text-muted-foreground tabular-nums shrink-0">
                    <span>{rg.entryCount}</span>
                    <Chevron aria-hidden="true" className="h-3.5 w-3.5 opacity-60" />
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                  <span>{secondary}</span>
                  <span dir="ltr" className="font-mono text-[11px]">
                    {rg.code}
                  </span>
                </div>
                {desc && (
                  <p className="text-xs text-muted-foreground pt-1.5 leading-relaxed">
                    {desc}
                  </p>
                )}
              </Link>
            );
          })}
        </div>
      </section>

      <section className="space-y-4 pt-2">
        <h2 className="text-sm font-semibold text-foreground">
          {locale === 'ar' ? 'التنوعات اللهجية' : 'Linguistic Varieties'}
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {varieties.map((v) => {
            const primary = locale === 'ar' ? v.labelAr : v.labelEn ?? v.labelAr;
            const secondary = locale === 'ar' ? v.labelEn : v.labelAr;
            const desc = locale === 'ar' ? v.descriptionAr : v.descriptionEn ?? v.descriptionAr;
            return (
              <div
                key={v.id}
                className="rounded-xl border border-border/80 bg-card p-5 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-foreground">{primary}</p>
                  <span dir="ltr" className="font-mono text-[11px] text-muted-foreground">
                    {v.code}
                  </span>
                </div>
                <p className="text-[11px] text-muted-foreground">{secondary}</p>
                {desc && (
                  <p className="text-[11px] text-muted-foreground pt-1 leading-relaxed">
                    {desc}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
