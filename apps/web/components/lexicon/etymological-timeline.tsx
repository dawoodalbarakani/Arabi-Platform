'use client';

import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  AlertTriangle,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Clock,
  Info,
  Landmark,
  ScrollText,
  Sparkles,
} from 'lucide-react';
import { useApp } from '@/components/providers/app-providers';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import {
  buildEtymologicalTimeline,
  type StageEvidenceStatus,
  type TimelineStage,
} from '@/lib/acl/etymology-timeline';
import { CERTAINTY_LABELS } from '@/lib/acl/constants';
import type { EntryDetailDTO } from '@/lib/acl/types';
import { cn } from '@/lib/utils';

const STATUS_META: Record<
  StageEvidenceStatus,
  {
    labelAr: string;
    labelEn: string;
    badgeClass: string;
    nodeClass: string;
    icon: React.ComponentType<{ className?: string }>;
  }
> = {
  reconstructed: {
    labelAr: 'إعادة بناء مفترَضة',
    labelEn: 'Reconstructed',
    badgeClass: 'border-amber-600/40 bg-amber-500/10 text-amber-800 dark:text-amber-300',
    nodeClass: 'border-amber-600 bg-amber-500/15 text-amber-700 dark:text-amber-300',
    icon: Sparkles,
  },
  attested: {
    labelAr: 'موثّق تاريخياً',
    labelEn: 'Attested',
    badgeClass: 'border-primary/40 bg-primary/10 text-primary',
    nodeClass: 'border-primary bg-primary/15 text-primary',
    icon: Landmark,
  },
  lexicographical: {
    labelAr: 'تأصيل معجمي',
    labelEn: 'Lexicographical',
    badgeClass: 'border-bronze/50 bg-bronze/10 text-bronze',
    nodeClass: 'border-bronze bg-bronze/15 text-bronze',
    icon: BookOpen,
  },
  contemporary: {
    labelAr: 'استعمال معاصر',
    labelEn: 'Contemporary',
    badgeClass: 'border-emerald-700/40 bg-emerald-600/10 text-emerald-800 dark:text-emerald-300',
    nodeClass: 'border-emerald-700 bg-emerald-600/15 text-emerald-700 dark:text-emerald-300',
    icon: Clock,
  },
  disputed: {
    labelAr: 'مختلف فيه (E4)',
    labelEn: 'Disputed (E4)',
    badgeClass: 'border-destructive/50 bg-destructive/10 text-destructive',
    nodeClass: 'border-destructive bg-destructive/15 text-destructive',
    icon: AlertTriangle,
  },
};

