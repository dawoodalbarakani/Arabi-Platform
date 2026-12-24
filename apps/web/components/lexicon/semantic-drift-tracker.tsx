'use client';

import { BookOpen, Clock3, Quote, TrendingUp } from 'lucide-react';
import { useApp } from '@/components/providers/app-providers';
import { buildSemanticDriftReport } from '@/lib/acl/semantic-drift';
import type { EntryDetailDTO } from '@/lib/acl/types';

export function SemanticDriftTracker({ entry }: { entry: EntryDetailDTO }) {
  const { locale, dir } = useApp();
  const isAr = locale === 'ar';
  const report = buildSemanticDriftReport(entry);

  return (
    <section dir={dir} className="space-y-5">
      <header className="acl-archival-frame rounded-2xl border border-border bg-card/80 p-5 sm:p-7 space-y-4">
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <TrendingUp className="h-4 w-4 text-bronze" />
          <span className="font-mono">SEMANTIC-DRIFT · HISTORICAL USAGE</span>
        </div>
        <div className="space-y-2">
          <h2 className="font-arabic-display text-2xl sm:text-3xl font-bold">
            {isAr ? 'مسار التطور الدلالي' : 'Historical Semantic Development'}
          </h2>
          <p className="font-arabic-display text-lg text-muted-foreground">{report.lemmaText}</p>
          <p className="text-sm leading-7 text-muted-foreground">
            {isAr ? report.trajectorySummaryAr : report.trajectorySummaryEn}
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="rounded-lg border border-border/70 bg-background/60 p-3">
            <span className="text-xs text-muted-foreground">{isAr ? 'الجذر' : 'Root'}</span>
            <p className="mt-1 font-arabic-display text-lg font-semibold">{report.root}</p>
          </div>
          <div className="rounded-lg border border-border/70 bg-background/60 p-3">
            <span className="text-xs text-muted-foreground">{isAr ? 'الامتداد التاريخي التقديري' : 'Estimated historical span'}</span>
            <p className="mt-1 font-mono text-lg font-semibold" dir="ltr">{report.historicalSpanYears.toLocaleString(isAr ? 'ar' : 'en')} {isAr ? 'سنة' : 'years'}</p>
          </div>
          <div className="rounded-lg border border-border/70 bg-background/60 p-3">
            <span className="text-xs text-muted-foreground">{isAr ? 'المراحل المعروضة' : 'Documented stages shown'}</span>
            <p className="mt-1 font-mono text-lg font-semibold">{report.eras.length}</p>
          </div>
        </div>
        <p className="text-xs leading-6 text-muted-foreground">
          {isAr
            ? 'هذا المسار تركيب تحليلي من الشواهد والبيانات المتاحة، وليس تأريخاً قطعياً لكل استعمال. تُراجع إحالات كل مرحلة مستقلة.'
            : 'This is an analytical synthesis of available attestations, not a definitive chronology of every usage. Review each stage’s citations independently.'}
        </p>
      </header>

      <div className="space-y-4">
        {report.eras.map((era, index) => (
          <article key={era.id} className="relative rounded-xl border border-border bg-card p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-primary/30 bg-primary/5 font-mono text-xs text-primary">{index + 1}</span>
                <div className="space-y-1">
                  <h3 className="font-arabic-display text-lg font-bold">{isAr ? era.eraNameAr : era.eraNameEn}</h3>
                  <p className="text-xs text-muted-foreground">{era.centurySpan}</p>
                </div>
              </div>
              <span className="rounded-md border border-border bg-muted/40 px-2 py-1 text-[11px] text-muted-foreground">{era.driftVector.replaceAll('_', ' ')}</span>
            </div>
            <div className="rounded-lg bg-muted/30 p-3 space-y-1">
              <p className="text-xs font-semibold">{isAr ? 'المعنى الغالب في هذه المرحلة' : 'Predominant sense in this stage'}</p>
              <p className="text-sm leading-7 text-muted-foreground">{isAr ? era.predominantSenseAr : era.predominantSenseEn}</p>
              <p className="text-xs text-bronze">{era.semanticAxis}</p>
            </div>
            {era.citations.length > 0 ? (
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground">
                  <Quote className="h-3.5 w-3.5" />
                  {isAr ? 'الشواهد والإحالات' : 'Attestations & references'}
                </div>
                <div className="grid gap-2">
                  {era.citations.map((citation) => (
                    <blockquote key={citation.id} className="rounded-lg border border-border/70 p-3 space-y-2">
                      <p className="font-arabic-display text-sm leading-7">{citation.excerpt}</p>
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-muted-foreground">
                        <BookOpen className="h-3 w-3" />
                        <span>{citation.sourceWork}</span>
                        <span>·</span>
                        <span>{citation.authorOrPoet}</span>
                        <span>·</span>
                        <span>{citation.dateOrCentury}</span>
                        <span>·</span>
                        <span>{citation.genre}</span>
                      </div>
                      <p className="text-xs text-bronze">{citation.semanticAxisPoint}</p>
                    </blockquote>
                  ))}
                </div>
              </div>
            ) : (
              <p className="text-xs text-muted-foreground">{isAr ? 'لا توجد إحالات مستقلة مسجلة لهذه المرحلة في البيانات الحالية.' : 'No independent citations are recorded for this stage in the current dataset.'}</p>
            )}
          </article>
        ))}
      </div>
      <p className="flex items-center gap-2 text-xs text-muted-foreground">
        <Clock3 className="h-3.5 w-3.5" />
        {isAr ? 'ترتيب المراحل تنظيمي؛ لا يغني عن نقد النصوص ومراجعة مصادرها.' : 'Stages are ordered for presentation; source criticism and verification remain essential.'}
      </p>
    </section>
  );
}
