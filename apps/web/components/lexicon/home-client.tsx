'use client';

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, ArrowRight, ChevronLeft, ChevronRight, Info, Layers, Search } from 'lucide-react';
import { motion } from 'motion/react';
import { useApp } from '@/components/providers/app-providers';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { EntryRowCard } from './entry-row-card';
import { ARABIC_ALPHABET } from '@/lib/arabic/normalize';
import type { EntrySummaryDTO, TagDTO } from '@/lib/acl/types';
import type { DashboardStats } from '@/lib/services/lexicon-service';
import { EDITORIAL_STATUS_LABELS } from '@/lib/acl/constants';
import { cn } from '@/lib/utils';

interface Suggestion {
  publicId: string;
  lemmaText: string;
  searchKey: string;
  roots: string[];
  primaryDefinitionAr: string | null;
  editorialStatus: string;
  matchMode?: string;
}

interface RootQuickJump {
  publicId: string;
  rootText: string;
  searchKey: string;
  entryCount: number;
  glossAr: string | null;
  glossEn: string | null;
  sampleLemmas: string[];
}

interface HomeClientProps {
  stats: DashboardStats;
  featured: EntrySummaryDTO[];
  roots: Array<{ rootText: string; searchKey: string; entryCount: number }>;
  domains: Array<TagDTO & { entryCount: number }>;
  regions: Array<TagDTO & { entryCount: number }>;
}

