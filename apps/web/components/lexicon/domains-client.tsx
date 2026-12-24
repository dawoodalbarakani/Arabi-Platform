'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight, Search } from 'lucide-react';
import { useApp } from '@/components/providers/app-providers';
import { Input } from '@/components/ui/input';
import type { TagDTO } from '@/lib/acl/types';

type TagWithCount = TagDTO & { entryCount: number };

export function DomainsClient({ domains }: { domains: TagWithCount[] }) {
  const { locale, dir } = useApp();
  const [filter, setFilter] = useState('');
  const Chevron = dir === 'rtl' ? ChevronLeft : ChevronRight;

  const filtered = useMemo(() => {
    const q = filter.trim().toLowerCase();
    if (!q) return domains;
    return domains.filter(
      (d) =>
        d.labelAr.toLowerCase().includes(q) ||
        (d.labelEn ?? '').toLowerCase().includes(q) ||
        d.code.toLowerCase().includes(q)
    );
  }, [domains, filter]);

  return (
    <div className="mx-auto max-w-7xl px-3 py-5 sm:px-6 sm:py-6 lg:px-8 space-y-4">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-border pb-3">
        <div className="space-y-1">
          <p className="font-mono text-[11px] text-bronze">
            {locale === 'ar'
              ? `التصنيف الدلالي · ${domains.length} مجالاً`
              : `CONTROLLED VOCABULARY · ${domains.length} DOMAINS`}
          </p>
          <h1 className="font-arabic-display text-2xl sm:text-3xl font-bold leading-snug text-foreground">
            {locale === 'ar' ? 'المجالات التخصصية والمعرفية' : 'Subject Domains'}
          </h1>
          <p className="text-xs text-muted-foreground max-w-2xl">
            {locale === 'ar'
              ? 'تُوسم المعاني والمصطلحات بمجالات معرفية قياسية لتسهيل البحث الدلالي والاصطلاحي المتخصص.'
              : 'Senses and specialized terminology are tagged with controlled subject vocabularies for precise semantic filtering.'}
          </p>
        </div>
        <div className="relative w-full sm:w-56 shrink-0">
          <Search className="absolute start-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
          <Input
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder={locale === 'ar' ? 'تصفية المجال...' : 'Filter domains...'}
            className="h-8 ps-8 text-xs"
          />
        </div>
      </header>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((d) => {
          const primaryLabel = locale === 'ar' ? d.labelAr : d.labelEn ?? d.labelAr;
          const secondaryLabel = locale === 'ar' ? d.labelEn : d.labelAr;
          const desc =
            locale === 'ar'
              ? d.descriptionAr
              : d.descriptionEn ?? d.descriptionAr;
          return (
            <Link
              key={d.id}
              href={`/search?domain=${encodeURIComponent(d.code)}`}
              className="group rounded-xl border border-border/80 bg-card p-5 transition-all select-none hover:border-foreground/25 hover:shadow-xs active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring space-y-1.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-foreground group-hover:text-primary transition-colors">
                  {primaryLabel}
                </span>
                <span className="inline-flex items-center gap-1 font-mono text-[11px] text-muted-foreground tabular-nums shrink-0">
                  <span>{d.entryCount}</span>
                  <Chevron aria-hidden="true" className="h-3.5 w-3.5 opacity-60" />
                </span>
              </div>
              <div className="flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
                <span>{secondaryLabel}</span>
                <span dir="ltr" className="font-mono text-[10px] opacity-80">
                  {d.code}
                </span>
              </div>
              {desc && (
                <p className="text-[11px] text-muted-foreground pt-1 leading-relaxed">
                  {desc}
                </p>
              )}
            </Link>
          );
        })}
      </div>
    </div>
  );
}
