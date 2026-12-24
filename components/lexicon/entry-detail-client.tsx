'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Bookmark,
  Check,
  ChevronLeft,
  ChevronRight,
  Columns2,
  Copy,
  Download,
  Edit3,
  ExternalLink,
  Info,
  Quote,
  Scroll,
  ScrollText,
  Volume2,
  BookOpen,
  Milestone,
} from 'lucide-react';
import { toast } from 'sonner';
import { useApp } from '@/components/providers/app-providers';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb';
import { Button } from '@/components/ui/button';
import { ButtonGroup } from '@/components/ui/button-group';
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
} from '@/components/ui/empty';
import {
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
} from '@/components/ui/hover-card';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { CitationSheet } from '@/components/lexicon/citation-sheet';
import { EtymologicalTimeline } from '@/components/lexicon/etymological-timeline';
import { ManuscriptFolioViewer } from '@/components/lexicon/manuscript-folio-viewer';
import { PronunciationModal } from '@/components/lexicon/pronunciation-modal';
import { SemanticDriftTracker } from '@/components/lexicon/semantic-drift-tracker';
import {
  CERTAINTY_LABELS,
  EDITORIAL_STATUS_LABELS,
  ENTRY_TYPE_LABELS,
  ETYMOLOGY_LABELS,
  FORM_TYPE_LABELS,
  POS_LABELS,
  RELATION_LABELS,
  RIGHTS_STATUS_LABELS,
  SOURCE_TYPE_LABELS,
} from '@/lib/acl/constants';
import type { EntryDetailDTO } from '@/lib/acl/types';

