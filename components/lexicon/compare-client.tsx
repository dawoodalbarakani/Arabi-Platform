'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowUpLeft,
  ArrowUpRight,
  Columns2,
  Plus,
  Scale,
  Search,
  X,
} from 'lucide-react';
import { useApp } from '@/components/providers/app-providers';
import { LinguisticFeatureMatrix } from '@/components/lexicon/linguistic-feature-matrix';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import {
  CERTAINTY_LABELS,
  EDITORIAL_STATUS_LABELS,
  ETYMOLOGY_LABELS,
  POS_LABELS,
} from '@/lib/acl/constants';
import type { CertaintyCode, EntryDetailDTO } from '@/lib/acl/types';
import { cn } from '@/lib/utils';

interface CatalogOption {
  publicId: string;
  lemmaText: string;
  roots: string[];
  certaintyCode: CertaintyCode | null;
}

interface CompareClientProps {
  initialEntries: EntryDetailDTO[];
  catalog: CatalogOption[];
}

export function CompareClient({ initialEntries, catalog }: CompareClientProps) {
  const { locale, dir } = useApp();
  const router = useRouter();
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerQuery, setPickerQuery] = useState('');
  const [mobileFocusIdx, setMobileFocusIdx] = useState(0);

  const OpenIcon = dir === 'rtl' ? ArrowUpLeft : ArrowUpRight;

  const selectedIds = useMemo(
    () => initialEntries.map((e) => e.publicId),
    [initialEntries]
  );
  const canAddMore = initialEntries.length < 3;

  const pushIds = (ids: string[]) => {
    const clean = Array.from(new Set(ids)).slice(0, 3);
    router.push(`/compare?ids=${encodeURIComponent(clean.join(','))}`);
  };

  const handleRemove = (publicId: string) => {
    if (initialEntries.length <= 1) return;
    pushIds(selectedIds.filter((id) => id !== publicId));
  };

  const handleAdd = (publicId: string) => {
    setPickerOpen(false);
    setPickerQuery('');
    if (selectedIds.includes(publicId)) return;
    pushIds([...selectedIds, publicId]);
  };

  const filteredCatalog = useMemo(() => {
    const q = pickerQuery.trim().toLowerCase();
    return catalog.filter((item) => {
      if (selectedIds.includes(item.publicId)) return false;
      if (!q) return true;
      return (
        item.lemmaText.toLowerCase().includes(q) ||
        item.publicId.toLowerCase().includes(q) ||
        item.roots.some((r) => r.includes(q))
      );
    });
  }, [catalog, pickerQuery, selectedIds]);

  const e4Entries = initialEntries.filter((e) =>
    e.etymologies.some(
      (et) => et.certaintyCode === 'E4' || et.competingHypotheses.length > 0
    )
  );

  const colCount = initialEntries.length;
  const gridColsClass =
    colCount === 3 ? 'md:grid-cols-3' : colCount === 2 ? 'md:grid-cols-2' : 'md:grid-cols-1';

  const safeMobileIdx = Math.min(mobileFocusIdx, Math.max(initialEntries.length - 1, 0));

  const renderMetricRow = (
    label: string,
    getValue: (entry: EntryDetailDTO) => React.ReactNode
  ) => (
    <tr className="border-b border-border/70 last:border-b-0 align-top">
      <th
        scope="row"
        className="w-40 bg-muted/35 px-3 py-2 text-start text-[11px] font-semibold text-muted-foreground whitespace-nowrap border-e border-border"
      >
        {label}
      </th>
      {initialEntries.map((entry) => (
        <td
          key={entry.publicId}
          className="px-3 py-2 text-xs text-foreground border-e border-border/60 last:border-e-0 min-w-[210px]"
        >
          {getValue(entry)}
        </td>
      ))}
    </tr>
  );

  return (
    <div className="mx-auto max-w-7xl px-3 py-5 sm:px-6 sm:py-6 lg:px-8 space-y-4">
      {/* Compact Workbench Header */}
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-border pb-3">
        <div className="space-y-1 min-w-0">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
            <Columns2 className="h-3.5 w-3.5 text-primary" />
            <span>
              {locale === 'ar'
                ? 'منضدة المقارنة المعجمية · فرضيات E4'
                : 'Lexical Comparison Workbench · E4 Hypotheses'}
            </span>
          </div>
          <h1 className="font-arabic-display text-2xl sm:text-3xl font-bold leading-snug text-foreground">
            {locale === 'ar'
              ? 'مقارنة المداخل جنباً إلى جنب'
              : 'Side-by-Side Entry Comparison'}
          </h1>
          <p className="text-xs text-muted-foreground max-w-2xl">
            {locale === 'ar'
              ? 'قارن البنية الصرفية والمفاتيح العربية الثلاثية والمعاني ودرجات اليقين التأصيلي E1–E5 والفرضيات المتقابلة.'
              : 'Compare morphological structure, 3-layer Arabic keys, senses, E1–E5 etymological certainty, and competing hypotheses.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => pushIds(['ACL-LEX-000012', 'ACL-LEX-000001'])}
            className="h-8 text-xs"
          >
            <Scale className="h-3.5 w-3.5 text-bronze" />
            <span>
              {locale === 'ar' ? 'حالة تحكيم E4' : 'E4 Preset'}
            </span>
          </Button>
          {canAddMore && (
            <Button
              type="button"
              size="sm"
              onClick={() => setPickerOpen(true)}
              className="h-8 text-xs"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>{locale === 'ar' ? 'إضافة مدخل' : 'Add Entry'}</span>
            </Button>
          )}
        </div>
      </header>

      {/* Selected Entry Chips Strip */}
      <div className="flex flex-wrap items-center gap-1.5">
        {initialEntries.map((entry) => (
          <div
            key={entry.publicId}
            className="inline-flex items-center gap-2 rounded-md border border-border bg-card px-2.5 py-1 text-xs"
          >
            <span className="font-arabic-display text-sm font-bold text-foreground">
              {entry.lemma.textOriginal}
            </span>
            <span dir="ltr" className="font-mono text-[10px] text-muted-foreground tabular-nums">
              {entry.publicId}
            </span>
            {initialEntries.length > 1 && (
              <button
                type="button"
                onClick={() => handleRemove(entry.publicId)}
                aria-label={
                  locale === 'ar'
                    ? `إزالة ${entry.lemma.textOriginal}`
                    : `Remove ${entry.lemma.textOriginal}`
                }
                className="text-muted-foreground hover:text-destructive"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        ))}
        <span className="text-[11px] text-muted-foreground px-1">
          {locale === 'ar'
            ? `${initialEntries.length} / 3 مداخل`
            : `${initialEntries.length} / 3 entries`}
        </span>
      </div>

      {/* E4 Competing Hypotheses Spotlight (when any selected entry has E4 / hypotheses) */}
      {e4Entries.length > 0 && (
        <section className="rounded-2xl border border-border/80 bg-card p-5 sm:p-6 space-y-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
            <Scale className="h-4 w-4 text-bronze shrink-0" />
            <span>
              {locale === 'ar'
                ? 'مقارنة الفرضيات المتقابلة (E4 — التأصيل المتنازَع فيه)'
                : 'Competing Etymological Hypotheses (E4 Arbitration)'}
            </span>
          </div>
          <div className={cn('grid grid-cols-1 gap-3', e4Entries.length > 1 ? 'md:grid-cols-2' : '')}>
            {e4Entries.map((entry) => {
              const disputed = entry.etymologies.filter(
                (et) => et.certaintyCode === 'E4' || et.competingHypotheses.length > 0
              );
              return (
                <div
                  key={entry.publicId}
                  className="rounded-md border border-border bg-card p-3 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-arabic-display text-lg font-bold text-foreground">
                        {entry.lemma.textOriginal}
                      </span>
                      <span className="font-mono text-xs font-bold text-bronze tabular-nums">
                        E4
                      </span>
                    </div>
                    <Link
                      href={`/entry/${encodeURIComponent(entry.publicId)}#etymology`}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-primary hover:underline shrink-0"
                    >
                      <span>{locale === 'ar' ? 'التفاصيل' : 'Open'}</span>
                      <OpenIcon className="h-3 w-3" />
                    </Link>
                  </div>
                  {disputed.map((et) => (
                    <div key={et.id} className="space-y-1.5">
                      {et.explanation && (
                        <p dir="auto" className="text-xs leading-relaxed text-foreground text-start">
                          {et.explanation}
                        </p>
                      )}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                        {et.competingHypotheses.map((hyp, i) => (
                          <div
                            key={i}
                            className="rounded border border-border/80 bg-muted/35 p-2 text-[11px] leading-relaxed text-foreground"
                          >
                            <span className="block font-mono text-[10px] font-semibold text-bronze mb-0.5">
                              {locale === 'ar' ? `الفرضية ${i + 1}` : `Hypothesis ${i + 1}`}
                            </span>
                            <p dir="auto" className="text-start">
                              {hyp}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Mobile Tabbed Single-Entry View (< md) */}
      <div className="md:hidden space-y-2.5">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {initialEntries.map((entry, idx) => (
            <button
              key={entry.publicId}
              type="button"
              onClick={() => setMobileFocusIdx(idx)}
              className={cn(
                'min-h-[40px] flex-1 rounded-lg border px-3 text-center transition-colors whitespace-nowrap',
                idx === safeMobileIdx
                  ? 'border-primary bg-primary/10 text-primary font-semibold'
                  : 'border-border bg-card text-muted-foreground'
              )}
            >
              <span className="font-arabic-display text-base font-bold">
                {entry.lemma.textOriginal}
              </span>
            </button>
          ))}
        </div>

        {initialEntries[safeMobileIdx] && (() => {
          const entry = initialEntries[safeMobileIdx];
          const primaryEtym = entry.etymologies[0];
          const primarySense = entry.senses[0];
          const arDef = primarySense?.definitions.find((d) => d.languageCode === 'ar');
          const enDef = primarySense?.definitions.find((d) => d.languageCode === 'en');
          return (
            <article className="rounded-lg border border-border bg-card divide-y divide-border/70">
              <div className="p-3 flex items-center justify-between gap-2">
                <div>
                  <h2 className="font-arabic-display text-2xl font-bold text-foreground">
                    {entry.lemma.textOriginal}
                  </h2>
                  <p dir="ltr" className="font-mono text-[11px] text-muted-foreground">
                    {entry.publicId} · v{entry.versionNo}
                  </p>
                </div>
                <Button asChild size="sm" variant="outline" className="h-9 text-xs">
                  <Link href={`/entry/${encodeURIComponent(entry.publicId)}`}>
                    <span>{locale === 'ar' ? 'فتح' : 'Open'}</span>
                    <OpenIcon className="h-3.5 w-3.5" />
                  </Link>
                </Button>
              </div>
              <dl className="divide-y divide-border/60 text-xs">
                <div className="grid grid-cols-3 gap-2 p-2.5">
                  <dt className="text-muted-foreground font-medium">
                    {locale === 'ar' ? 'الحالة' : 'Status'}
                  </dt>
                  <dd className="col-span-2 text-foreground">
                    {EDITORIAL_STATUS_LABELS[entry.editorialStatus]?.[locale] ?? entry.editorialStatus}
                  </dd>
                </div>
                <div className="grid grid-cols-3 gap-2 p-2.5">
                  <dt className="text-muted-foreground font-medium">
                    {locale === 'ar' ? 'الجذر / الوزن' : 'Root / Pattern'}
                  </dt>
                  <dd className="col-span-2 text-foreground">
                    <span className="font-arabic-display font-bold">
                      {entry.roots[0]?.rootText ?? '—'}
                    </span>
                    <span className="mx-1.5 text-muted-foreground">/</span>
                    <span>{entry.morphology.find((m) => m.patternText)?.patternText ?? '—'}</span>
                  </dd>
                </div>
                <div className="grid grid-cols-3 gap-2 p-2.5">
                  <dt className="text-muted-foreground font-medium">
                    {locale === 'ar' ? 'مفاتيح البحث' : 'Search Keys'}
                  </dt>
                  <dd className="col-span-2 text-foreground">
                    {entry.lemma.searchKey}
                    <span className="mx-1 text-muted-foreground">/</span>
                    <span className="text-muted-foreground">{entry.lemma.searchKeyExtended}</span>
                  </dd>
                </div>
                <div className="grid grid-cols-3 gap-2 p-2.5">
                  <dt className="text-muted-foreground font-medium">
                    {locale === 'ar' ? 'التأصيل' : 'Etymology'}
                  </dt>
                  <dd className="col-span-2 text-foreground">
                    {primaryEtym ? (
                      <>
                        {ETYMOLOGY_LABELS[primaryEtym.classification]?.[locale] ?? primaryEtym.classification}{' '}
                        <span className="font-mono font-semibold text-bronze">
                          ({primaryEtym.certaintyCode})
                        </span>
                      </>
                    ) : '—'}
                  </dd>
                </div>
                <div className="p-2.5 space-y-1">
                  <dt className="text-muted-foreground font-medium">
                    {locale === 'ar' ? `المعنى الأول (${entry.senses.length})` : `Lead Sense (${entry.senses.length})`}
                  </dt>
                  {arDef && <dd className="text-foreground leading-relaxed">{arDef.definitionText}</dd>}
                  {enDef && (
                    <dd dir="ltr" className="text-[11px] text-muted-foreground leading-relaxed text-start">
                      {enDef.definitionText}
                    </dd>
                  )}
                </div>
              </dl>
            </article>
          );
        })()}
      </div>

      {/* Desktop Ultra-Compact High-Density Comparison Matrix */}
      <div className="hidden md:block overflow-x-auto rounded-lg border border-border bg-card">
        <table className="w-full border-collapse text-start">
          <thead>
            <tr className="border-b border-border bg-muted/50">
              <th className="w-40 px-3 py-2.5 text-start text-[11px] font-semibold uppercase tracking-wide text-muted-foreground border-e border-border">
                {locale === 'ar' ? 'المعيار اللغوي' : 'Linguistic Field'}
              </th>
              {initialEntries.map((entry) => (
                <th
                  key={entry.publicId}
                  className="px-3 py-2.5 text-start border-e border-border/60 last:border-e-0 min-w-[210px]"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <Link
                        href={`/entry/${encodeURIComponent(entry.publicId)}`}
                        className="font-arabic-display text-xl font-bold text-foreground hover:text-primary inline-flex items-center gap-1"
                      >
                        <span>{entry.lemma.textOriginal}</span>
                        <OpenIcon className="h-3.5 w-3.5 text-muted-foreground" />
                      </Link>
                      <p dir="ltr" className="font-mono text-[10px] font-normal text-muted-foreground tabular-nums">
                        {entry.publicId} · v{entry.versionNo}
                      </p>
                    </div>
                    {initialEntries.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemove(entry.publicId)}
                        aria-label={locale === 'ar' ? 'إزالة من المقارنة' : 'Remove from comparison'}
                        className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-destructive"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {renderMetricRow(locale === 'ar' ? 'الحالة التحريرية' : 'Editorial Status', (e) => (
              <span className="font-medium">
                {EDITORIAL_STATUS_LABELS[e.editorialStatus]?.[locale] ?? e.editorialStatus}
                {e.isDemo && (
                  <span className="ms-1.5 text-[10px] text-bronze">
                    ({locale === 'ar' ? 'عرض' : 'Demo'})
                  </span>
                )}
              </span>
            ))}
            {renderMetricRow(locale === 'ar' ? 'النقحرة / IPA' : 'Translit / IPA', (e) => (
              <div className="space-y-0.5 font-mono text-[11px] flex flex-col items-start">
                <span dir="ltr">{e.lemma.transliteration ?? '—'}</span>
                {e.pronunciations[0] && (
                  <span dir="ltr" className="text-muted-foreground">
                    {e.pronunciations[0].value}
                  </span>
                )}
              </div>
            ))}
            {renderMetricRow(locale === 'ar' ? 'مفاتيح البحث' : 'Search Keys', (e) => (
              <div className="space-y-0.5 text-[11px]">
                <div>
                  <span className="text-muted-foreground">
                    {locale === 'ar' ? 'محافظ: ' : 'Cons: '}
                  </span>
                  <span className="font-medium">{e.lemma.searchKey}</span>
                </div>
                <div>
                  <span className="text-muted-foreground">
                    {locale === 'ar' ? 'موسّع: ' : 'Ext: '}
                  </span>
                  <span className="text-muted-foreground">{e.lemma.searchKeyExtended}</span>
                </div>
              </div>
            ))}
            {renderMetricRow(locale === 'ar' ? 'القسم الكلامي' : 'Part of Speech', (e) =>
              e.partOfSpeech.map((p) => POS_LABELS[p]?.[locale] ?? p).join(' · ') || '—'
            )}
            {renderMetricRow(locale === 'ar' ? 'الجذر الصرفي' : 'Consonantal Root', (e) =>
              e.roots.length > 0 ? (
                <div className="flex flex-wrap items-center gap-1.5">
                  <Link
                    href={`/root/${encodeURIComponent(e.roots[0].rootText)}`}
                    className="font-arabic-display text-base font-bold text-primary hover:underline"
                  >
                    {e.roots[0].rootText}
                  </Link>
                  {e.roots[0].certaintyCode && (
                    <span className="font-mono text-[10px] font-semibold text-bronze">
                      {e.roots[0].certaintyCode}
                    </span>
                  )}
                </div>
              ) : (
                <span className="text-muted-foreground">
                  {locale === 'ar' ? 'بلا جذر مسند' : 'No root assigned'}
                </span>
              )
            )}
            {renderMetricRow(locale === 'ar' ? 'الوزن الصرفي' : 'Morph Pattern', (e) => (
              <span className="font-arabic-display text-sm">
                {e.morphology.find((m) => m.patternText)?.patternText ?? '—'}
              </span>
            ))}
            {renderMetricRow(locale === 'ar' ? 'التأصيل واليقين' : 'Etymology & E1–E5', (e) => {
              const et = e.etymologies[0];
              if (!et) return <span className="text-muted-foreground">—</span>;
              const cert = CERTAINTY_LABELS[et.certaintyCode];
              return (
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-semibold">
                      {ETYMOLOGY_LABELS[et.classification]?.[locale] ?? et.classification}
                    </span>
                    <span className="font-mono text-xs font-semibold text-bronze tabular-nums">
                      · {et.certaintyCode} ({cert[locale]})
                    </span>
                  </div>
                  {et.explanation && (
                    <p dir="auto" className="text-[11px] leading-relaxed text-muted-foreground line-clamp-3 text-start">
                      {et.explanation}
                    </p>
                  )}
                </div>
              );
            })}
            {renderMetricRow(locale === 'ar' ? 'الفرضيات المتقابلة' : 'Competing Hypotheses', (e) => {
              const allHyps = e.etymologies.flatMap((et) => et.competingHypotheses);
              if (allHyps.length === 0) {
                return (
                  <span className="text-[11px] text-muted-foreground">
                    {locale === 'ar' ? 'لا توجد فرضيات متنازَع فيها' : 'None recorded'}
                  </span>
                );
              }
              return (
                <ul className="space-y-1.5">
                  {allHyps.map((hyp, i) => (
                    <li
                      key={i}
                      className="flex items-start gap-2 rounded border border-bronze/30 bg-bronze/5 px-2.5 py-1.5 text-[11px] leading-relaxed"
                    >
                      <span
                        dir="ltr"
                        className="font-mono text-[10px] font-semibold text-bronze bg-bronze/10 rounded px-1 py-0.5 shrink-0 tabular-nums"
                      >
                        H{i + 1}
                      </span>
                      <span dir="auto" className="min-w-0 flex-1 text-start text-foreground">
                        {hyp}
                      </span>
                    </li>
                  ))}
                </ul>
              );
            })}
            {renderMetricRow(locale === 'ar' ? 'الحجم البنيوي' : 'Record Density', (e) => (
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 font-mono text-[11px] tabular-nums">
                <span>
                  {e.senses.length} {locale === 'ar' ? 'معانٍ' : 'senses'}
                </span>
                <span className="text-muted-foreground">·</span>
                <span>
                  {e.forms.length} {locale === 'ar' ? 'صيغ' : 'forms'}
                </span>
                <span className="text-muted-foreground">·</span>
                <span>
                  {e.relations.length} {locale === 'ar' ? 'علاقات' : 'rel.'}
                </span>
                <span className="text-muted-foreground">·</span>
                <span>
                  {e.sources.length} {locale === 'ar' ? 'مصادر' : 'src.'}
                </span>
              </div>
            ))}
            {renderMetricRow(locale === 'ar' ? 'المعاني (مقتضب)' : 'Senses (Preview)', (e) => (
              <ol className="space-y-1.5 list-decimal ps-4">
                {e.senses.slice(0, 3).map((s) => {
                  const arDef = s.definitions.find((d) => d.languageCode === 'ar');
                  const enDef = s.definitions.find((d) => d.languageCode === 'en');
                  return (
                    <li key={s.id} className="text-[11px] leading-relaxed">
                      {arDef && <span className="block text-foreground">{arDef.definitionText}</span>}
                      {enDef && (
                        <span dir="ltr" className="block text-muted-foreground text-start">
                          {enDef.definitionText}
                        </span>
                      )}
                    </li>
                  );
                })}
              </ol>
            ))}
          </tbody>
        </table>
      </div>

      {/* Side-by-Side Linguistic Feature Comparison Matrix */}
      <LinguisticFeatureMatrix entries={initialEntries} />

      {/* Quick summary cards when user has fewer than 3 entries */}
      {canAddMore && (
        <div className={cn('grid grid-cols-1 gap-2', gridColsClass)}>
          <button
            type="button"
            onClick={() => setPickerOpen(true)}
            className="flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-dashed border-border bg-muted/20 px-4 py-2 text-xs font-medium text-muted-foreground hover:border-primary hover:text-primary transition-colors"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>
              {locale === 'ar'
                ? 'أضف مدخلاً آخر للمقارنة (حتى 3 مداخل)'
                : 'Add another entry to compare (up to 3)'}
            </span>
          </button>
        </div>
      )}

      {/* Entry Picker Dialog */}
      <Dialog open={pickerOpen} onOpenChange={setPickerOpen}>
        <DialogContent
          closeLabel={locale === 'ar' ? 'إغلاق منتقي المداخل' : 'Close entry picker'}
          className="max-w-md gap-3 p-4"
        >
          <DialogHeader className="pe-8">
            <DialogTitle className="font-arabic-display text-lg font-bold">
              {locale === 'ar' ? 'إضافة مدخل للمقارنة' : 'Add Entry to Compare'}
            </DialogTitle>
            <DialogDescription className="text-xs">
              {locale === 'ar'
                ? 'اختر مدخلاً من المعجم لإضافته إلى مصفوفة المقارنة.'
                : 'Select a lexical entry to append to the comparison matrix.'}
            </DialogDescription>
          </DialogHeader>
          <div className="relative">
            <Search className="absolute start-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              value={pickerQuery}
              onChange={(e) => setPickerQuery(e.target.value)}
              placeholder={
                locale === 'ar' ? 'تصفية باللفظ أو الجذر أو المعرّف...' : 'Filter by lemma, root, or ID...'
              }
              className="ps-8 h-9 text-xs"
            />
          </div>
          <ul className="max-h-72 overflow-y-auto divide-y divide-border/60 rounded-lg border border-border">
            {filteredCatalog.map((item) => (
              <li key={item.publicId}>
                <button
                  type="button"
                  onClick={() => handleAdd(item.publicId)}
                  className="w-full flex items-center justify-between gap-2 px-3 py-2 text-start hover:bg-muted/50 transition-colors min-h-[42px]"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-arabic-display text-base font-bold text-foreground">
                      {item.lemmaText}
                    </span>
                    {item.roots[0] && (
                      <span className="text-xs text-muted-foreground">{item.roots[0]}</span>
                    )}
                    {item.certaintyCode && (
                      <span className="font-mono text-[10px] font-semibold text-bronze tabular-nums">
                        · {item.certaintyCode}
                      </span>
                    )}
                  </div>
                  <span dir="ltr" className="font-mono text-[10px] text-muted-foreground shrink-0">
                    {item.publicId}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </DialogContent>
      </Dialog>
    </div>
  );
}
