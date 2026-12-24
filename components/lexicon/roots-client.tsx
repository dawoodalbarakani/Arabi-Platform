'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowUpLeft, ArrowUpRight, Search, X } from 'lucide-react';
import { useApp } from '@/components/providers/app-providers';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from '@/components/ui/pagination';
import { ARABIC_ALPHABET } from '@/lib/arabic/normalize';
import { classifyArabicRoot, MORPH_CLASS_META, type MorphClass } from '@/lib/arabic/root-classifier';
import { cn } from '@/lib/utils';

export interface RootSummaryRow {
  id: string;
  publicId: string;
  rootText: string;
  searchKey: string;
  rootType: string;
  entryCount: number;
  morphClass?: string | null;
  firstLetter?: string | null;
  glossAr?: string | null;
  glossEn?: string | null;
  sampleLemmas?: string[];
}

const PAGE_SIZE = 60;

type MorphFilterKey =
  | 'all'
  | 'sound'
  | 'hamzated'
  | 'geminate'
  | 'assimilated'
  | 'hollow'
  | 'defective'
  | 'doubly_weak'
  | 'quadriliteral';

export function RootsClient({ roots }: { roots: RootSummaryRow[] }) {
  const { locale, dir } = useApp();
  const [filter, setFilter] = useState('');
  const [letterFilter, setLetterFilter] = useState<string>('all');
  const [morphFilter, setMorphFilter] = useState<MorphFilterKey>('all');
  const [linkedOnly, setLinkedOnly] = useState(false);
  const [page, setPage] = useState(1);
  const OpenIcon = dir === 'rtl' ? ArrowUpLeft : ArrowUpRight;

  // Count roots per canonical first Arabic letter
  const letterCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const r of roots) {
      const letter = r.firstLetter ?? r.rootText.trim().charAt(0);
      counts.set(letter, (counts.get(letter) ?? 0) + 1);
    }
    return counts;
  }, [roots]);

  const morphCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const r of roots) {
      const mc = r.morphClass ?? classifyArabicRoot(r.rootText).morphClass;
      const bucket = mc === 'doubly_weak_sep' || mc === 'doubly_weak_adj' ? 'doubly_weak' : mc;
      counts.set(bucket, (counts.get(bucket) ?? 0) + 1);
    }
    return counts;
  }, [roots]);

  const filtered = useMemo(() => {
    const q = filter.trim();
    const qLower = q.toLowerCase();
    const compactQ = q.replace(/\s+/g, '');

    return roots.filter((r) => {
      if (linkedOnly && r.entryCount <= 0) return false;
      if (letterFilter !== 'all') {
        const fl = r.firstLetter ?? classifyArabicRoot(r.rootText).firstLetter;
        if (fl !== letterFilter) return false;
      }
      if (morphFilter !== 'all') {
        const mc = r.morphClass ?? classifyArabicRoot(r.rootText).morphClass;
        if (morphFilter === 'doubly_weak') {
          if (mc !== 'doubly_weak_sep' && mc !== 'doubly_weak_adj') return false;
        } else if (mc !== morphFilter) {
          return false;
        }
      }
      if (!q) return true;
      return (
        r.rootText.includes(q) ||
        r.searchKey.includes(q) ||
        r.rootText.replace(/\s+/g, '').includes(compactQ) ||
        r.publicId.toLowerCase().includes(qLower) ||
        (r.glossAr ? r.glossAr.includes(q) : false) ||
        (r.glossEn ? r.glossEn.toLowerCase().includes(qLower) : false) ||
        (r.sampleLemmas ? r.sampleLemmas.some((lem) => lem.includes(q)) : false)
      );
    });
  }, [roots, filter, letterFilter, morphFilter, linkedOnly]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const resetFilters = () => {
    setFilter('');
    setLetterFilter('all');
    setMorphFilter('all');
    setLinkedOnly(false);
    setPage(1);
  };

  const hasActiveFilters =
    filter.trim().length > 0 || letterFilter !== 'all' || morphFilter !== 'all' || linkedOnly;

  const morphOptions: Array<{ key: MorphFilterKey; labelAr: string; labelEn: string }> = [
    { key: 'all', labelAr: 'الكل', labelEn: 'All Classes' },
    { key: 'sound', labelAr: 'صحيح سالم', labelEn: 'Sound' },
    { key: 'hamzated', labelAr: 'مهموز', labelEn: 'Hamzated' },
    { key: 'geminate', labelAr: 'مضعّف', labelEn: 'Geminate' },
    { key: 'assimilated', labelAr: 'مثال', labelEn: 'Assimilated' },
    { key: 'hollow', labelAr: 'أجوف', labelEn: 'Hollow' },
    { key: 'defective', labelAr: 'ناقص', labelEn: 'Defective' },
    { key: 'doubly_weak', labelAr: 'لفيف', labelEn: 'Lafīf' },
    { key: 'quadriliteral', labelAr: 'رباعي مجرد', labelEn: 'Quadriliteral' },
  ];

  const getMorphLabel = (row: RootSummaryRow): string => {
    const mc = (row.morphClass ?? classifyArabicRoot(row.rootText).morphClass) as MorphClass;
    const meta = MORPH_CLASS_META[mc];
    if (!meta) return row.rootType === 'quadriliteral' ? (locale === 'ar' ? 'رباعي' : 'Quad') : (locale === 'ar' ? 'ثلاثي' : 'Tri');
    return locale === 'ar' ? meta.labelAr : meta.labelEn;
  };

  const visiblePages = useMemo(() => {
    const windowSize = 5;
    let start = Math.max(1, safePage - Math.floor(windowSize / 2));
    const end = Math.min(totalPages, start + windowSize - 1);
    start = Math.max(1, end - windowSize + 1);
    return Array.from({ length: end - start + 1 }, (_, i) => start + i);
  }, [safePage, totalPages]);

  return (
    <div dir={dir} className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8 space-y-6">
      {/* Masthead */}
      <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 border-b border-border/80 pb-5">
        <div className="space-y-2">
          <p className="font-mono text-xs text-bronze">
            {locale === 'ar'
              ? `قاعدة بيانات الجذور الصرفية · ${roots.length} جذر موثّق عبر جميع الحروف الهجائية الـ ٢٨`
              : `Morphological Root Registry · ${roots.length} Indexed Across 28 Letters`}
          </p>
          <h1 className="font-arabic-display text-3xl sm:text-4xl font-bold leading-snug text-foreground">
            {locale === 'ar' ? 'معجم الجذور الصرفية العربية' : 'Arabic Morphological Roots Database'}
          </h1>
          <p className="text-xs leading-relaxed text-muted-foreground max-w-2xl">
            {locale === 'ar'
              ? 'فهرس شامل للجذور الثلاثية والرباعية المصنّفة صرفياً (سالم، مهموز، مضعّف، مثال، أجوف، ناقص، لفيف، رباعي) مع الدلالة المحورية وأمثلة الاشتقاق.'
              : 'Browse authentic classical triliteral and quadrilateral Arabic roots classified by ṣarf morphology with bilingual core glosses and derived lemma samples.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div className="relative w-full sm:w-64">
            <Search className="absolute start-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
            <Input
              value={filter}
              onChange={(e) => {
                setFilter(e.target.value);
                setPage(1);
              }}
              placeholder={
                locale === 'ar'
                  ? 'ابحث بالجذر أو المعنى أو المشتق...'
                  : 'Search root, gloss, or lemma...'
              }
              className="h-9 ps-8 text-xs"
            />
          </div>
          <Button
            type="button"
            variant={linkedOnly ? 'default' : 'outline'}
            size="sm"
            onClick={() => {
              setLinkedOnly((prev) => !prev);
              setPage(1);
            }}
            className="h-9 text-xs"
          >
            {locale === 'ar' ? 'المرتبطة بمداخل فقط' : 'With ACL entries'}
          </Button>
          {hasActiveFilters && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={resetFilters}
              className="h-9 text-xs text-muted-foreground"
            >
              <X className="h-3.5 w-3.5" />
              <span>{locale === 'ar' ? 'مسح التصفية' : 'Clear'}</span>
            </Button>
          )}
        </div>
      </header>

      {/* 28-Letter Arabic Alphabet Filter Strip */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
          <span>{locale === 'ar' ? 'التصفية حسب الحرف الأول (الأبجدية العربية)' : 'Filter by initial radical (28 letters)'}</span>
          <span className="font-mono tabular-nums">
            {locale === 'ar'
              ? `عرض ${filtered.length} من ${roots.length}`
              : `Showing ${filtered.length} of ${roots.length}`}
          </span>
        </div>
        <div className="flex items-center gap-1 overflow-x-auto pb-1 no-scrollbar touch-pan-x">
          <button
            type="button"
            onClick={() => {
              setLetterFilter('all');
              setPage(1);
            }}
            className={cn(
              'shrink-0 min-h-[36px] rounded-md border px-2.5 text-xs font-medium transition-colors',
              letterFilter === 'all'
                ? 'border-primary bg-primary text-primary-foreground'
                : 'border-border bg-card text-foreground hover:bg-muted/60'
            )}
          >
            {locale === 'ar' ? 'الكل' : 'All'}
          </button>
          {ARABIC_ALPHABET.map((letter) => {
            const count = letterCounts.get(letter) ?? 0;
            const active = letterFilter === letter;
            return (
              <button
                key={letter}
                type="button"
                onClick={() => {
                  setLetterFilter(letter);
                  setPage(1);
                }}
                aria-label={`${letter} (${count})`}
                className={cn(
                  'shrink-0 min-h-[36px] min-w-[38px] rounded-md border px-2 flex flex-col items-center justify-center transition-colors',
                  active
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'border-border bg-card text-foreground hover:border-primary/40 hover:bg-muted/60'
                )}
              >
                <span className="font-arabic-display text-sm font-bold leading-none">{letter}</span>
                <span
                  className={cn(
                    'font-mono text-[9px] leading-tight tabular-nums mt-0.5',
                    active ? 'text-primary-foreground/85' : 'text-muted-foreground'
                  )}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Morphological Class Filter Bar */}
      <div className="flex flex-wrap items-center gap-1.5">
        {morphOptions.map((opt) => {
          const active = morphFilter === opt.key;
          const count = opt.key === 'all' ? roots.length : morphCounts.get(opt.key) ?? 0;
          return (
            <button
              key={opt.key}
              type="button"
              onClick={() => {
                setMorphFilter(opt.key);
                setPage(1);
              }}
              className={cn(
                'inline-flex min-h-[32px] items-center gap-1.5 rounded-md border px-2.5 text-[11px] font-medium transition-colors',
                active
                  ? 'border-bronze bg-bronze/15 text-foreground font-semibold'
                  : 'border-border bg-card/70 text-muted-foreground hover:text-foreground hover:border-bronze/40'
              )}
            >
              <span>{locale === 'ar' ? opt.labelAr : opt.labelEn}</span>
              <span className="font-mono text-[10px] opacity-75 tabular-nums">{count}</span>
            </button>
          );
        })}
      </div>

      {/* Root Grid */}
      {pageItems.length === 0 ? (
        <div className="rounded-lg border border-dashed border-border bg-card p-10 text-center space-y-2">
          <p className="text-sm font-medium text-foreground">
            {locale === 'ar' ? 'لا توجد جذور مطابقة لمعايير التصفية الحالية.' : 'No roots match your current filters.'}
          </p>
          <Button type="button" variant="outline" size="sm" onClick={resetFilters}>
            {locale === 'ar' ? 'إعادة ضبط التصفية' : 'Reset filters'}
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3.5">
          {pageItems.map((r) => (
            <Link
              key={r.id}
              href={`/root/${encodeURIComponent(r.rootText)}`}
              className="group rounded-xl border border-border/80 bg-card p-4 sm:p-5 transition-all select-none hover:border-foreground/25 hover:shadow-xs active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring flex flex-col justify-between gap-2.5 min-h-[140px]"
            >
              <div className="flex items-start justify-between gap-2">
                <span
                  className={cn(
                    'text-[11px] font-medium',
                    r.rootType === 'quadriliteral'
                      ? 'text-bronze'
                      : 'text-muted-foreground'
                  )}
                >
                  {getMorphLabel(r)}
                </span>
                <OpenIcon
                  aria-hidden="true"
                  className="h-3.5 w-3.5 text-muted-foreground/70 group-hover:text-primary shrink-0"
                />
              </div>

              <div className="space-y-1">
                <span className="font-arabic-display text-2xl font-bold leading-snug text-foreground group-hover:text-primary transition-colors block">
                  {r.rootText}
                </span>
                {(r.glossAr || r.glossEn) && (
                  <p className="text-[11px] leading-snug text-muted-foreground line-clamp-1">
                    {locale === 'ar' ? r.glossAr ?? r.glossEn : r.glossEn ?? r.glossAr}
                  </p>
                )}
              </div>

              <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-border/60 text-[10px] text-muted-foreground">
                <span dir="ltr" className="font-mono tabular-nums truncate">
                  {r.publicId}
                </span>
                <span
                  className={cn(
                    'font-medium tabular-nums shrink-0',
                    r.entryCount > 0 ? 'text-primary' : 'text-muted-foreground'
                  )}
                >
                  {r.entryCount > 0
                    ? locale === 'ar'
                      ? `${r.entryCount} ${r.entryCount === 1 ? 'مدخل' : r.entryCount === 2 ? 'مدخلان' : 'مداخل'}`
                      : `${r.entryCount} ${r.entryCount === 1 ? 'entry' : 'entries'}`
                    : locale === 'ar'
                      ? r.sampleLemmas?.length
                        ? `${r.sampleLemmas.length} مشتقات`
                        : 'مرجعي'
                      : r.sampleLemmas?.length
                        ? `${r.sampleLemmas.length} lemmas`
                        : 'Indexed'}
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p className="text-xs text-muted-foreground tabular-nums">
            {locale === 'ar'
              ? `صفحة ${safePage} من ${totalPages} (${filtered.length} جذر)`
              : `Page ${safePage} of ${totalPages} (${filtered.length} roots)`}
          </p>
          <Pagination className="w-auto mx-0">
            <PaginationContent>
              <PaginationItem>
                <PaginationPrevious
                  href="#"
                  onClick={(e) => {
                    e.preventDefault();
                    setPage((p) => Math.max(1, p - 1));
                  }}
                  aria-disabled={safePage === 1}
                  className={safePage === 1 ? 'pointer-events-none opacity-50' : ''}
                />
              </PaginationItem>
              {visiblePages.map((pNum) => (
                <PaginationItem key={pNum}>
                  <PaginationLink
                    href="#"
                    isActive={pNum === safePage}
                    onClick={(e) => {
                      e.preventDefault();
                      setPage(pNum);
                    }}
                  >
                    {pNum}
                  </PaginationLink>
                </PaginationItem>
              ))}
              <PaginationItem>
                <PaginationNext
                  href="#"
                  onClick={(e) => {
                    e.preventDefault();
                    setPage((p) => Math.min(totalPages, p + 1));
                  }}
                  aria-disabled={safePage === totalPages}
                  className={safePage === totalPages ? 'pointer-events-none opacity-50' : ''}
                />
              </PaginationItem>
            </PaginationContent>
          </Pagination>
        </div>
      )}
    </div>
  );
}