export function EntryDetailClient({ entry }: { entry: EntryDetailDTO }) {
  const { locale, dir, t, isEntrySaved, toggleSavedEntry } = useApp();
  const [citationOpen, setCitationOpen] = useState(false);
  const [pronunciationOpen, setPronunciationOpen] = useState(false);
  const [copiedFormId, setCopiedFormId] = useState<string | null>(null);

  const saved = isEntrySaved(entry.publicId);
  const RowChevron = dir === 'rtl' ? ChevronLeft : ChevronRight;

  const statusText = EDITORIAL_STATUS_LABELS[entry.editorialStatus]?.[locale] ?? entry.editorialStatus;
  const entryTypeText = ENTRY_TYPE_LABELS[entry.entryType]?.[locale] ?? entry.entryType;
  const posText = entry.partOfSpeech.map((p) => POS_LABELS[p]?.[locale] ?? p).join(' · ');

  const sectionLinks = [
    { id: 'senses', label: t.entry.senses, show: entry.senses.length > 0 },
    { id: 'forms', label: t.entry.forms, show: entry.forms.length > 0 },
    { id: 'etymology', label: t.entry.etymology, show: entry.etymologies.length > 0 },
    { id: 'relations', label: t.entry.relations, show: true },
    { id: 'sources', label: t.entry.sources, show: true },
    { id: 'history', label: t.entry.editorialHistory, show: true },
  ].filter((s) => s.show);

  const handleToggleSave = () => {
    const added = toggleSavedEntry({
      publicId: entry.publicId,
      lemmaText: entry.lemma.textOriginal,
      root: entry.roots[0]?.rootText ?? null,
    });
    toast.success(
      added
        ? locale === 'ar'
          ? `حُفظ «${entry.lemma.textOriginal}» في قائمتك`
          : `Saved "${entry.lemma.textOriginal}"`
        : locale === 'ar'
          ? `أُزيل «${entry.lemma.textOriginal}» من المحفوظات`
          : `Removed "${entry.lemma.textOriginal}" from saved`
    );
  };

  const comparePartner =
    entry.publicId === 'ACL-LEX-000012' ? 'ACL-LEX-000001' : 'ACL-LEX-000012';

  const handleCopyForm = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedFormId(id);
      toast.success(
        locale === 'ar' ? `تم نسخ الصيغة «${text}»` : `Copied "${text}"`
      );
      setTimeout(() => setCopiedFormId(null), 1500);
    } catch {
      toast.error(locale === 'ar' ? 'تعذّر النسخ' : 'Could not copy');
    }
  };

  return (
    <div dir={dir} className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-10 lg:px-8 space-y-8 sm:space-y-10">
      {/* Breadcrumb & Scholarly Action Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <Breadcrumb>
          <BreadcrumbList className="text-xs">
            <BreadcrumbItem>
              <BreadcrumbLink asChild>
                <Link href="/">{locale === 'ar' ? 'الرئيسية' : 'Home'}</Link>
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator>
              <RowChevron className="h-3.5 w-3.5" />
            </BreadcrumbSeparator>
            <BreadcrumbItem>
              <BreadcrumbLink asChild>
                <Link href="/search">{t.nav.search}</Link>
              </BreadcrumbLink>
            </BreadcrumbItem>
            {entry.roots[0] && (
              <>
                <BreadcrumbSeparator>
                  <RowChevron className="h-3.5 w-3.5" />
                </BreadcrumbSeparator>
                <BreadcrumbItem>
                  <BreadcrumbLink asChild>
                    <Link href={`/root/${encodeURIComponent(entry.roots[0].rootText)}`}>
                      {entry.roots[0].rootText}
                    </Link>
                  </BreadcrumbLink>
                </BreadcrumbItem>
              </>
            )}
            <BreadcrumbSeparator>
              <RowChevron className="h-3.5 w-3.5" />
            </BreadcrumbSeparator>
            <BreadcrumbItem>
              <BreadcrumbPage className="font-semibold text-foreground">
                {entry.lemma.textOriginal}
              </BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>

        <div className="flex flex-col sm:flex-row sm:items-center gap-2">
          <div className="grid grid-cols-2 gap-1.5 sm:hidden">
            <Button
              type="button"
              variant={saved ? 'secondary' : 'outline'}
              size="sm"
              onClick={handleToggleSave}
              aria-pressed={saved}
              className="w-full h-9"
            >
              <Bookmark className={saved ? 'h-3.5 w-3.5 fill-current text-bronze' : 'h-3.5 w-3.5'} />
              <span>
                {saved
                  ? locale === 'ar' ? 'محفوظ' : 'Saved'
                  : locale === 'ar' ? 'حفظ' : 'Save'}
              </span>
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setCitationOpen(true)}
              className="w-full h-9"
            >
              <Quote className="h-3.5 w-3.5" />
              <span>{locale === 'ar' ? 'إحالة (BibTeX/APA)' : 'Cite'}</span>
            </Button>
            <Button asChild variant="outline" size="sm" className="w-full h-9">
              <Link
                href={`/compare?ids=${encodeURIComponent(`${entry.publicId},${comparePartner}`)}`}
              >
                <Columns2 className="h-3.5 w-3.5" />
                <span>{locale === 'ar' ? 'مقارنة' : 'Compare'}</span>
              </Link>
            </Button>
            <Button asChild variant="outline" size="sm" className="w-full h-9">
              <a href={`/api/v1/export/json?id=${encodeURIComponent(entry.publicId)}`}>
                <Download className="h-3.5 w-3.5" />
                <span>{t.entry.exportJson}</span>
              </a>
            </Button>
          </div>

          <ButtonGroup className="hidden sm:inline-flex" aria-label={locale === 'ar' ? 'أدوات المدخل' : 'Entry tools'}>
            <Button
              type="button"
              variant={saved ? 'secondary' : 'outline'}
              size="sm"
              onClick={handleToggleSave}
              aria-pressed={saved}
              className="h-9"
            >
              <Bookmark className={saved ? 'h-3.5 w-3.5 fill-current text-bronze' : 'h-3.5 w-3.5'} />
              <span>
                {saved
                  ? locale === 'ar' ? 'محفوظ' : 'Saved'
                  : locale === 'ar' ? 'حفظ' : 'Save'}
              </span>
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setCitationOpen(true)}
              className="h-9"
            >
              <Quote className="h-3.5 w-3.5" />
              <span>{locale === 'ar' ? 'إحالة' : 'Cite'}</span>
            </Button>
            <Button asChild variant="outline" size="sm" className="h-9">
              <Link
                href={`/compare?ids=${encodeURIComponent(`${entry.publicId},${comparePartner}`)}`}
              >
                <Columns2 className="h-3.5 w-3.5" />
                <span>{locale === 'ar' ? 'مقارنة' : 'Compare'}</span>
              </Link>
            </Button>
            <Button asChild variant="outline" size="sm" className="h-9">
              <a href={`/api/v1/export/json?id=${encodeURIComponent(entry.publicId)}`}>
                <Download className="h-3.5 w-3.5" />
                <span>{t.entry.exportJson}</span>
              </a>
            </Button>
          </ButtonGroup>

          <Button asChild size="sm" className="w-full sm:w-auto h-9">
            <Link href={`/admin/entries/${encodeURIComponent(entry.publicId)}`}>
              <Edit3 className="h-3.5 w-3.5" />
              <span>{t.entry.openEditor}</span>
            </Link>
          </Button>
        </div>
      </div>

      {/* Museum Monograph Headword Masthead */}
      <header className="acl-archival-frame relative rounded-2xl bg-card/80 p-6 sm:p-8 space-y-5 overflow-hidden">
        <div
          aria-hidden="true"
          className="acl-research-grid pointer-events-none absolute inset-0 opacity-40 [mask-image:linear-gradient(to_bottom,black_40%,transparent_100%)]"
        />
        <div className="relative flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-muted-foreground">
          <span dir="ltr" className="font-mono text-[11px] font-semibold text-foreground/90 tabular-nums">
            {entry.publicId}
          </span>
          <span aria-hidden="true">·</span>
          <span>{entryTypeText}</span>
          <span aria-hidden="true">·</span>
          <span>{statusText}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums text-[11px]">
            {t.entry.version} {entry.versionNo}
          </span>
          {entry.isDemo && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-mono text-[11px] text-bronze font-medium">{t.entry.demoLabel}</span>
            </>
          )}
        </div>

        <div className="relative flex flex-col md:flex-row md:items-end justify-between gap-4 pt-2">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="font-arabic-display text-4xl sm:text-5xl lg:text-6xl font-bold leading-[1.6] text-foreground">
                {entry.lemma.textOriginal}
              </h1>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setPronunciationOpen(true)}
                    className="h-9 gap-2 rounded-lg border-border/85 bg-background/70 px-3.5 text-foreground hover:border-bronze/50 hover:text-bronze transition-colors"
                    aria-label={
                      locale === 'ar'
                        ? `فتح دليل النطق لمدخل ${entry.lemma.textOriginal}`
                        : `Open pronunciation guide for ${entry.lemma.textOriginal}`
                    }
                  >
                    <Volume2 className="h-4 w-4 text-bronze" />
                    <span className="text-xs font-semibold">
                      {locale === 'ar' ? 'دليل النطق' : 'Pronunciation'}
                    </span>
                  </Button>
                </TooltipTrigger>
                <TooltipContent>
                  {locale === 'ar'
                    ? 'محاكاة صوتية فصحى مع تقطيع مقطعي ومخارج الحروف'
                    : 'Simulated classical phonetic recitation & makhārij guide'}
                </TooltipContent>
              </Tooltip>
            </div>
            {entry.lemma.transliteration && (
              <p dir="ltr" className="font-mono text-sm text-muted-foreground text-start">
                {entry.lemma.transliteration}
              </p>
            )}
          </div>
          {entry.pronunciations.length > 0 && (
            <div className="text-start md:text-end space-y-0.5">
              {entry.pronunciations.map((p) => (
                <div key={p.id} className="text-sm">
                  <span className="font-mono text-foreground">{p.value}</span>
                  {p.varietyCode && (
                    <span className="text-xs text-muted-foreground ms-2">
                      ({p.varietyCode})
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* 3-Layer Arabic Metadata Line */}
        <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-4 text-xs">
          <div className="border-t border-border/70 pt-3">
            <dt className="text-muted-foreground">{t.entry.pos}</dt>
            <dd className="mt-1 font-medium text-foreground">{posText || '—'}</dd>
          </div>
          <div className="border-t border-border/70 pt-3">
            <dt className="text-muted-foreground">{t.entry.root}</dt>
            <dd className="mt-1 font-medium text-foreground">
              {entry.roots.length > 0 ? (
                <HoverCard openDelay={160} closeDelay={100}>
                  <HoverCardTrigger asChild>
                    <Link
                      href={`/root/${encodeURIComponent(entry.roots[0].rootText)}`}
                      className="font-arabic-display text-base font-bold text-primary hover:underline underline-offset-4"
                    >
                      {entry.roots[0].rootText}
                    </Link>
                  </HoverCardTrigger>
                  <HoverCardContent className="w-64 space-y-2 p-3.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-arabic-display text-lg font-bold text-foreground">
                        {entry.roots[0].rootText}
                      </span>
                      {entry.roots[0].certaintyCode && (
                        <span className="font-mono font-semibold text-bronze">
                          {entry.roots[0].certaintyCode} · {CERTAINTY_LABELS[entry.roots[0].certaintyCode]?.[locale]}
                        </span>
                      )}
                    </div>
                    <p className="text-muted-foreground leading-relaxed">
                      {entry.roots[0].certaintyCode
                        ? locale === 'ar'
                          ? CERTAINTY_LABELS[entry.roots[0].certaintyCode]?.descriptionAr
                          : CERTAINTY_LABELS[entry.roots[0].certaintyCode]?.descriptionEn
                        : locale === 'ar'
                          ? 'تصفّح جميع المداخل المشتقة من هذا الجذر الصرفي.'
                          : 'Browse all lexical entries derived from this root.'}
                    </p>
                    <Link
                      href={`/root/${encodeURIComponent(entry.roots[0].rootText)}`}
                      className="inline-flex items-center gap-1 font-medium text-primary hover:underline pt-1"
                    >
                      <span>{locale === 'ar' ? 'فتح عائلة الجذر' : 'Open root family'}</span>
                      <RowChevron className="h-3.5 w-3.5" />
                    </Link>
                  </HoverCardContent>
                </HoverCard>
              ) : (
                <span className="text-muted-foreground">{t.entry.noRoot}</span>
              )}
              {entry.roots[0]?.certaintyCode && (
                <span className="ms-2 text-bronze font-mono">
                  {entry.roots[0].certaintyCode}
                </span>
              )}
            </dd>
          </div>
          <div className="border-t border-border/70 pt-3">
            <dt className="text-muted-foreground">{t.entry.pattern}</dt>
            <dd className="mt-1 font-medium text-foreground">
              {entry.morphology.find((m) => m.patternText)?.patternText ?? '—'}
            </dd>
          </div>
          <div className="border-t border-border/70 pt-3">
            <dt className="text-muted-foreground inline-flex items-center gap-1">
              <span>
                {t.entry.searchKeyConservative} / {t.entry.searchKeyExtended}
              </span>
              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    aria-label={locale === 'ar' ? 'شرح مفاتيح البحث' : 'About search keys'}
                    className="text-muted-foreground hover:text-foreground"
                  >
                    <Info className="h-3.5 w-3.5" />
                  </button>
                </TooltipTrigger>
                <TooltipContent>
                  {locale === 'ar'
                    ? 'يحفظ المعجم النص الأصلي مشكولاً، ويولّد مفتاح بحث محافظاً (بلا تشكيل) وموسّعاً (تقريبياً) للاسترجاع فقط.'
                    : 'ACL preserves the original vocalized text untouched, generating conservative (diacritic-stripped) and extended (fuzzy) keys strictly for retrieval.'}
                </TooltipContent>
              </Tooltip>
            </dt>
            <dd className="mt-1 text-foreground">
              {entry.lemma.searchKey}
              <span className="mx-1.5 text-muted-foreground">/</span>
              <span className="text-muted-foreground">{entry.lemma.searchKeyExtended}</span>
            </dd>
          </div>
        </dl>
      </header>

      {/* Entry View Tabs: Full Entry | Semantic Drift | Etymological Timeline | Manuscript Folio Viewer */}
      <Tabs defaultValue="entry" dir={dir} className="space-y-6">
        <TabsList className="grid w-full grid-cols-2 sm:grid-cols-4 h-auto min-h-[44px] p-1 bg-muted/60 border border-border">
          <TabsTrigger value="entry" className="min-h-[36px] gap-1.5 text-xs sm:text-sm font-semibold py-2 px-2">
            <BookOpen className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{locale === 'ar' ? 'المدخل الكامل' : 'Full Entry'}</span>
          </TabsTrigger>
          <TabsTrigger value="drift" className="min-h-[36px] gap-1.5 text-xs sm:text-sm font-semibold py-2 px-2">
            <Milestone className="h-3.5 w-3.5 shrink-0 text-bronze" />
            <span className="truncate">{locale === 'ar' ? 'التطور الدلالي والشواهد' : 'Semantic Drift'}</span>
          </TabsTrigger>
          <TabsTrigger value="timeline" className="min-h-[36px] gap-1.5 text-xs sm:text-sm font-semibold py-2 px-2">
            <ScrollText className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{locale === 'ar' ? 'المسار التأصيلي' : 'Timeline'}</span>
          </TabsTrigger>
          <TabsTrigger value="manuscript" className="min-h-[36px] gap-1.5 text-xs sm:text-sm font-semibold py-2 px-2">
            <Scroll className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{locale === 'ar' ? 'المخطوطة النموذجية' : 'Manuscript'}</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="entry" className="mt-0 space-y-6">
      {/* Sticky mobile quick-jump anchor strip */}
      <nav
        aria-label={locale === 'ar' ? 'الانتقال السريع لأقسام المدخل' : 'Jump to section'}
        className="lg:hidden sticky top-14 z-30 -mx-4 px-4 py-2 bg-background/95 backdrop-blur-md border-b border-border flex items-center gap-1.5 overflow-x-auto no-scrollbar snap-x snap-mandatory touch-pan-x"
      >
        {sectionLinks.map((sec) => (
          <a
            key={sec.id}
            href={`#${sec.id}`}
            className="inline-flex min-h-[38px] snap-start items-center rounded-lg border border-border bg-card px-3 text-xs font-medium text-foreground whitespace-nowrap shrink-0 active:scale-95 active:bg-muted transition-all"
          >
            {sec.label}
          </a>
        ))}
      </nav>

      {/* Main 2-Column Asymmetric Scholarly Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10">
        {/* Main Reading Column (8 cols) */}
        <div className="lg:col-span-8 space-y-8 sm:space-y-10">
          {/* Senses */}
          <section id="senses" className="space-y-5 scroll-mt-32 lg:scroll-mt-24">
            <h2 dir={dir} className="font-arabic-display text-2xl font-bold text-foreground">
              {t.entry.senses}{' '}
              <span dir="ltr" className="inline-block tabular-nums">
                ({entry.senses.length})
              </span>
            </h2>
            <div className="space-y-4 sm:space-y-6">
              {entry.senses.map((s) => {
                const arDef = s.definitions.find((d) => d.languageCode === 'ar');
                const enDef = s.definitions.find((d) => d.languageCode === 'en');
                const tagLine = s.tags
                  .map((tg) => (locale === 'ar' ? tg.labelAr : tg.labelEn ?? tg.labelAr))
                  .join(' · ');

                return (
                  <article
                    key={s.id}
                    className="acl-entry-slip acl-archival-frame rounded-xl bg-card p-5 sm:p-6 space-y-3.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-semibold text-foreground tabular-nums">
                          {String(s.displayOrder).padStart(2, '0')}
                        </span>
                        {s.label && (
                          <span className="font-semibold text-foreground">{s.label}</span>
                        )}
                        <span aria-hidden="true">·</span>
                        <span className="font-mono">{s.publicId}</span>
                      </div>
                      {tagLine && <span>{tagLine}</span>}
                    </div>

                    {arDef && (
                      <p dir="rtl" className="text-lg leading-relaxed text-foreground text-right">
                        {arDef.definitionText}
                      </p>
                    )}
                    {enDef && (
                      <p dir="ltr" className="text-sm leading-relaxed text-muted-foreground text-left">
                        {enDef.definitionText}
                      </p>
                    )}
                    {arDef?.usageNote && (
                      <p dir="rtl" className="text-xs leading-relaxed text-bronze pt-1 border-t border-border/60 text-right">
                        {arDef.usageNote}
                      </p>
                    )}

                    {(s.examples.length > 0 || s.attestations.length > 0) && (
                      <div className="pt-3 border-t border-border/60 space-y-3">
                        {s.examples.map((ex) => (
                          <div key={ex.id} className="space-y-0.5 text-sm">
                            <p className="text-xs text-muted-foreground">
                              {ex.exampleType === 'editorial'
                                ? locale === 'ar' ? 'مثال تحريري (غير تاريخي)' : 'Editorial example'
                                : locale === 'ar' ? 'شاهد موثق' : 'Attested quotation'}
                            </p>
                            <p dir="rtl" className="font-arabic-display text-lg text-foreground text-right">
                              «{ex.text}»
                            </p>
                            {ex.translation && (
                              <p dir="ltr" className="text-xs text-muted-foreground text-left">
                                {ex.translation}
                              </p>
                            )}
                          </div>
                        ))}
                        {s.attestations.map((att) => (
                          <div
                            key={att.id}
                            className="rounded-md border border-border/70 bg-muted/25 p-3 space-y-1 text-xs"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2 text-muted-foreground">
                              <span className="font-medium text-bronze">
                                {locale === 'ar' ? 'شاهد موثق' : 'Attested Citation'}
                                {att.sourceTitle ? ` · ${att.sourceTitle}` : ''}
                              </span>
                              <span dir="ltr" className="font-mono text-[10px] tabular-nums">
                                {[att.publicId, att.locator, att.dateNote].filter(Boolean).join(' · ')}
                              </span>
                            </div>
                            <p dir="rtl" className="font-arabic-display text-base leading-relaxed text-foreground text-right">
                              «{att.originalText}»
                            </p>
                            {att.quotationContext && (
                              <p dir="rtl" className="text-muted-foreground text-right">
                                {att.quotationContext}
                              </p>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          </section>

          {/* Forms — stacked cards on mobile, table on tablet/desktop */}
          {entry.forms.length > 0 && (
            <section id="forms" className="space-y-4 scroll-mt-32 lg:scroll-mt-24">
              <h2 className="font-arabic-display text-2xl font-bold leading-[1.45] text-foreground">
                {t.entry.forms}
              </h2>

              <div className="sm:hidden space-y-2.5">
                {entry.forms.map((f) => {
                  const meta = [
                    f.regionCode,
                    f.registerCode,
                    ...Object.entries(f.features).map(([k, v]) => `${k}: ${v}`),
                  ]
                    .filter(Boolean)
                    .join(' · ');
                  return (
                    <div
                      key={f.id}
                      className="rounded-xl border border-border bg-card p-4 shadow-xs space-y-2 active:bg-muted/25 transition-colors"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <span className="font-arabic-display text-2xl font-bold leading-[1.5] text-foreground">
                            {f.formText}
                          </span>
                          <p className="text-xs text-muted-foreground mt-0.5">
                            {FORM_TYPE_LABELS[f.formType]?.[locale] ?? f.formType}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleCopyForm(f.id, f.formText)}
                          aria-label={
                            locale === 'ar'
                              ? `نسخ الصيغة ${f.formText}`
                              : `Copy form ${f.formText}`
                          }
                          className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground active:scale-90 shrink-0"
                        >
                          {copiedFormId === f.id ? (
                            <Check className="h-4 w-4 text-primary" />
                          ) : (
                            <Copy className="h-4 w-4" />
                          )}
                        </button>
                      </div>
                      {meta && (
                        <p className="text-xs text-muted-foreground break-words">{meta}</p>
                      )}
                      <p className="text-[11px] text-muted-foreground pt-1.5 border-t border-border/60 break-words">
                        {locale === 'ar' ? 'مفتاح البحث: ' : 'Key: '}
                        <span className="text-foreground">{f.searchKey}</span>
                      </p>
                    </div>
                  );
                })}
              </div>

              <div className="hidden sm:block overflow-x-auto rounded-xl border border-border bg-card shadow-xs">
                <table className="w-full text-sm">
                  <thead className="border-b border-border bg-muted/50 text-xs text-muted-foreground">
                    <tr>
                      <th className="p-3 text-start">{locale === 'ar' ? 'الصيغة الأصلية' : 'Original Form'}</th>
                      <th className="p-3 text-start">{locale === 'ar' ? 'النوع' : 'Type'}</th>
                      <th className="p-3 text-start">{locale === 'ar' ? 'الخصائص / المنطقة' : 'Features / Region'}</th>
                      <th className="p-3 text-start">{locale === 'ar' ? 'مفتاح البحث' : 'Search Key'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {entry.forms.map((f) => (
                      <tr key={f.id} className="hover:bg-muted/30 transition-colors">
                        <td className="px-3 py-4 font-arabic-display text-xl font-bold leading-[1.65] text-foreground">
                          {f.formText}
                        </td>
                        <td className="p-3 text-xs text-muted-foreground">
                          {FORM_TYPE_LABELS[f.formType]?.[locale] ?? f.formType}
                        </td>
                        <td className="p-3 text-xs text-muted-foreground">
                          {[
                            f.regionCode,
                            f.registerCode,
                            ...Object.entries(f.features).map(([k, v]) => `${k}: ${v}`),
                          ]
                            .filter(Boolean)
                            .join(' · ') || '—'}
                        </td>
                        <td className="p-3 text-xs text-muted-foreground">{f.searchKey}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* Etymology */}
          {entry.etymologies.length > 0 && (
            <section id="etymology" className="space-y-4 scroll-mt-32 lg:scroll-mt-24">
              <h2 className="font-arabic-display text-2xl font-bold text-foreground">
                {t.entry.etymology}
              </h2>
              {entry.etymologies.map((et) => {
                const c = CERTAINTY_LABELS[et.certaintyCode];
                return (
                  <div
                    key={et.id}
                    className="rounded-xl border border-border bg-card p-5 sm:p-6 shadow-xs space-y-3"
                  >
                    <div className="flex flex-wrap items-center gap-x-2 text-xs">
                      <span className="font-semibold text-foreground">
                        {ETYMOLOGY_LABELS[et.classification]?.[locale] ?? et.classification}
                      </span>
                      <span className="text-muted-foreground" aria-hidden="true">·</span>
                      <span className="font-mono font-semibold text-bronze">
                        {et.certaintyCode} — {c[locale]}
                      </span>
                      {et.sourceLanguage && (
                        <>
                          <span className="text-muted-foreground" aria-hidden="true">·</span>
                          <span className="text-muted-foreground">{et.sourceLanguage}</span>
                        </>
                      )}
                      {et.sourceForm && (
                        <>
                          <span className="text-muted-foreground" aria-hidden="true">·</span>
                          <span className="font-mono text-foreground">{et.sourceForm}</span>
                        </>
                      )}
                    </div>
                    {et.explanation && (
                      <p className="text-sm leading-relaxed text-foreground">{et.explanation}</p>
                    )}
                    <p className="text-xs text-muted-foreground">
                      {locale === 'ar' ? c.descriptionAr : c.descriptionEn}
                    </p>
                    {et.competingHypotheses.length > 0 && (
                      <div className="pt-3 border-t border-border/70 space-y-1.5">
                        <p className="text-xs font-semibold text-foreground">
                          {t.entry.competingHypotheses}
                        </p>
                        <ul className="list-disc ps-5 space-y-1 text-xs text-muted-foreground">
                          {et.competingHypotheses.map((h, i) => (
                            <li key={i}>{h}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                );
              })}
            </section>
          )}
        </div>

        {/* Side Scholarly Rail (4 cols) */}
        <aside className="lg:col-span-4 space-y-8">
          {/* Semantic Relations */}
          <section id="relations" className="space-y-3 scroll-mt-32 lg:scroll-mt-24">
            <h2 className="font-arabic-display text-xl font-bold text-foreground">
              {t.entry.relations}
            </h2>
            <Separator />
            {entry.relations.length === 0 ? (
              <Empty className="border border-dashed border-border rounded-lg p-4">
                <EmptyHeader>
                  <EmptyDescription className="text-xs">
                    {locale === 'ar' ? 'لا توجد علاقات دلالية مسجّلة بعد.' : 'No semantic relations linked yet.'}
                  </EmptyDescription>
                </EmptyHeader>
              </Empty>
            ) : (
              <ul className="divide-y divide-border rounded-xl border border-border bg-card shadow-xs overflow-hidden">
                {entry.relations.map((r) => {
                  const isSource = r.sourceEntryId === entry.id;
                  const targetPub = isSource ? r.targetEntryPublicId : r.sourceEntryPublicId;
                  const targetLemma = isSource ? r.targetLemma : r.sourceLemma;
                  const inner = (
                    <>
                      <div className="min-w-0 space-y-0.5">
                        <span className="block text-[11px] text-muted-foreground">
                          {RELATION_LABELS[r.relationType]?.[locale] ?? r.relationType}
                        </span>
                        <span className="font-arabic-display text-lg font-bold text-foreground block">
                          {targetLemma ?? '—'}
                        </span>
                        {r.note && (
                          <p className="text-xs text-muted-foreground">{r.note}</p>
                        )}
                      </div>
                      {targetPub && (
                        <RowChevron aria-hidden="true" className="h-4 w-4 text-muted-foreground shrink-0" />
                      )}
                    </>
                  );

                  return (
                    <li key={r.id}>
                      {targetPub ? (
                        <Link
                          href={`/entry/${encodeURIComponent(targetPub)}`}
                          className="flex min-h-[54px] items-center justify-between gap-3 px-4 py-3 hover:bg-muted/40 active:bg-muted/70 transition-colors"
                        >
                          {inner}
                        </Link>
                      ) : (
                        <div className="flex min-h-[54px] items-center justify-between gap-3 px-4 py-3">
                          {inner}
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          {/* Sources */}
          <section id="sources" className="space-y-3 scroll-mt-32 lg:scroll-mt-24">
            <h2 className="font-arabic-display text-xl font-bold text-foreground">
              {t.entry.sources}
            </h2>
            <Separator />
            {entry.sources.length === 0 ? (
              <Empty className="border border-dashed border-border rounded-lg p-4">
                <EmptyHeader>
                  <EmptyDescription className="text-xs">
                    {locale === 'ar' ? 'لم تُربط مصادر بعد.' : 'No sources attached yet.'}
                  </EmptyDescription>
                </EmptyHeader>
              </Empty>
            ) : (
              <ul className="space-y-3">
                {entry.sources.map((s) => (
                  <li key={s.id} className="text-xs space-y-1 border-b border-border/60 pb-3 last:border-b-0">
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <span className="font-mono text-muted-foreground">{s.publicId}</span>
                      <span className="text-muted-foreground">
                        {SOURCE_TYPE_LABELS[s.sourceType]?.[locale]} · {RIGHTS_STATUS_LABELS[s.rightsStatus]?.[locale]}
                      </span>
                    </div>
                    <p className="font-medium text-foreground">{s.title}</p>
                    {s.creator && <p className="text-muted-foreground">{s.creator}</p>}
                    {s.url && (
                      <a
                        href={s.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[38px] items-center gap-1.5 text-primary hover:underline break-all"
                      >
                        <span>{locale === 'ar' ? 'رابط المصدر' : 'Source URL'}</span>
                        <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Editorial History & Revisions (collapsible Accordion) */}
          <section id="history" className="scroll-mt-32 lg:scroll-mt-24">
            <Accordion type="single" collapsible defaultValue="events" className="rounded-lg border border-border bg-card px-4">
              <AccordionItem value="events" className="border-b-0">
                <AccordionTrigger className="font-arabic-display text-lg font-bold text-foreground hover:no-underline py-3.5">
                  <span>
                    {t.entry.editorialHistory}{' '}
                    <span className="font-mono text-xs font-normal text-muted-foreground tabular-nums">
                      ({entry.events.length})
                    </span>
                  </span>
                </AccordionTrigger>
                <AccordionContent>
                  <ul className="space-y-2.5 text-xs pt-1">
                    {entry.events.map((ev) => (
                      <li key={ev.id} className="space-y-0.5 border-b border-border/60 pb-2 last:border-b-0">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-medium text-foreground">
                            {ev.toStatus
                              ? EDITORIAL_STATUS_LABELS[ev.toStatus as keyof typeof EDITORIAL_STATUS_LABELS]?.[locale] ?? ev.toStatus
                              : ev.eventType}
                          </span>
                          <span className="font-mono text-muted-foreground tabular-nums">
                            {ev.eventAt.slice(0, 10)}
                          </span>
                        </div>
                        {ev.actorName && <p className="text-muted-foreground">{ev.actorName}</p>}
                        {ev.note && <p className="text-muted-foreground">{ev.note}</p>}
                      </li>
                    ))}
                  </ul>
                </AccordionContent>
              </AccordionItem>
            </Accordion>
          </section>
        </aside>
      </div>
        </TabsContent>

        <TabsContent value="drift" className="mt-0">
          <SemanticDriftTracker entry={entry} />
        </TabsContent>

        <TabsContent value="timeline" className="mt-0">
          <EtymologicalTimeline entry={entry} />
        </TabsContent>

        <TabsContent value="manuscript" className="mt-0">
          <ManuscriptFolioViewer lemmaText={entry.lemma.textOriginal} />
        </TabsContent>
      </Tabs>
      <CitationSheet
        entry={entry}
        open={citationOpen}
        onOpenChange={setCitationOpen}
      />
      <PronunciationModal
        open={pronunciationOpen}
        onOpenChange={setPronunciationOpen}
        lemmaText={entry.lemma.textOriginal}
        publicId={entry.publicId}
        root={entry.roots[0]?.rootText ?? null}
        transliteration={entry.lemma.transliteration}
        pronunciations={entry.pronunciations}
      />
    </div>
  );
}