export function EtymologicalTimeline({ entry }: { entry: EntryDetailDTO }) {
  const { locale, dir } = useApp();
  const timeline = useMemo(() => buildEtymologicalTimeline(entry), [entry]);
  const [activeIndex, setActiveIndex] = useState(0);

  const clampedIndex = Math.min(activeIndex, Math.max(0, timeline.stages.length - 1));
  const activeStage: TimelineStage = timeline.stages[clampedIndex];
  const progressValue =
    timeline.stages.length > 1
      ? Math.round((clampedIndex / (timeline.stages.length - 1)) * 100)
      : 100;

  const hasDisputed = timeline.stages.some((s) => s.status === 'disputed');
  const PrevIcon = dir === 'rtl' ? ChevronRight : ChevronLeft;
  const NextIcon = dir === 'rtl' ? ChevronLeft : ChevronRight;
  const ActiveStatusMeta = STATUS_META[activeStage.status];
  const ActiveStatusIcon = ActiveStatusMeta.icon;
  const certaintyMeta = CERTAINTY_LABELS[activeStage.certainty];

  return (
    <section
      dir={dir}
      aria-label={
        locale === 'ar' ? 'المسار الزمني للتطور الدلالي' : 'Interactive Etymological Timeline'
      }
      className="space-y-5"
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-border pb-3">
        <div className="space-y-1">
          <p className="font-mono text-[11px] text-bronze tracking-wide">
            {locale === 'ar'
              ? `التطور الدلالي · ${timeline.stages.length} مراحل تاريخية`
              : `DIACHRONIC SHIFT · ${timeline.stages.length} STAGES`}
          </p>
          <h2 className="font-arabic-display text-2xl font-bold text-foreground flex items-center gap-2">
            <ScrollText className="h-5 w-5 text-primary shrink-0" />
            <span>
              {locale === 'ar'
                ? 'التسلسل الزمني والتأصيل الدلالي'
                : 'Etymological & Semantic Timeline'}
            </span>
          </h2>
          <p className="text-xs leading-relaxed text-muted-foreground max-w-2xl">
            {locale === 'ar'
              ? 'استعرض التحولات الصوتية والدلالية من الجذر السامي المقارَن حتى العربية المعاصرة مع التمييز الصريح بين المراحل المفترَضة والموثّقة والمختلف فيها.'
              : 'Explore semantic shifts from comparative Proto-Semitic through Classical Arabic to modern usage, distinguishing reconstructed, attested, and disputed stages.'}
          </p>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={clampedIndex === 0}
            onClick={() => setActiveIndex((prev) => Math.max(0, prev - 1))}
            className="h-9 px-3 text-xs"
          >
            <PrevIcon className="h-3.5 w-3.5" />
            <span>{locale === 'ar' ? 'السابق' : 'Previous'}</span>
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={clampedIndex >= timeline.stages.length - 1}
            onClick={() =>
              setActiveIndex((prev) => Math.min(timeline.stages.length - 1, prev + 1))
            }
            className="h-9 px-3 text-xs"
          >
            <span>{locale === 'ar' ? 'التالي' : 'Next'}</span>
            <NextIcon className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>

      {/* Honest scholarly framing alert */}
      {hasDisputed ? (
        <Alert className="border-destructive/40 bg-destructive/5">
          <AlertTriangle className="h-4 w-4 text-destructive" />
          <AlertTitle className="text-xs font-bold text-foreground">
            {locale === 'ar'
              ? 'تنبيه تحقيقي: أصل تأصيلي مختلف فيه (E4)'
              : 'Editorial Notice: Disputed Etymology (E4)'}
          </AlertTitle>
          <AlertDescription className="text-xs leading-relaxed text-muted-foreground">
            {locale === 'ar'
              ? 'يتضمن هذا المسار فرضيات متقابلة غير محسومة تاريخياً. يعرض المعجم كل مرحلة مع مستوى اليقين العلمي دون تقديم الافتراض على أنه حقيقة موثّقة.'
              : 'This timeline contains competing, unresolved etymological hypotheses. Reconstructed and disputed stages are labeled explicitly and never presented as settled attestations.'}
          </AlertDescription>
        </Alert>
      ) : !timeline.isCuratedSpecimen ? (
        <Alert className="border-bronze/40 bg-bronze/5">
          <Info className="h-4 w-4 text-bronze" />
          <AlertTitle className="text-xs font-bold text-foreground">
            {locale === 'ar'
              ? 'مسار مستنبط من بيانات السجل الحالية'
              : 'Metadata-Derived Timeline Summary'}
          </AlertTitle>
          <AlertDescription className="text-xs leading-relaxed text-muted-foreground">
            {locale === 'ar'
              ? 'لم يُحكَّم بعد تسلسل ساميّ تفصيلي لهذا المدخل؛ تُعرض هنا المراحل الأساسية المستندة حصراً إلى الجذر والمصادر والتعريف المسجّلة.'
              : 'A peer-reviewed Proto-Semitic reconstruction has not yet been attached to this record. Only stages grounded in stored root, source, and sense metadata are shown.'}
          </AlertDescription>
        </Alert>
      ) : null}

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-2 text-[11px]">
        {(Object.keys(STATUS_META) as StageEvidenceStatus[])
          .filter((key) => timeline.stages.some((st) => st.status === key))
          .map((key) => {
            const meta = STATUS_META[key];
            return (
              <span
                key={key}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-md border px-2 py-1 font-medium',
                  meta.badgeClass
                )}
              >
                <meta.icon className="h-3 w-3 shrink-0" />
                <span>{locale === 'ar' ? meta.labelAr : meta.labelEn}</span>
              </span>
            );
          })}
      </div>

      {/* Desktop horizontal chronological rail */}
      <div className="hidden md:block space-y-3 rounded-lg border border-border bg-card/70 p-4 sm:p-5">
        <div className="relative pt-1">
          <div
            aria-hidden="true"
            className="absolute top-5 inset-x-6 h-0.5 bg-border"
          />
          <div
            className="grid gap-3 relative"
            style={{
              gridTemplateColumns: `repeat(${timeline.stages.length}, minmax(0, 1fr))`,
            }}
          >
            {timeline.stages.map((stage, idx) => {
              const isSelected = idx === clampedIndex;
              const meta = STATUS_META[stage.status];
              return (
                <button
                  key={stage.id}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  aria-current={isSelected ? 'step' : undefined}
                  className={cn(
                    'group flex flex-col items-center text-center gap-2.5 rounded-lg p-2 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    isSelected ? 'bg-surface-elevated/90' : 'hover:bg-muted/40'
                  )}
                >
                  {/* Brass diamond marker */}
                  <span
                    className={cn(
                      'relative z-10 flex h-8 w-8 rotate-45 items-center justify-center border-2 bg-card transition-all',
                      meta.nodeClass,
                      isSelected
                        ? 'scale-110 shadow-sm ring-4 ring-bronze/15'
                        : 'opacity-80 group-hover:opacity-100'
                    )}
                  >
                    <span className="-rotate-45 font-mono text-[11px] font-bold tabular-nums">
                      {idx + 1}
                    </span>
                  </span>

                  <div className="space-y-0.5 min-w-0 w-full">
                    <span
                      dir="ltr"
                      className="block font-mono text-[10px] text-muted-foreground tabular-nums truncate"
                    >
                      {stage.periodSpan}
                    </span>
                    <span
                      className={cn(
                        'block text-xs font-bold leading-snug',
                        isSelected ? 'text-primary' : 'text-foreground'
                      )}
                    >
                      {locale === 'ar' ? stage.eraLabelAr : stage.eraLabelEn}
                    </span>
                    <span className="block font-arabic-display text-sm font-semibold text-foreground/85 truncate">
                      <bdi>{stage.form}</bdi>
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
        <Progress value={progressValue} className="h-1.5" />
      </div>

      {/* Mobile vertical chronological rail */}
      <div className="md:hidden space-y-2 relative ps-6">
        <div
          aria-hidden="true"
          className="absolute start-2.5 top-2 bottom-2 w-0.5 bg-border"
        />
        {timeline.stages.map((stage, idx) => {
          const isSelected = idx === clampedIndex;
          const meta = STATUS_META[stage.status];
          return (
            <button
              key={stage.id}
              type="button"
              onClick={() => setActiveIndex(idx)}
              aria-current={isSelected ? 'step' : undefined}
              className={cn(
                'relative w-full rounded-lg border p-3 text-start transition-all min-h-[56px]',
                isSelected
                  ? 'border-primary/60 bg-card shadow-xs'
                  : 'border-border bg-card/60 hover:bg-muted/40'
              )}
            >
              <span
                className={cn(
                  'absolute -start-[23px] top-4 h-4 w-4 rotate-45 border-2 bg-card',
                  meta.nodeClass,
                  isSelected && 'scale-110 ring-2 ring-bronze/25'
                )}
                aria-hidden="true"
              />
              <div className="flex items-start justify-between gap-2">
                <div className="space-y-0.5 min-w-0">
                  <span className="block text-xs font-bold text-foreground">
                    {locale === 'ar' ? stage.eraLabelAr : stage.eraLabelEn}
                  </span>
                  <span dir="ltr" className="block font-mono text-[10px] text-muted-foreground">
                    {stage.periodSpan}
                  </span>
                </div>
                <span className="font-arabic-display text-sm font-bold text-primary shrink-0">
                  <bdi>{stage.form}</bdi>
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Active Stage Detail Card */}
      <AnimatePresence mode="wait">
        <motion.article
          key={activeStage.id}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.2, ease: 'easeOut' }}
          className="acl-archival-frame rounded-lg bg-card p-5 sm:p-6 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 font-semibold text-foreground">
                <ActiveStatusIcon className="h-3.5 w-3.5 text-bronze" />
                <span>
                  {locale === 'ar' ? ActiveStatusMeta.labelAr : ActiveStatusMeta.labelEn}
                </span>
              </span>
              <span aria-hidden="true" className="text-muted-foreground">·</span>
              <span className="font-mono font-semibold text-bronze tabular-nums">
                {activeStage.certainty} · {certaintyMeta[locale]}
              </span>
            </div>
            <span dir="ltr" className="font-mono text-xs text-muted-foreground tabular-nums">
              {activeStage.periodSpan}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
            <div className="md:col-span-4 space-y-2 rounded-lg border border-border/80 bg-muted/30 p-4">
              <p className="text-[11px] font-medium text-muted-foreground">
                {locale === 'ar' ? 'الصيغة التاريخية / الجذر' : 'Historical Form / Root'}
              </p>
              <p className="font-arabic-display text-2xl sm:text-3xl font-bold leading-snug text-foreground break-words">
                <bdi>{activeStage.form}</bdi>
              </p>
              <Separator />
              <p className="text-xs text-muted-foreground">
                <span className="font-semibold text-foreground">
                  {locale === 'ar' ? 'الطبقة اللغوية: ' : 'Stratum: '}
                </span>
                {locale === 'ar' ? activeStage.languageLabelAr : activeStage.languageLabelEn}
              </p>
            </div>

            <div className="md:col-span-8 space-y-3">
              <div className="space-y-1">
                <p className="text-[11px] font-mono text-bronze">
                  {locale === 'ar' ? activeStage.eraLabelAr : activeStage.eraLabelEn}
                </p>
                <h3 className="font-arabic-display text-xl font-bold text-foreground">
                  {locale === 'ar' ? activeStage.shiftTitleAr : activeStage.shiftTitleEn}
                </h3>
              </div>

              <p dir="rtl" className="text-sm sm:text-base leading-relaxed text-foreground text-right">
                {activeStage.shiftSummaryAr}
              </p>
              <p dir="ltr" className="text-xs sm:text-sm leading-relaxed text-muted-foreground text-left">
                {activeStage.shiftSummaryEn}
              </p>

              <div className="pt-3 border-t border-border/70 flex items-start gap-2 text-xs text-muted-foreground">
                <Info className="h-3.5 w-3.5 text-bronze shrink-0 mt-0.5" />
                <span>
                  <strong className="text-foreground">
                    {locale === 'ar' ? 'التوثيق المصدري: ' : 'Provenance: '}
                  </strong>
                  {locale === 'ar' ? activeStage.sourceNoteAr : activeStage.sourceNoteEn}
                </span>
              </div>
            </div>
          </div>
        </motion.article>
      </AnimatePresence>
    </section>
  );
}
