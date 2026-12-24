'use client';

import React, { useMemo, useState } from 'react';
import { ExternalLink, Search } from 'lucide-react';
import { useApp } from '@/components/providers/app-providers';
import { Input } from '@/components/ui/input';
import { RIGHTS_STATUS_LABELS, SOURCE_TYPE_LABELS } from '@/lib/acl/constants';
import type { SourceDTO, SourceType } from '@/lib/acl/types';

type SourceRow = SourceDTO & { entryCount: number; attestationCount: number };

export function SourcesClient({ sources }: { sources: SourceRow[] }) {
  const { locale } = useApp();
  const [filter, setFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState<SourceType | 'all'>('all');

  const availableTypes = useMemo(() => {
    return Array.from(new Set(sources.map((s) => s.sourceType)));
  }, [sources]);

  const filtered = useMemo(() => {
    const q = filter.trim().toLowerCase();
    return sources.filter((s) => {
      if (typeFilter !== 'all' && s.sourceType !== typeFilter) return false;
      if (!q) return true;
      return (
        s.title.toLowerCase().includes(q) ||
        (s.creator ?? '').toLowerCase().includes(q) ||
        s.publicId.toLowerCase().includes(q)
      );
    });
  }, [sources, filter, typeFilter]);

  return (
    <div className="mx-auto max-w-7xl px-3 py-5 sm:px-6 sm:py-6 lg:px-8 space-y-4">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-border pb-3">
        <div className="space-y-1">
          <p className="font-mono text-[11px] text-bronze">
            {locale === 'ar'
              ? `السجل الببليوغرافي · ${sources.length} مصدراً`
              : `BIBLIOGRAPHIC REGISTRY · ${sources.length} SOURCES`}
          </p>
          <h1 className="font-arabic-display text-2xl sm:text-3xl font-bold leading-snug text-foreground">
            {locale === 'ar'
              ? 'سجل المصادر والمراجع والحقوق'
              : 'Sources, Citations & Rights Registry'}
          </h1>
          <p className="text-xs text-muted-foreground max-w-2xl">
            {locale === 'ar'
              ? 'تُحفظ المصادر ببياناتها الببليوغرافية وحالة حقوقها وترخيصها دون اختلاق اقتباسات أو نسب عبارات غير محققة.'
              : 'Sources preserve full bibliographic metadata and rights status without fabricating quotations or attributing unverified citations.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div className="relative w-full sm:w-52">
            <Search className="absolute start-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
            <Input
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              placeholder={locale === 'ar' ? 'بحث في المصادر...' : 'Filter sources...'}
              className="h-8 ps-8 text-xs"
            />
          </div>
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as SourceType | 'all')}
            aria-label={locale === 'ar' ? 'تصفية بنوع المصدر' : 'Filter by source type'}
            className="h-8 rounded-md border border-border bg-card px-2.5 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
          >
            <option value="all">{locale === 'ar' ? 'كل الأنواع' : 'All types'}</option>
            {availableTypes.map((st) => (
              <option key={st} value={st}>
                {SOURCE_TYPE_LABELS[st]?.[locale] ?? st}
              </option>
            ))}
          </select>
        </div>
      </header>

      <div className="divide-y divide-border rounded-lg border border-border bg-card overflow-hidden">
        {filtered.length === 0 ? (
          <p className="p-8 text-center text-xs text-muted-foreground">
            {locale === 'ar' ? 'لا توجد مصادر مطابقة.' : 'No matching sources found.'}
          </p>
        ) : (
          filtered.map((s) => (
            <article key={s.id} className="p-3.5 sm:p-4 space-y-1.5 hover:bg-muted/20 transition-colors">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span dir="ltr" className="font-mono font-semibold text-foreground tabular-nums">
                    {s.publicId}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {SOURCE_TYPE_LABELS[s.sourceType]?.[locale] ?? s.sourceType}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-medium text-bronze">
                    {RIGHTS_STATUS_LABELS[s.rightsStatus]?.[locale] ?? s.rightsStatus}
                  </span>
                  {s.publicationYear && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{s.publicationYear}</span>
                    </>
                  )}
                </div>
                <span className="font-mono tabular-nums">
                  {locale === 'ar'
                    ? `${s.entryCount} مداخل · ${s.attestationCount} شواهد`
                    : `${s.entryCount} entries · ${s.attestationCount} att.`}
                </span>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1">
                <h2 className="font-arabic-display text-lg font-bold leading-snug text-foreground">
                  {s.title}
                </h2>
                {s.creator && (
                  <p className="text-xs text-muted-foreground shrink-0">{s.creator}</p>
                )}
              </div>

              {s.citation && (
                <p className="text-[11px] leading-relaxed text-foreground/90 bg-muted/40 rounded px-2.5 py-1.5">
                  {s.citation}
                </p>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2">
                {s.reliabilityNote ? (
                  <p className="text-[11px] text-muted-foreground">{s.reliabilityNote}</p>
                ) : (
                  <span />
                )}
                {s.url && (
                  <a
                    href={s.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    dir="ltr"
                    className="inline-flex min-h-[32px] items-center gap-1 text-[11px] font-medium text-primary hover:underline break-all"
                  >
                    <span>{s.url}</span>
                    <ExternalLink className="h-3 w-3 shrink-0" />
                  </a>
                )}
              </div>
            </article>
          ))
        )}
      </div>
    </div>
  );
}