export function HomeClient({
  stats,
  featured,
  roots,
  domains,
  regions,
}: HomeClientProps) {
  const { t, locale, dir } = useApp();
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [mode, setMode] = useState<'conservative' | 'extended' | 'root' | 'exact'>('conservative');
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [morphRoots, setMorphRoots] = useState<RootQuickJump[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);

  const ArrowIcon = dir === 'rtl' ? ArrowLeft : ArrowRight;
  const RowChevron = dir === 'rtl' ? ChevronLeft : ChevronRight;

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 1) {
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/v1/search/suggestions?q=${encodeURIComponent(trimmed)}`
        );
        if (res.ok) {
          const data = (await res.json()) as {
            suggestions: Suggestion[];
            roots?: RootQuickJump[];
          };
          setSuggestions(data.suggestions ?? []);
          setMorphRoots(data.roots ?? []);
        }
      } catch {
        setSuggestions([]);
        setMorphRoots([]);
      }
    }, 150);
    return () => clearTimeout(timer);
  }, [query]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const qs = new URLSearchParams();
    if (query.trim()) qs.set('q', query.trim());
    qs.set('mode', mode);
    setShowSuggestions(false);
    router.push(`/search?${qs.toString()}`);
  };

  const modes: Array<{ id: typeof mode; label: string }> = [
    { id: 'conservative', label: t.home.modeConservative },
    { id: 'extended', label: t.home.modeExtended },
    { id: 'root', label: t.home.modeRoot },
    { id: 'exact', label: t.home.modeExact },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-14 lg:px-8 space-y-16 sm:space-y-24">
      {/* Precision Research Observatory Hero */}
      <section className="relative overflow-hidden rounded-2xl border border-border/80 bg-card/55 p-5 sm:p-8 lg:p-10">
        <div
          aria-hidden="true"
          className="acl-research-grid pointer-events-none absolute inset-0 opacity-75 [mask-image:linear-gradient(to_bottom,black_55%,transparent_100%)]"
        />
        <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-7 flex flex-col justify-center space-y-6 sm:space-y-7"
          >
            <div className="space-y-3 sm:space-y-4">
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
                <span className="font-medium text-bronze">{t.home.kicker}</span>
                <span aria-hidden="true" className="text-muted-foreground">·</span>
                <span dir="ltr" className="font-mono text-[11px] text-muted-foreground">
                  ACL-DATA v1.0
                </span>
              </div>
              <h1 className="font-arabic-display text-[2.2rem] sm:text-5xl lg:text-[3.25rem] font-bold leading-[1.35] text-foreground text-balance">
                {t.home.headline}
              </h1>
              <p className="max-w-xl text-sm sm:text-base font-normal leading-[1.8] text-muted-foreground">
                {t.home.subheading}
              </p>
            </div>

            {/* Search Form */}
            <form onSubmit={handleSubmit} className="relative space-y-3.5">
              <div className="flex flex-col sm:flex-row gap-2.5">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute start-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    value={query}
                    onChange={(e) => {
                      const val = e.target.value;
                      setQuery(val);
                      if (!val.trim()) {
                        setSuggestions([]);
                        setMorphRoots([]);
                      }
                      setShowSuggestions(true);
                    }}
                    onFocus={() => setShowSuggestions(true)}
                    onBlur={() => setTimeout(() => setShowSuggestions(false), 180)}
                    placeholder={t.home.searchPlaceholder}
                    aria-label={t.home.searchPlaceholder}
                    className="h-12 sm:h-13 rounded-xl ps-11 text-base bg-card border-border focus-visible:border-primary/70"
                  />

                  {showSuggestions && (suggestions.length > 0 || morphRoots.length > 0) && (
                    <div
                      role="listbox"
                      className="absolute inset-x-0 top-[calc(100%+6px)] z-30 rounded-xl border border-border bg-popover shadow-lg overflow-hidden max-h-[400px] overflow-y-auto"
                    >
                      {morphRoots.length > 0 && (
                        <div className="border-b border-border/80 bg-muted/35 px-3 py-2 space-y-1.5">
                          <p className="text-[10px] font-semibold text-muted-foreground flex items-center gap-1.5">
                            <Layers className="h-3 w-3 text-bronze" />
                            <span>
                              {locale === 'ar'
                                ? 'القفز السريع إلى الجذر الصرفي'
                                : 'Morphological Root Quick-Jump'}
                            </span>
                          </p>
                          <div className="flex flex-wrap gap-1.5">
                            {morphRoots.slice(0, 4).map((r) => (
                              <Link
                                key={r.publicId}
                                href={`/root/${encodeURIComponent(r.rootText)}`}
                                onPointerDown={(e) => e.preventDefault()}
                                className="inline-flex items-center gap-1.5 rounded-md border border-border bg-card px-2.5 py-1 text-xs hover:border-primary/50 hover:text-primary transition-colors"
                              >
                                <span className="font-arabic-display text-sm font-bold text-foreground">
                                  {r.rootText}
                                </span>
                                <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
                                  · {r.entryCount}
                                </span>
                              </Link>
                            ))}
                          </div>
                        </div>
                      )}

                      {suggestions.map((s) => (
                        <Link
                          key={s.publicId}
                          href={`/entry/${encodeURIComponent(s.publicId)}`}
                          onPointerDown={(e) => e.preventDefault()}
                          className="flex min-h-[56px] items-center justify-between gap-3 px-4 py-3 text-sm hover:bg-muted/60 active:bg-muted transition-colors border-b last:border-b-0 border-border/60"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="font-arabic-display text-lg font-bold text-foreground">
                                {s.lemmaText}
                              </span>
                              {s.roots[0] && (
                                <span className="text-xs text-muted-foreground">
                                  {s.roots[0]}
                                </span>
                              )}
                            </div>
                            {s.primaryDefinitionAr && (
                              <p className="text-xs text-muted-foreground truncate">
                                {s.primaryDefinitionAr}
                              </p>
                            )}
                          </div>
                          <span className="font-mono text-[11px] text-muted-foreground shrink-0 pt-0.5 tabular-nums">
                            {s.publicId}
                          </span>
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
                <Button type="submit" size="lg" className="h-12 sm:h-13 rounded-xl px-8 font-semibold">
                  {t.home.searchAction}
                </Button>
              </div>

              {/* Interactive Search Mode Segmented Bar */}
              <div
                role="group"
                aria-label={locale === 'ar' ? 'نمط البحث' : 'Search mode'}
                className="grid grid-cols-2 sm:inline-flex items-center gap-1 p-1 rounded-lg border border-border/75 bg-muted/65 max-w-full w-full sm:w-fit"
              >
                {modes.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    aria-pressed={mode === m.id}
                    onClick={() => setMode(m.id)}
                    className={cn(
                      'min-h-[38px] sm:min-h-[34px] rounded-md px-3 sm:px-3.5 py-1.5 text-xs font-medium text-center transition-all',
                      mode === m.id
                        ? 'bg-card text-foreground border border-border/70 shadow-2xs'
                        : 'text-muted-foreground hover:text-foreground border border-transparent'
                    )}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </form>

            <p className="flex items-start gap-2 text-xs leading-relaxed text-muted-foreground max-w-xl">
              <Info className="h-3.5 w-3.5 text-muted-foreground/80 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{t.home.demoNotice}</span>
            </p>
          </motion.div>

          {/* Right Architectural Specimen Plate */}
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-5 acl-archival-frame rounded-xl bg-card overflow-hidden flex flex-col"
          >
            <div className="relative min-h-[220px] lg:min-h-[260px] flex-1 w-full bg-muted">
              <Image
                src="/images/lexicon-archival-banner.jpg"
                alt={locale === 'ar' ? 'صفحات مخطوطة معجمية مفتوحة مع شريط فاصل أزرق' : 'Open archival lexicon manuscript pages with deep lapis ribbon'}
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 42vw"
                className="object-cover"
                referrerPolicy="no-referrer"
              />
            </div>
            <div className="border-t border-border bg-card px-5 py-4 space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
                <span dir="ltr" className="font-mono font-medium text-bronze">
                  ACL-ENTRY v1.0 · ACL-DATA v1.0
                </span>
                <span dir="ltr" className="font-mono tabular-nums">
                  SPECIMEN PLATE 01
                </span>
              </div>
              <p className="font-arabic-display text-base sm:text-lg font-bold leading-relaxed text-foreground">
                {locale === 'ar'
                  ? 'فصل النص الأصلي عن مفاتيح البحث والشواهد والفرضيات'
                  : 'Separating original source text, search keys, evidence, and hypotheses'}
              </p>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Numbered 4-Column Research Telemetry Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 rounded-xl border border-border/80 bg-card/70 overflow-hidden">
        {[
          { code: '01', label: t.home.statsEntries, value: stats.totalEntries, href: '/search' },
          { code: '02', label: t.home.statsSenses, value: stats.totalSenses, href: '/research' },
          { code: '03', label: t.home.statsRoots, value: stats.totalRoots, href: '/roots' },
          { code: '04', label: t.home.statsSources, value: stats.totalSources, href: '/sources' },
        ].map((metric, idx) => (
          <Link
            key={metric.label}
            href={metric.href}
            className={cn(
              'px-4 sm:px-6 py-5 sm:py-6 text-start transition-colors hover:bg-card active:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring border-border/75 select-none group',
              idx >= 2 && 'border-t lg:border-t-0',
              idx % 2 === 1 && 'border-s',
              idx > 0 && 'lg:border-s'
            )}
          >
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <span className="text-xs font-medium text-muted-foreground">{metric.label}</span>
              <span dir="ltr" className="font-mono text-[10px] font-medium text-bronze/90 tabular-nums">
                {metric.code}
              </span>
            </div>
            <p className="font-mono text-3xl sm:text-4xl font-semibold tabular-nums text-foreground group-hover:text-primary transition-colors">
              {metric.value}
            </p>
          </Link>
        ))}
      </section>

      {/* Alphabetical Index — always RTL so Arabic letters read أ → ي in both AR and EN modes */}
      <section className="space-y-5">
        <div className="flex items-center justify-between">
          <h2 className="font-arabic-display text-2xl font-bold leading-[1.4] text-foreground">
            {t.home.browseAlphabet}
          </h2>
          <Link
            href="/search"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:underline underline-offset-4"
          >
            {t.home.viewAll}
            <ArrowIcon className="h-3.5 w-3.5" />
          </Link>
        </div>
        <div
          dir="rtl"
          className="grid grid-cols-7 sm:grid-cols-14 lg:flex lg:flex-nowrap gap-1.5 sm:gap-2"
        >
          {ARABIC_ALPHABET.map((letter) => (
            <Link
              key={letter}
              href={`/search?letter=${encodeURIComponent(letter)}`}
              className="flex h-11 sm:h-10 lg:flex-1 min-w-0 items-center justify-center rounded-lg border border-border/80 bg-card font-arabic-display text-base font-semibold text-foreground transition-colors select-none hover:border-primary/50 hover:bg-accent/60 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {letter}
            </Link>
          ))}
        </div>
      </section>

      {/* Featured Entries */}
      <section className="space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="font-arabic-display text-2xl font-bold text-foreground">
            {t.home.featuredEntries}
          </h2>
          <Link
            href="/search"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:underline underline-offset-4"
          >
            {t.home.viewAll}
            <ArrowIcon className="h-3.5 w-3.5" />
          </Link>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {featured.map((entry) => (
            <EntryRowCard key={entry.id} entry={entry} />
          ))}
        </div>
      </section>

      {/* Roots, Domains & Dialects 3-Column Open Index */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-10 pt-8 border-t border-border/80">
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-arabic-display text-xl font-bold text-foreground">
              {t.home.browseRoots}
            </h2>
            <Link href="/roots" className="text-xs text-primary hover:underline">
              {t.home.viewAll}
            </Link>
          </div>
          <div className="divide-y divide-border border-t border-border">
            {roots.slice(0, 6).map((r) => (
              <Link
                key={r.searchKey}
                href={`/root/${encodeURIComponent(r.rootText)}`}
                className="flex min-h-[48px] items-center justify-between px-2 -mx-2 rounded-lg text-sm hover:bg-muted/40 hover:text-primary active:bg-muted/70 transition-colors"
              >
                <span className="font-arabic-display text-lg font-bold">{r.rootText}</span>
                <span className="inline-flex items-center gap-1.5 font-mono text-xs text-muted-foreground tabular-nums">
                  <span>{r.entryCount}</span>
                  <RowChevron aria-hidden="true" className="h-3.5 w-3.5 opacity-60" />
                </span>
              </Link>
            ))}
          </div>
        </div>

        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-arabic-display text-xl font-bold text-foreground">
              {t.home.browseDomains}
            </h2>
            <Link href="/domains" className="inline-flex min-h-[36px] items-center gap-1 text-xs font-medium text-primary hover:underline">
              {t.home.viewAll}
              <ArrowIcon className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="divide-y divide-border border-t border-border">
            {domains.slice(0, 6).map((d) => (
              <Link
                key={d.code}
                href={`/search?domain=${encodeURIComponent(d.code)}`}
                className="flex min-h-[48px] items-center justify-between px-2 -mx-2 rounded-lg text-sm hover:bg-muted/40 hover:text-primary active:bg-muted/70 transition-colors"
              >
                <span>{locale === 'ar' ? d.labelAr : d.labelEn ?? d.labelAr}</span>
                <span className="inline-flex items-center gap-1.5 font-mono text-xs text-muted-foreground tabular-nums shrink-0">
                  <span>{d.entryCount}</span>
                  <RowChevron aria-hidden="true" className="h-3.5 w-3.5 opacity-60" />
                </span>
              </Link>
            ))}
          </div>
        </div>

        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-arabic-display text-xl font-bold text-foreground">
              {t.home.browseDialects}
            </h2>
            <Link href="/dialects" className="inline-flex min-h-[36px] items-center gap-1 text-xs font-medium text-primary hover:underline">
              {t.home.viewAll}
              <ArrowIcon className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="divide-y divide-border border-t border-border">
            {regions.slice(0, 6).map((rg) => (
              <Link
                key={rg.code}
                href={`/search?region=${encodeURIComponent(rg.code)}`}
                className="flex min-h-[48px] items-center justify-between px-2 -mx-2 rounded-lg text-sm hover:bg-muted/40 hover:text-primary active:bg-muted/70 transition-colors"
              >
                <span>{locale === 'ar' ? rg.labelAr : rg.labelEn ?? rg.labelAr}</span>
                <span className="inline-flex items-center gap-1.5 font-mono text-xs text-muted-foreground tabular-nums shrink-0">
                  <span>{rg.entryCount}</span>
                  <RowChevron aria-hidden="true" className="h-3.5 w-3.5 opacity-60" />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Latest Editorial Updates */}
      <section className="space-y-5 pt-8 border-t border-border/80">
        <div className="flex items-center justify-between">
          <h2 className="font-arabic-display text-2xl font-bold text-foreground">
            {t.home.recentActivity}
          </h2>
          <Link href="/admin" className="text-xs font-medium text-primary hover:underline underline-offset-4">
            {t.nav.admin}
          </Link>
        </div>
        <div className="divide-y divide-border/70 border-y border-border/80">
          {Array.from(
            new Map(
              stats.recentEvents.map((ev) => [ev.entryPublicId ?? ev.id, ev])
            ).values()
          )
            .slice(0, 6)
            .map((ev) => {
              const inner = (
                <>
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 min-w-0">
                    <span className="font-arabic-display text-lg font-bold text-foreground">
                      {ev.entryLemma}
                    </span>
                    <span className="text-muted-foreground" aria-hidden="true">·</span>
                    <span className="text-xs text-muted-foreground">
                      {ev.toStatus
                        ? EDITORIAL_STATUS_LABELS[ev.toStatus as keyof typeof EDITORIAL_STATUS_LABELS]?.[locale] ?? ev.toStatus
                        : ev.eventType}
                    </span>
                    {ev.note && (
                      <>
                        <span className="text-muted-foreground hidden sm:inline" aria-hidden="true">·</span>
                        <span className="text-xs text-muted-foreground basis-full sm:basis-auto">
                          {ev.note}
                        </span>
                      </>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 font-mono text-xs text-muted-foreground tabular-nums shrink-0">
                    <span>{ev.eventAt.slice(0, 10)}</span>
                    {ev.entryPublicId && (
                      <RowChevron aria-hidden="true" className="h-3.5 w-3.5 opacity-60" />
                    )}
                  </div>
                </>
              );

              return ev.entryPublicId ? (
                <Link
                  key={ev.id}
                  href={`/entry/${encodeURIComponent(ev.entryPublicId)}`}
                  className="flex min-h-[54px] flex-col sm:flex-row sm:items-center justify-between gap-1.5 px-2 -mx-2 rounded-lg py-3.5 text-sm hover:bg-card/90 active:bg-muted/60 transition-colors"
                >
                  {inner}
                </Link>
              ) : (
                <div
                  key={ev.id}
                  className="flex min-h-[54px] flex-col sm:flex-row sm:items-center justify-between gap-1.5 py-3.5 text-sm"
                >
                  {inner}
                </div>
              );
            })}
        </div>
      </section>
    </div>
  );
}
