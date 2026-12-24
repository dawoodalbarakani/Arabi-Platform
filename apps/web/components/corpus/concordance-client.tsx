'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  BookOpen,
  Check,
  Copy,
  ExternalLink,
  Feather,
  Filter,
  Layers,
  Quote,
  RotateCcw,
  Search,
} from 'lucide-react';
import { toast } from 'sonner';
import { useApp } from '@/components/providers/app-providers';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  CLASSICAL_CITATIONS_CORPUS,
  LEXICON_WORKS_META,
  ERA_META,
  GENRE_META,
  formatAcademicCitation,
  searchConcordance,
  type AttestationEra,
  type CitationGenre,
  type ClassicalCitation,
  type ClassicalLexiconWork,
} from '@/lib/corpus/concordance';
import { cn } from '@/lib/utils';

export function ConcordanceClient() {
  const { locale, dir } = useApp();
  const [query, setQuery] = useState('');
  const [selectedRoot, setSelectedRoot] = useState<string>('all');
  const [selectedWork, setSelectedWork] = useState<ClassicalLexiconWork | 'all'>('all');
  const [selectedEra, setSelectedEra] = useState<AttestationEra | 'all'>('all');
  const [selectedGenre, setSelectedGenre] = useState<CitationGenre | 'all'>('all');
  const [poeticOnly, setPoeticOnly] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const availableRoots = useMemo(() => {
    return Array.from(new Set(CLASSICAL_CITATIONS_CORPUS.map((c) => c.root)));
  }, []);

  const searchResult = useMemo(() => {
    return searchConcordance({
      query,
      root: selectedRoot === 'all' ? undefined : selectedRoot,
      work: selectedWork,
      era: selectedEra,
      genre: selectedGenre,
      poeticOnly,
    });
  }, [query, selectedRoot, selectedWork, selectedEra, selectedGenre, poeticOnly]);

  const handleCopyCitation = async (citation: ClassicalCitation, format: 'traditional' | 'apa') => {
    const text = formatAcademicCitation(citation, format);
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(citation.id);
      toast.success(
        locale === 'ar'
          ? `تم نسخ الشاهد بنسق ${format === 'apa' ? 'APA 7' : 'التوثيق التراثي'}`
          : `Copied citation (${format.toUpperCase()})`
      );
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      toast.error(locale === 'ar' ? 'تعذّر النسخ' : 'Could not copy');
    }
  };

  const handleResetFilters = () => {
    setQuery('');
    setSelectedRoot('all');
    setSelectedWork('all');
    setSelectedEra('all');
    setSelectedGenre('all');
    setPoeticOnly(false);
  };

  return (
    <div dir={dir} className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8 space-y-8 sm:space-y-10">
      {/* Precision Observatory Header Plate */}
      <header className="acl-archival-frame relative rounded-2xl bg-card/80 p-6 sm:p-8 space-y-4 overflow-hidden">
        <div
          aria-hidden="true"
          className="acl-research-grid pointer-events-none absolute inset-0 opacity-40 [mask-image:linear-gradient(to_bottom,black_40%,transparent_100%)]"
        />
        <div className="relative flex flex-wrap items-center justify-between gap-3 text-xs text-muted-foreground border-b border-border/80 pb-3">
          <div className="flex flex-wrap items-center gap-2">
            <span dir="ltr" className="font-mono text-[11px] font-semibold text-bronze">
              CORPUS-CONCORDANCE v1.0
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono text-[11px] tabular-nums">
              {CLASSICAL_CITATIONS_CORPUS.length} {locale === 'ar' ? 'شاهد مسند' : 'citations'}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono text-[11px] tabular-nums">
              8 {locale === 'ar' ? 'معاجم أمهات' : 'classical lexica'}
            </span>
          </div>
          <Link
            href="/research"
            className="text-xs font-medium text-primary hover:underline underline-offset-4"
          >
            {locale === 'ar' ? 'بوابة الباحثين' : 'Research Portal'}
          </Link>
        </div>

        <div className="relative space-y-2">
          <h1 className="font-arabic-display text-3xl sm:text-4xl lg:text-5xl font-bold leading-[1.35] text-foreground">
            {locale === 'ar'
              ? 'محرك الشواهد وسياقات الاستخدام التراثية'
              : 'Classical Lexicographic Corpus Concordance'}
          </h1>
          <p className="max-w-3xl text-sm sm:text-base leading-relaxed text-muted-foreground">
            {locale === 'ar'
              ? 'محرك بحث نصوص واستكشاف سياقي يربط مواد المعجم بشواهده الحية من أمهات المعاجم (العين، مقاييس اللغة، الصحاح، أساس البلاغة، لسان العرب، وتاج العروس) مع توثيق الأوزان الشعرية والعصور التاريخية.'
              : 'Explore authentic textual attestations, poetic meters, and lexicographical commentary extracted directly from foundational classical Arabic dictionaries.'}
          </p>
        </div>

        {/* Live Filter Console */}
        <div className="relative space-y-3 pt-2">
          <div className="flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={
                  locale === 'ar'
                    ? 'ابحث في نصوص الشواهد، أو المؤلفين، أو الشعراء، أو المعاني...'
                    : 'Search citation text, authors, poets, or themes...'
                }
                className="h-11 ps-10 rounded-xl bg-card border-border"
              />
            </div>
            {query && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setQuery('')}
                className="h-11 px-3"
              >
                {locale === 'ar' ? 'مسح' : 'Clear'}
              </Button>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-2.5 text-xs">
            {/* Root Select */}
            <Select value={selectedRoot} onValueChange={setSelectedRoot}>
              <SelectTrigger className="h-9 bg-card text-xs">
                <SelectValue placeholder={locale === 'ar' ? 'الجذر الصرفي' : 'Root'} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all" className="text-xs">
                  {locale === 'ar' ? 'جميع الجذور' : 'All Roots'}
                </SelectItem>
                {availableRoots.map((r) => (
                  <SelectItem key={r} value={r} className="text-xs font-arabic-display font-bold">
                    {r}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* Work Select */}
            <Select
              value={selectedWork}
              onValueChange={(w) => setSelectedWork(w as ClassicalLexiconWork | 'all')}
            >
              <SelectTrigger className="h-9 bg-card text-xs">
                <SelectValue placeholder={locale === 'ar' ? 'المعجم المرجع' : 'Lexicon'} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all" className="text-xs">
                  {locale === 'ar' ? 'جميع المعاجم' : 'All Lexica'}
                </SelectItem>
                {Object.entries(LEXICON_WORKS_META).map(([key, meta]) => (
                  <SelectItem key={key} value={key} className="text-xs">
                    {meta.titleAr}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* Era Select */}
            <Select
              value={selectedEra}
              onValueChange={(e) => setSelectedEra(e as AttestationEra | 'all')}
            >
              <SelectTrigger className="h-9 bg-card text-xs">
                <SelectValue placeholder={locale === 'ar' ? 'الحقبة التاريخية' : 'Era'} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all" className="text-xs">
                  {locale === 'ar' ? 'جميع العصور' : 'All Eras'}
                </SelectItem>
                {Object.entries(ERA_META).map(([key, meta]) => (
                  <SelectItem key={key} value={key} className="text-xs">
                    {meta.labelAr}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* Genre Select */}
            <Select
              value={selectedGenre}
              onValueChange={(g) => setSelectedGenre(g as CitationGenre | 'all')}
            >
              <SelectTrigger className="h-9 bg-card text-xs">
                <SelectValue placeholder={locale === 'ar' ? 'نوع الشاهد' : 'Genre'} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all" className="text-xs">
                  {locale === 'ar' ? 'جميع الأنواع' : 'All Genres'}
                </SelectItem>
                {Object.entries(GENRE_META).map(([key, meta]) => (
                  <SelectItem key={key} value={key} className="text-xs">
                    {meta.labelAr}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* Poetic Switch / Reset */}
            <div className="col-span-2 sm:col-span-4 lg:col-span-1 flex items-center gap-2">
              <Button
                type="button"
                variant={poeticOnly ? 'secondary' : 'outline'}
                size="sm"
                onClick={() => setPoeticOnly((prev) => !prev)}
                className="h-9 flex-1 text-xs"
              >
                <Feather className={cn('h-3.5 w-3.5', poeticOnly && 'text-bronze')} />
                <span>{locale === 'ar' ? 'شعر فقط' : 'Poetry'}</span>
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                onClick={handleResetFilters}
                aria-label={locale === 'ar' ? 'إعادة تعيين' : 'Reset'}
                className="h-9 w-9 text-muted-foreground hover:text-foreground"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Results Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-muted-foreground border-b border-border/80 pb-3">
        <div className="flex items-center gap-2">
          <BookOpen className="h-4 w-4 text-bronze" />
          <span>
            {locale === 'ar'
              ? `عُثر على ${searchResult.total} شاهد مسند`
              : `Found ${searchResult.total} citations`}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-3 font-mono text-[11px] tabular-nums">
          <span>
            {searchResult.facets.byGenre['poetry'] ?? 0} {locale === 'ar' ? 'شعر' : 'poetry'}
          </span>
          <span aria-hidden="true">·</span>
          <span>
            {searchResult.facets.byGenre['lexicography'] ?? 0}{' '}
            {locale === 'ar' ? 'تأصيل' : 'lexicography'}
          </span>
          <span aria-hidden="true">·</span>
          <span>
            {searchResult.facets.byGenre['hadith_athar'] ?? 0}{' '}
            {locale === 'ar' ? 'أثر' : 'tradition'}
          </span>
        </div>
      </div>

      {/* Citations Grid */}
      <div className="space-y-4">
        {searchResult.items.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border bg-card/60 p-12 text-center space-y-3">
            <Quote className="mx-auto h-8 w-8 text-muted-foreground/50" />
            <p className="font-arabic-display text-lg font-bold text-foreground">
              {locale === 'ar' ? 'لم يتم العثور على شواهد مطابقة' : 'No matching citations found'}
            </p>
            <p className="text-xs text-muted-foreground max-w-sm mx-auto">
              {locale === 'ar'
                ? 'جرّب توسيع شروط البحث أو اختيار معجم أو جذر آخر.'
                : 'Try adjusting your search query, root, or lexicon filter.'}
            </p>
            <Button type="button" variant="outline" size="sm" onClick={handleResetFilters}>
              {locale === 'ar' ? 'إعادة ضبط التصفية' : 'Reset filters'}
            </Button>
          </div>
        ) : (
          searchResult.items.map((citation) => {
            const isCopied = copiedId === citation.id;
            return (
              <article
                key={citation.id}
                className="acl-entry-slip acl-archival-frame rounded-xl bg-card p-5 sm:p-6 space-y-3.5 transition-all select-none hover:border-primary/45"
              >
                {/* Meta Top Line */}
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground border-b border-border/70 pb-2.5">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                    <span dir="ltr" className="font-mono text-[11px] font-semibold text-foreground/80 tabular-nums">
                      {citation.id}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-semibold text-foreground">
                      {citation.workTitleAr}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="text-muted-foreground">
                      {citation.authorAr} ({citation.authorDeathHijri} هـ)
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono text-[11px] tabular-nums">
                      {locale === 'ar'
                        ? `مج ${citation.volume}، ص ${citation.page}`
                        : `Vol ${citation.volume}, p. ${citation.page}`}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[11px] font-medium text-bronze">
                      {citation.eraLabelAr}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="text-[11px] text-foreground font-medium">
                      {citation.genreLabelAr}
                    </span>
                  </div>
                </div>

                {/* Excerpt Body */}
                <div className="space-y-2">
                  <blockquote
                    dir="rtl"
                    className="font-arabic-display text-xl sm:text-2xl font-bold leading-[1.6] text-foreground text-right"
                  >
                    «{citation.matchedExcerpt}»
                  </blockquote>

                  {citation.poeticMeter && (
                    <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground pt-1">
                      <span className="inline-flex items-center gap-1 text-bronze font-medium">
                        <Feather className="h-3.5 w-3.5" />
                        <span>{citation.poeticMeter}</span>
                      </span>
                      {citation.poetOrAttributed && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-foreground">
                            {locale === 'ar' ? 'القائل: ' : 'Attributed to: '}
                            <strong className="font-semibold">{citation.poetOrAttributed}</strong>
                          </span>
                        </>
                      )}
                    </div>
                  )}

                  <p dir="rtl" className="text-xs sm:text-sm leading-relaxed text-muted-foreground text-right pt-1">
                    {citation.fullContext}
                  </p>
                </div>

                {/* Actions & Footer */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-border/70 text-xs">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-muted-foreground">
                      {locale === 'ar' ? 'المحور الدلالي: ' : 'Semantic Theme: '}
                      <span className="text-foreground font-medium">{citation.semanticTheme}</span>
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => handleCopyCitation(citation, 'traditional')}
                      className="h-8 text-xs gap-1.5"
                    >
                      {isCopied ? <Check className="h-3 w-3 text-primary" /> : <Copy className="h-3 w-3" />}
                      <span>{locale === 'ar' ? 'نسخ التوثيق' : 'Copy'}</span>
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => handleCopyCitation(citation, 'apa')}
                      className="h-8 text-xs font-mono"
                    >
                      APA
                    </Button>
                    {citation.entryPublicId && (
                      <Button asChild size="sm" variant="secondary" className="h-8 text-xs gap-1">
                        <Link href={`/entry/${encodeURIComponent(citation.entryPublicId)}`}>
                          <span>{citation.lemma}</span>
                          <ExternalLink className="h-3 w-3" />
                        </Link>
                      </Button>
                    )}
                  </div>
                </div>
              </article>
            );
          })
        )}
      </div>
    </div>
  );
}
