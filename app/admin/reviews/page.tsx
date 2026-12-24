import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, CheckCircle2, Clock, Filter, MessageSquare, Scale, ShieldCheck } from 'lucide-react';
import { AuthGate } from '@/components/admin/auth-gate';
import { cookies } from 'next/headers';
import { hasPermission } from '@/lib/acl/constants';
import { getSessionUserFromToken } from '@/lib/auth/security';
import { Button } from '@/components/ui/button';
import { getAllReviewThreads, REVIEW_FIELD_LABELS, REVIEW_STATUS_LABELS } from '@/lib/acl/peer-review';
import { cn } from '@/lib/utils';

export const metadata: Metadata = {
  title: 'سجل مراجعة الأقران والتحكيم العلمي | المعجم العربي الشامل',
  description: 'إدارة مواضيع تدقيق ومراجعة الأقران وتتبع التعديلات والتحكيم المعجمي المستقل.',
};

export default async function AdminReviewsPage() {
  const cookieStore = await cookies();
  const user = getSessionUserFromToken(cookieStore.get('acl_session')?.value);
  const allThreads = user ? getAllReviewThreads() : [];
  const canReviewAll = user ? hasPermission(user.role, 'entries:review') : false;
  const threads = canReviewAll
    ? allThreads
    : allThreads.filter(
        (thread) =>
          thread.authorEmail === user?.email ||
          thread.comments.some((comment) => comment.authorEmail === user?.email)
      );
  const openCount = threads.filter((t) => t.status === 'open').length;
  const approvedCount = threads.filter((t) => t.status === 'approved').length;

  return (
    <AuthGate>
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8 space-y-8">
        {/* Header Plate */}
        <header className="acl-archival-frame relative rounded-2xl bg-card/85 p-6 sm:p-8 space-y-4 overflow-hidden">
          <div
            aria-hidden="true"
            className="acl-research-grid pointer-events-none absolute inset-0 opacity-40 [mask-image:linear-gradient(to_bottom,black_40%,transparent_100%)]"
          />
          <div className="relative flex flex-wrap items-center justify-between gap-3 text-xs text-muted-foreground border-b border-border/80 pb-3">
            <div className="flex items-center gap-2">
              <Scale className="h-4 w-4 text-bronze" />
              <span dir="ltr" className="font-mono text-[11px] font-semibold text-bronze">
                EDITORIAL-ARBITRATION · ACL-GOVERNANCE
              </span>
            </div>
            <Button asChild variant="outline" size="sm" className="h-8 text-xs">
              <Link href="/admin">العودة للوحة التحرير</Link>
            </Button>
          </div>

          <div className="relative space-y-2">
            <h1 className="font-arabic-display text-3xl sm:text-4xl font-bold text-foreground">
              سجل مراجعة الأقران والتحكيم العلمي المستقل
            </h1>
            <p className="max-w-3xl text-sm leading-relaxed text-muted-foreground">
              متابعة اقتراحات التعديل المعجمي وتدقيق درجات اليقين (E1 – E5) وتتبع تعليقات الأقران واعتماد قرارات المجلس العلمي لضمان جودة النشر والنزاهة المؤسسية.
            </p>
          </div>

          {/* Quick Metrics */}
          <div className="relative grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 text-xs">
            <div className="rounded-xl border border-border bg-card p-3 space-y-0.5">
              <span className="text-muted-foreground">إجمالي الموضوعات</span>
              <p className="font-mono text-2xl font-bold text-foreground tabular-nums">
                {threads.length}
              </p>
            </div>
            <div className="rounded-xl border border-border bg-card p-3 space-y-0.5">
              <span className="text-primary font-medium">قيد المراجعة المفتوحة</span>
              <p className="font-mono text-2xl font-bold text-primary tabular-nums">
                {openCount}
              </p>
            </div>
            <div className="rounded-xl border border-border bg-card p-3 space-y-0.5">
              <span className="text-emerald-600 dark:text-emerald-400 font-medium">معتمدة ومحكّمة</span>
              <p className="font-mono text-2xl font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                {approvedCount}
              </p>
            </div>
            <div className="rounded-xl border border-border bg-card p-3 space-y-0.5">
              <span className="text-bronze font-medium">حالات اليقين E4</span>
              <p className="font-mono text-2xl font-bold text-bronze tabular-nums">
                {threads.filter((t) => t.certaintyCodeAffected === 'E4').length}
              </p>
            </div>
          </div>
        </header>

        {/* Threads List */}
        <div className="space-y-4">
          <div className="flex items-center justify-between text-xs text-muted-foreground border-b border-border/80 pb-3">
            <span className="font-semibold text-foreground">
              قائمة مواضيع التحكيم النشطة
            </span>
            <span className="font-mono tabular-nums">{threads.length} سجل</span>
          </div>

          <div className="divide-y divide-border/80 rounded-xl border border-border bg-card overflow-hidden">
            {threads.map((t) => {
              const statusMeta = REVIEW_STATUS_LABELS[t.status];
              return (
                <article
                  key={t.id}
                  className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-muted/25 transition-colors"
                >
                  <div className="space-y-1.5 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                      <span dir="ltr" className="font-mono font-bold text-foreground tabular-nums">
                        {t.id}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-arabic-display text-base font-bold text-foreground">
                        {t.entryLemma}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono text-[11px] text-muted-foreground">
                        {t.entryPublicId}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="text-muted-foreground">{t.fieldLabelAr}</span>
                      {t.certaintyCodeAffected && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono font-semibold text-bronze text-[11px]">
                            {t.certaintyCodeAffected}
                          </span>
                        </>
                      )}
                    </div>

                    <h2 className="font-arabic-display text-base sm:text-lg font-bold text-foreground leading-snug">
                      {t.title}
                    </h2>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                      <span>
                        المقترح: <strong className="text-foreground">{t.authorName}</strong> ({t.authorRole})
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        {t.comments.length} تعليقات
                      </span>
                      {t.decision && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-emerald-600 dark:text-emerald-400 font-medium">
                            حُكّم بواسطة {t.decision.decidedByName}
                          </span>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <span className={cn('font-mono text-xs font-semibold px-2 py-0.5 rounded border border-border/80', statusMeta.colorClass)}>
                      {statusMeta.ar}
                    </span>
                    <Button asChild size="sm" variant="outline" className="h-9 gap-1 text-xs">
                      <Link href={`/admin/entries/${encodeURIComponent(t.entryPublicId)}#reviews`}>
                        <span>فحص وتدقيق</span>
                        <ArrowLeft className="h-3.5 w-3.5 rtl:block ltr:hidden" />
                        <ArrowRight className="h-3.5 w-3.5 rtl:hidden ltr:block" />
                      </Link>
                    </Button>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </div>
    </AuthGate>
  );
}
