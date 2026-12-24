'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { Layers, RotateCcw, Search, SlidersHorizontal, X } from 'lucide-react';
import { useApp } from '@/components/providers/app-providers';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { EntryRowCard } from './entry-row-card';
import {
  CERTAINTY_LABELS,
  EDITORIAL_STATUS_LABELS,
  POS_LABELS,
} from '@/lib/acl/constants';
import { ARABIC_ALPHABET } from '@/lib/arabic/normalize';
import type { EntrySummaryDTO, TagDTO } from '@/lib/acl/types';

interface SearchClientProps {
  initialQuery: {
    q: string;
    mode: string;
    status: string;
    pos: string;
    domain: string;
    region: string;
    register: string;
    certainty: string;
    letter: string;
    root: string;
  };
  domains: Array<TagDTO & { entryCount: number }>;
  regions: Array<TagDTO & { entryCount: number }>;
  registers: Array<TagDTO & { entryCount: number }>;
}

export function SearchClient({
  initialQuery,
  domains,
  regions,
  registers,
}: SearchClientProps) {
  const { locale } = useApp();
  const router = useRouter();

  const [q, setQ] = useState(initialQuery.q);
  const [mode, setMode] = useState(initialQuery.mode || 'conservative');
  const [status, setStatus] = useState(initialQuery.status || 'all');
  const [pos, setPos] = useState(initialQuery.pos || 'all');
  const [domain, setDomain] = useState(initialQuery.domain || 'all');
  const [region, setRegion] = useState(initialQuery.region || 'all');
  const [register, setRegister] = useState(initialQuery.register || 'all');
  const [certainty, setCertainty] = useState(initialQuery.certainty || 'all');
  const [letter, setLetter] = useState(initialQuery.letter || 'all');
  const [root, setRoot] = useState(initialQuery.root || '');
  const [sheetOpen, setSheetOpen] = useState(false);

  const activeFilters = useMemo(() => {
    const chips: Array<{ key: string; label: string; onClear: () => void }> = [];
    if (root.trim()) {
      chips.push({
        key: 'root',
        label: locale === 'ar' ? `الجذر: ${root.trim()}` : `Root: ${root.trim()}`,
        onClear: () => setRoot(''),
      });
    }
    if (letter !== 'all') {
      chips.push({
        key: 'letter',
        label: locale === 'ar' ? `الحرف: ${letter}` : `Letter: ${letter}`,
        onClear: () => setLetter('all'),
      });
    }
    if (pos !== 'all') {
      chips.push({
        key: 'pos',
        label: POS_LABELS[pos as keyof typeof POS_LABELS]?.[locale] ?? pos,
        onClear: () => setPos('all'),
      });
    }
    if (domain !== 'all') {
      const found = domains.find((d) => d.code === domain);
      chips.push({
        key: 'domain',
        label: found ? (locale === 'ar' ? found.labelAr : found.labelEn ?? found.labelAr) : domain,
        onClear: () => setDomain('all'),
      });
    }
    if (region !== 'all') {
      const found = regions.find((r) => r.code === region);
      chips.push({
        key: 'region',
        label: found ? (locale === 'ar' ? found.labelAr : found.labelEn ?? found.labelAr) : region,
        onClear: () => setRegion('all'),
      });
    }
    if (register !== 'all') {
      const found = registers.find((r) => r.code === register);
      chips.push({
        key: 'register',
        label: found ? (locale === 'ar' ? found.labelAr : found.labelEn ?? found.labelAr) : register,
        onClear: () => setRegister('all'),
      });
    }
    if (certainty !== 'all') {
      chips.push({
        key: 'certainty',
        label: `${certainty} · ${CERTAINTY_LABELS[certainty as keyof typeof CERTAINTY_LABELS]?.[locale] ?? certainty}`,
        onClear: () => setCertainty('all'),
      });
    }
    if (status !== 'all') {
      chips.push({
        key: 'status',
        label: EDITORIAL_STATUS_LABELS[status as keyof typeof EDITORIAL_STATUS_LABELS]?.[locale] ?? status,
        onClear: () => setStatus('all'),
      });
    }
    return chips;
  }, [root, letter, pos, domain, region, register, certainty, status, domains, regions, registers, locale]);

  const activeFilterCount = activeFilters.length;

  const queryString = useMemo(() => {
    const sp = new URLSearchParams();
    if (q.trim()) sp.set('q', q.trim());
    if (mode !== 'conservative') sp.set('mode', mode);
    if (status !== 'all') sp.set('status', status);
    if (pos !== 'all') sp.set('pos', pos);
    if (domain !== 'all') sp.set('domain', domain);
    if (region !== 'all') sp.set('region', region);
    if (register !== 'all') sp.set('register', register);
    if (certainty !== 'all') sp.set('certainty', certainty);
    if (letter !== 'all') sp.set('letter', letter);
    if (root.trim()) sp.set('root', root.trim());
    sp.set('pageSize', '48');
    return sp.toString();
  }, [q, mode, status, pos, domain, region, register, certainty, letter, root]);

  const { data, isLoading, isError } = useQuery<{
    items: EntrySummaryDTO[];
    total: number;
  }>({
    queryKey: ['search', queryString],
    queryFn: async () => {
      const res = await fetch(`/api/v1/search?${queryString}`);
      if (!res.ok) throw new Error('Search failed');
      return res.json();
    },
  });

  const morphRootsQ = useQuery<{
    roots: Array<{
      publicId: string;
      rootText: string;
      searchKey: string;
      entryCount: number;
      glossAr: string | null;
      glossEn: string | null;
    }>;
  }>({
    queryKey: ['search-morph-roots', q.trim()],
    enabled: q.trim().length > 0,
    queryFn: async () => {
      const res = await fetch(`/api/v1/search/suggestions?q=${encodeURIComponent(q.trim())}`);
      if (!res.ok) return { roots: [] };
      return res.json();
    },
  });

  const handleReset = () => {
    setQ('');
    setMode('conservative');
    setStatus('all');
    setPos('all');
    setDomain('all');
    setRegion('all');
    setRegister('all');
    setCertainty('all');
    setLetter('all');
    setRoot('');
    router.replace('/search');
  };

  const renderFacetControls = (mobileLayout = false) => (
    <div className={mobileLayout ? 'grid grid-cols-1 gap-3' : 'grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3'}>
      <Select value={pos} onValueChange={setPos}>
        <SelectTrigger aria-label={locale === 'ar' ? 'القسم الكلامي' : 'POS'}>
          <SelectValue placeholder={locale === 'ar' ? 'القسم الكلامي' : 'POS'} />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">{locale === 'ar' ? 'كل الأقسام' : 'All POS'}</SelectItem>
          {Object.entries(POS_LABELS).map(([k, v]) => (
            <SelectItem key={k} value={k}>{v[locale]}</SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select value={domain} onValueChange={setDomain}>
        <SelectTrigger aria-label={locale === 'ar' ? 'المجال' : 'Domain'}>
          <SelectValue placeholder={locale === 'ar' ? 'المجال' : 'Domain'} />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">{locale === 'ar' ? 'كل المجالات' : 'All Domains'}</SelectItem>
          {domains.map((d) => (
            <SelectItem key={d.code} value={d.code}>
              {locale === 'ar' ? d.labelAr : d.labelEn ?? d.labelAr}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select value={region} onValueChange={setRegion}>
        <SelectTrigger aria-label={locale === 'ar' ? 'المنطقة' : 'Region'}>
          <SelectValue placeholder={locale === 'ar' ? 'المنطقة' : 'Region'} />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">{locale === 'ar' ? 'كل المناطق' : 'All Regions'}</SelectItem>
          {regions.map((rg) => (
            <SelectItem key={rg.code} value={rg.code}>
              {locale === 'ar' ? rg.labelAr : rg.labelEn ?? rg.labelAr}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select value={register} onValueChange={setRegister}>
        <SelectTrigger aria-label={locale === 'ar' ? 'المستوى الأسلوبي' : 'Register'}>
          <SelectValue placeholder={locale === 'ar' ? 'المستوى' : 'Register'} />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">{locale === 'ar' ? 'كل المستويات' : 'All Registers'}</SelectItem>
          {registers.map((rg) => (
            <SelectItem key={rg.code} value={rg.code}>
              {locale === 'ar' ? rg.labelAr : rg.labelEn ?? rg.labelAr}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select value={certainty} onValueChange={setCertainty}>
        <SelectTrigger aria-label={locale === 'ar' ? 'درجة اليقين' : 'Certainty'}>
          <SelectValue placeholder={locale === 'ar' ? 'اليقين' : 'Certainty'} />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">{locale === 'ar' ? 'كل الدرجات' : 'All E1–E5'}</SelectItem>
          {Object.entries(CERTAINTY_LABELS).map(([k, v]) => (
            <SelectItem key={k} value={k}>
              {k} · {v[locale]}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select value={status} onValueChange={setStatus}>
        <SelectTrigger aria-label={locale === 'ar' ? 'الحالة' : 'Status'}>
          <SelectValue placeholder={locale === 'ar' ? 'الحالة' : 'Status'} />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">{locale === 'ar' ? 'كل الحالات' : 'All Statuses'}</SelectItem>
          {Object.entries(EDITORIAL_STATUS_LABELS).map(([k, v]) => (
            <SelectItem key={k} value={k}>{v[locale]}</SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );

  const renderAlphabetStrip = () => (
    <div dir="rtl" className="grid grid-cols-7 sm:flex sm:flex-wrap items-center gap-1.5 sm:gap-1">
      <button
        type="button"
        onClick={() => setLetter('all')}
        className={`h-11 sm:h-7 px-2.5 text-xs font-medium rounded-lg sm:rounded-md border transition-all active:scale-95 ${letter === 'all' ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-background text-muted-foreground hover:text-foreground'}`}
      >
        {locale === 'ar' ? 'الكل' : 'All'}
      </button>
      {ARABIC_ALPHABET.map((l) => (
        <button
          key={l}
          type="button"
          onClick={() => setLetter(letter === l ? 'all' : l)}
          className={`h-11 sm:h-7 sm:w-7 text-base sm:text-xs font-arabic-display font-bold rounded-lg sm:rounded-md border transition-all active:scale-95 ${letter === l ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-background text-foreground hover:border-primary'}`}
        >
          {l}
        </button>
      ))}
    </div>
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8 space-y-8 sm:space-y-10">
      <div className="space-y-2">
        <h1 className="font-arabic-display text-3xl sm:text-4xl font-bold leading-[1.45] text-foreground">
          {locale === 'ar' ? 'البحث المعجمي المتقدم' : 'Advanced Lexicon Search'}
        </h1>
        <p className="text-sm text-muted-foreground max-w-2xl leading-relaxed">
          {locale === 'ar'
            ? 'يدعم البحث المحافظ غير المشكول، والمطابقة الحرفية، والبحث الموسّع التقريبي، والبحث بالجذر والصيغ والمعاني.'
            : 'Supports diacritic-insensitive conservative search, exact original match, extended fuzzy retrieval, root lookup, and definition search.'}
        </p>
      </div>

      {/* Filter Toolbar — compact mobile bar + bottom Sheet on < lg, full inline toolbar on lg+ */}
      <div className="rounded-2xl border border-border/80 bg-card p-5 sm:p-6 space-y-5">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
          <div className="relative lg:col-span-6">
            <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={
                locale === 'ar'
                  ? 'ابحث بكلمة أو جذر أو معرف مثل ACL-LEX-000001...'
                  : 'Enter word, form, definition, or ACL ID...'
              }
              aria-label={locale === 'ar' ? 'عبارة البحث' : 'Search query'}
              className="ps-9 pe-11"
            />
            {q && (
              <button
                type="button"
                onClick={() => setQ('')}
                aria-label={locale === 'ar' ? 'مسح البحث' : 'Clear search'}
                className="absolute end-1 top-1/2 -translate-y-1/2 inline-flex h-9 w-9 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground active:scale-90"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <div className="hidden lg:block lg:col-span-3">
            <Input
              value={root}
              onChange={(e) => setRoot(e.target.value)}
              placeholder={locale === 'ar' ? 'تصفية بالجذر (مثل: ك ت ب)' : 'Filter by root (e.g. ك ت ب)'}
              aria-label={locale === 'ar' ? 'الجذر' : 'Root filter'}
            />
          </div>

          <div className="flex items-center gap-2 lg:col-span-3">
            <div className="flex-1">
              <Select value={mode} onValueChange={setMode}>
                <SelectTrigger aria-label={locale === 'ar' ? 'نمط البحث' : 'Search mode'}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="conservative">{locale === 'ar' ? 'محافظ (بلا تشكيل)' : 'Conservative'}</SelectItem>
                  <SelectItem value="extended">{locale === 'ar' ? 'موسّع (تقريبي)' : 'Extended / Fuzzy'}</SelectItem>
                  <SelectItem value="exact">{locale === 'ar' ? 'مطابقة حرفية' : 'Exact Original'}</SelectItem>
                  <SelectItem value="root">{locale === 'ar' ? 'بحث بالجذر' : 'By Root'}</SelectItem>
                  <SelectItem value="definition">{locale === 'ar' ? 'بحث في التعريف' : 'In Definitions'}</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
              <SheetTrigger asChild>
                <Button type="button" variant="outline" className="lg:hidden shrink-0 min-h-[44px]">
                  <SlidersHorizontal className="h-4 w-4" />
                  <span>{locale === 'ar' ? 'التصفية' : 'Filters'}</span>
                  {activeFilterCount > 0 && (
                    <Badge variant="default" className="px-1.5 py-0 text-[10px] tabular-nums">
                      {activeFilterCount}
                    </Badge>
                  )}
                </Button>
              </SheetTrigger>
              <SheetContent
                side="bottom"
                closeLabel={locale === 'ar' ? 'إغلاق التصفية' : 'Close filters'}
              >
                <SheetHeader>
                  <SheetTitle>
                    {locale === 'ar' ? 'تصفية نتائج المعجم' : 'Filter Lexicon Results'}
                  </SheetTitle>
                  <SheetDescription>
                    {locale === 'ar'
                      ? 'اضبط الجذر والقسم الكلامي والمجال والمنطقة ودرجة اليقين.'
                      : 'Narrow by root, POS, domain, region, register, certainty, or status.'}
                  </SheetDescription>
                </SheetHeader>

                <div className="overflow-y-auto space-y-4 px-1 py-2">
                  <div className="space-y-2">
                    <label className="block text-xs font-medium text-muted-foreground">
                      {locale === 'ar' ? 'الجذر الصرفي' : 'Root'}
                    </label>
                    <Input
                      value={root}
                      onChange={(e) => setRoot(e.target.value)}
                      placeholder={locale === 'ar' ? 'مثل: ك ت ب' : 'e.g. ك ت ب'}
                    />
                  </div>
                  {renderFacetControls(true)}
                  <div className="space-y-2 pt-2 border-t border-border">
                    <p className="text-xs font-medium text-muted-foreground">
                      {locale === 'ar' ? 'الحرف الأول' : 'Initial Letter'}
                    </p>
                    {renderAlphabetStrip()}
                  </div>
                </div>

                <SheetFooter>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      handleReset();
                      setSheetOpen(false);
                    }}
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>{locale === 'ar' ? 'إعادة ضبط' : 'Reset'}</span>
                  </Button>
                  <Button type="button" onClick={() => setSheetOpen(false)}>
                    {locale === 'ar'
                      ? `عرض النتائج (${data?.total ?? 0})`
                      : `Show results (${data?.total ?? 0})`}
                  </Button>
                </SheetFooter>
              </SheetContent>
            </Sheet>
          </div>
        </div>

        <div className="hidden lg:block space-y-4">
          {renderFacetControls(false)}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-border/60">
            {renderAlphabetStrip()}
            <Button type="button" variant="ghost" size="sm" onClick={handleReset}>
              <RotateCcw className="h-3.5 w-3.5" />
              <span>{locale === 'ar' ? 'إعادة ضبط' : 'Reset'}</span>
            </Button>
          </div>
        </div>

        {/* Morphological Root Quick-Jump Bar */}
        {q.trim().length > 0 && (morphRootsQ.data?.roots?.length ?? 0) > 0 && (
          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-border/60 text-xs">
            <span className="inline-flex items-center gap-1.5 text-muted-foreground font-medium">
              <Layers className="h-3.5 w-3.5 text-bronze" />
              <span>
                {locale === 'ar' ? 'جذور صرفية مرشّحة:' : 'Candidate roots:'}
              </span>
            </span>
            {morphRootsQ.data?.roots.slice(0, 5).map((r) => (
              <div
                key={r.publicId}
                className="inline-flex items-center rounded-md border border-border bg-background overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => setRoot(r.rootText)}
                  className="px-2.5 py-1 hover:bg-muted/60 hover:text-primary transition-colors flex items-center gap-1.5"
                >
                  <span className="font-arabic-display text-sm font-bold text-foreground">
                    {r.rootText}
                  </span>
                  <span className="font-mono text-[10px] text-muted-foreground tabular-nums">
                    ({r.entryCount})
                  </span>
                </button>
                <Link
                  href={`/root/${encodeURIComponent(r.rootText)}`}
                  title={locale === 'ar' ? `فتح شجرة الجذر ${r.rootText}` : `Open root ${r.rootText}`}
                  className="border-s border-border px-2 py-1 text-[11px] text-primary hover:bg-primary/10 transition-colors"
                >
                  {locale === 'ar' ? 'صفحة الجذر' : 'Root view'}
                </Link>
              </div>
            ))}
          </div>
        )}

        {/* Removable active filter summary (only shown when user selects filters) */}
        {activeFilters.length > 0 && (
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-1 lg:hidden snap-x touch-pan-x">
            {activeFilters.map((chip) => (
              <button
                key={chip.key}
                type="button"
                onClick={chip.onClear}
                className="inline-flex min-h-[34px] snap-start items-center gap-1.5 rounded-lg border border-primary/30 bg-primary/8 px-2.5 py-1 text-xs font-medium text-primary whitespace-nowrap shrink-0 active:scale-95 transition-transform"
                aria-label={locale === 'ar' ? `إزالة ${chip.label}` : `Remove ${chip.label}`}
              >
                <span>{chip.label}</span>
                <X className="h-3 w-3 opacity-80" />
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Results */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
          <div className="flex items-center gap-2">
            <span className="tabular-nums font-medium text-foreground">
              {isLoading
                ? locale === 'ar' ? 'جارٍ البحث...' : 'Searching...'
                : locale === 'ar'
                ? `النتائج: ${data?.total ?? 0} مدخل`
                : `Results: ${data?.total ?? 0} entries`}
            </span>
            {activeFilterCount > 0 && (
              <button
                type="button"
                onClick={handleReset}
                className="text-primary hover:underline inline-flex items-center gap-1"
              >
                <RotateCcw className="h-3 w-3" />
                <span>{locale === 'ar' ? 'مسح التصفية' : 'Clear filters'}</span>
              </button>
            )}
          </div>
          {mode === 'extended' && (
            <span className="text-bronze">
              {locale === 'ar'
                ? 'تنبيه: البحث الموسّع يعرض مطابقات تقريبية للبحث فقط.'
                : 'Notice: Extended mode shows approximate search matches only.'}
            </span>
          )}
        </div>

        {isError ? (
          <div className="rounded-xl border border-border bg-card p-8 text-center text-sm text-destructive">
            {locale === 'ar' ? 'تعذّر تحميل النتائج. يرجى المحاولة مجدداً.' : 'Could not load results.'}
          </div>
        ) : isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="rounded-xl border border-border bg-card p-5 space-y-3">
                <Skeleton className="h-3.5 w-36" />
                <Skeleton className="h-7 w-24" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-2/3" />
                <Skeleton className="h-3 w-full mt-3" />
              </div>
            ))}
          </div>
        ) : (data?.items ?? []).length === 0 ? (
          <div className="rounded-xl border border-border bg-card p-12 text-center space-y-3">
            <p className="font-medium text-foreground">
              {locale === 'ar' ? 'لا توجد مداخل مطابقة للمعايير المحددة.' : 'No matching entries found.'}
            </p>
            <p className="text-xs text-muted-foreground">
              {locale === 'ar'
                ? 'جرّب التبديل إلى «بحث موسّع» أو إعادة ضبط التصفية.'
                : 'Try switching to Extended mode or resetting filters.'}
            </p>
            <Button type="button" variant="outline" size="sm" onClick={handleReset}>
              <RotateCcw className="h-3.5 w-3.5" />
              <span>{locale === 'ar' ? 'إعادة ضبط البحث' : 'Reset search'}</span>
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {(data?.items ?? []).map((entry) => (
              <EntryRowCard key={entry.id} entry={entry} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
