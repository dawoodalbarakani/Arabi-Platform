'use client';

import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  MessageSquare,
  Plus,
  Scale,
  Send,
  ShieldCheck,
  UserCheck,
  XCircle,
} from 'lucide-react';
import { toast } from 'sonner';
import { useApp } from '@/components/providers/app-providers';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import {
  REVIEW_FIELD_LABELS,
  REVIEW_STATUS_LABELS,
  type ReviewStatus,
  type ReviewTargetField,
  type ReviewThread,
} from '@/lib/acl/peer-review';
import { cn } from '@/lib/utils';

interface PeerReviewPanelProps {
  entryPublicId: string;
  entryLemma: string;
}

export function PeerReviewPanel({ entryPublicId, entryLemma }: PeerReviewPanelProps) {
  const { locale, dir } = useApp();
  const [threads, setThreads] = useState<ReviewThread[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeThreadId, setActiveThreadId] = useState<string | null>(null);

  // New Thread Form
  const [showNewThread, setShowNewThread] = useState(false);
  const [newField, setNewField] = useState<ReviewTargetField>('certainty_code');
  const [newTitle, setNewTitle] = useState('');
  const [newCurrentValue, setNewCurrentValue] = useState('');
  const [newProposedValue, setNewProposedValue] = useState('');
  const [newCommentText, setNewCommentText] = useState('');
  const [isSubmittingThread, setIsSubmittingThread] = useState(false);

  // Comment input
  const [commentInput, setCommentInput] = useState('');
  const [isPostingComment, setIsPostingComment] = useState(false);

  const [decisionAction, setDecisionAction] = useState<'approved' | 'rejected' | 'changes_requested' | null>(null);
  const [decisionRationale, setDecisionRationale] = useState('');
  const [isSubmittingDecision, setIsSubmittingDecision] = useState(false);

  const loadThreads = async () => {
    try {
      setIsLoading(true);
      const res = await fetch(`/api/v1/reviews?entryId=${encodeURIComponent(entryPublicId)}`);
      if (res.ok) {
        const data = await res.json();
        setThreads(data.threads || []);
        if (data.threads?.length > 0) {
          setActiveThreadId((prev) => prev || data.threads[0].id);
        }
      }
    } catch {
      // Keep existing
    } finally {
      setIsLoading(false);
    }
  };

  React.useEffect(() => {
    let mounted = true;
    fetch(`/api/v1/reviews?entryId=${encodeURIComponent(entryPublicId)}`)
      .then((res) => (res.ok ? res.json() : Promise.reject()))
      .then((data) => {
        if (mounted) {
          setThreads(data.threads || []);
          if (data.threads?.length > 0) {
            setActiveThreadId((prev) => prev || data.threads[0].id);
          }
        }
      })
      .catch(() => {})
      .finally(() => {
        if (mounted) setIsLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [entryPublicId]);

  const activeThread = threads.find((t) => t.id === activeThreadId) || threads[0] || null;

  const handleCreateThread = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || newTitle.trim().length < 5) {
      toast.error(locale === 'ar' ? 'العنوان يجب ألا يقل عن 5 أحرف.' : 'Title must be at least 5 chars.');
      return;
    }

    try {
      setIsSubmittingThread(true);
      const res = await fetch('/api/v1/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'create_thread',
          entryPublicId,
          entryLemma,
          field: newField,
          title: newTitle.trim(),
          currentValue: newCurrentValue.trim() || null,
          proposedValue: newProposedValue.trim() || null,
          certaintyCodeAffected: newField === 'certainty_code' ? (newProposedValue.trim() as any) : null,
          commentText: newCommentText.trim() || undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'تعذر إنشاء موضوع المراجعة.');
      }

      toast.success(locale === 'ar' ? 'تم فتح موضوع المراجعة بنجاح' : 'Created review thread');
      setShowNewThread(false);
      setNewTitle('');
      setNewCurrentValue('');
      setNewProposedValue('');
      setNewCommentText('');
      await loadThreads();
      if (data.thread?.id) {
        setActiveThreadId(data.thread.id);
      }
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'خطأ في الإرسال');
    } finally {
      setIsSubmittingThread(false);
    }
  };

  const handlePostComment = async () => {
    if (!activeThread || !commentInput.trim()) return;

    try {
      setIsPostingComment(true);
      const res = await fetch('/api/v1/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'add_comment',
          threadId: activeThread.id,
          commentText: commentInput.trim(),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'تعذر إضافة التعليق');
      }

      toast.success(locale === 'ar' ? 'أضيف تعليقك إلى سجل المراجعة' : 'Comment added to audit trail');
      setCommentInput('');
      await loadThreads();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'خطأ في التعليق');
    } finally {
      setIsPostingComment(false);
    }
  };

  const handleSubmitDecision = async () => {
    if (!activeThread || !decisionAction) return;
    if (!decisionRationale.trim() || decisionRationale.trim().length < 8) {
      toast.error(locale === 'ar' ? 'تسبيب القرار إلزامي (8 أحرف على الأقل).' : 'Rationale required (min 8 chars).');
      return;
    }

    try {
      setIsSubmittingDecision(true);
      const res = await fetch('/api/v1/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'submit_decision',
          threadId: activeThread.id,
          decision: decisionAction,
          rationale: decisionRationale.trim(),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'تعذر تحكيم المراجعة');
      }

      toast.success(locale === 'ar' ? 'تم تسجيل القرار العلمي في سجل التحكيم المستقل' : 'Recorded decision');
      setDecisionAction(null);
      setDecisionRationale('');
      await loadThreads();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'خطأ في التحكيم');
    } finally {
      setIsSubmittingDecision(false);
    }
  };

  return (
    <div dir={dir} className="space-y-6">
      {/* Top Header Plate */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border/80 pb-4">
        <div>
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Scale className="h-3.5 w-3.5 text-bronze" />
            <span dir="ltr" className="font-mono text-[11px] font-semibold text-bronze">
              PEER-REVIEW & SCIENTIFIC ARBITRATION
            </span>
          </div>
          <h3 className="font-arabic-display text-xl font-bold text-foreground mt-0.5">
            {locale === 'ar'
              ? `سجل تدقيق ومراجعة الأقران لمدخل «${entryLemma}»`
              : `Peer Review & Audit Trail for "${entryLemma}"`}
          </h3>
        </div>

        <Button
          type="button"
          size="sm"
          onClick={() => setShowNewThread((prev) => !prev)}
          className="gap-1.5 h-9"
        >
          <Plus className="h-4 w-4" />
          <span>{locale === 'ar' ? 'فتح موضوع تدقيق / تحكيم' : 'New Review Thread'}</span>
        </Button>
      </div>

      {/* New Thread Form Accordion / Card */}
      {showNewThread && (
        <form
          onSubmit={handleCreateThread}
          className="acl-archival-frame rounded-xl bg-card p-5 space-y-4 border border-primary/30"
        >
          <div className="flex items-center justify-between border-b border-border/80 pb-2.5">
            <span className="font-arabic-display text-base font-bold text-foreground">
              {locale === 'ar' ? 'فتح موضوع تدقيق علمي جديد' : 'Open New Review Thread'}
            </span>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setShowNewThread(false)}
              className="h-7 text-xs text-muted-foreground"
            >
              {locale === 'ar' ? 'إلغاء' : 'Cancel'}
            </Button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="space-y-1.5">
              <label className="font-medium text-foreground">
                {locale === 'ar' ? 'حقل التدقيق المستهدف' : 'Target Field'}
              </label>
              <Select
                value={newField}
                onValueChange={(v) => setNewField(v as ReviewTargetField)}
              >
                <SelectTrigger className="h-9 bg-card text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(REVIEW_FIELD_LABELS).map(([k, v]) => (
                    <SelectItem key={k} value={k} className="text-xs">
                      {v.ar}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <label className="font-medium text-foreground">
                {locale === 'ar' ? 'عنوان المراجعة أو الإشكال' : 'Review Thread Title'}
              </label>
              <Input
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder={locale === 'ar' ? 'مثال: تعديل درجة اليقين إلى E1...' : 'Brief title...'}
                className="h-9 text-xs"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="space-y-1.5">
              <label className="font-medium text-muted-foreground">
                {locale === 'ar' ? 'القيمة الحالية (إن وجدت)' : 'Current Value'}
              </label>
              <Input
                value={newCurrentValue}
                onChange={(e) => setNewCurrentValue(e.target.value)}
                placeholder={locale === 'ar' ? 'القيمة الحالية بالمدخل' : 'Current...'}
                className="h-9 text-xs"
              />
            </div>
            <div className="space-y-1.5">
              <label className="font-medium text-primary">
                {locale === 'ar' ? 'القيمة المقترحة للتعديل' : 'Proposed Value'}
              </label>
              <Input
                value={newProposedValue}
                onChange={(e) => setNewProposedValue(e.target.value)}
                placeholder={locale === 'ar' ? 'الصيغة أو القيمة البديلة الموصى بها' : 'Proposed...'}
                className="h-9 text-xs"
              />
            </div>
          </div>

          <div className="space-y-1.5 text-xs">
            <label className="font-medium text-foreground">
              {locale === 'ar' ? 'الشرح العلمي والأدلة الداعمة' : 'Scientific Rationale & References'}
            </label>
            <Textarea
              value={newCommentText}
              onChange={(e) => setNewCommentText(e.target.value)}
              placeholder={locale === 'ar' ? 'اذكر المصادر والشواهد التي تدعم هذا التعديل...' : 'Details...'}
              rows={3}
              className="text-xs leading-relaxed"
            />
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <Button
              type="submit"
              size="sm"
              disabled={isSubmittingThread}
              className="h-9 font-semibold"
            >
              {isSubmittingThread
                ? locale === 'ar' ? 'جاري التسجيل...' : 'Submitting...'
                : locale === 'ar' ? 'تسجيل وفتح المراجعة' : 'Submit Thread'}
            </Button>
          </div>
        </form>
      )}

      {/* Main Review Threads Display */}
      {threads.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-card/60 p-8 text-center space-y-2">
          <MessageSquare className="mx-auto h-7 w-7 text-muted-foreground/60" />
          <p className="font-arabic-display text-base font-bold text-foreground">
            {locale === 'ar' ? 'لا توجد موضوعات مراجعة مفتوحة لهذا المدخل' : 'No review threads open'}
          </p>
          <p className="text-xs text-muted-foreground max-w-sm mx-auto">
            {locale === 'ar'
              ? 'يمكن للمحررين والمحكمين فتح مواضيع تدقيق على درجات اليقين، وصياغة المعاني، والشواهد.'
              : 'Editors and scientific council members can initiate review threads here.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left / Start Threads List (4 cols) */}
          <div className="lg:col-span-4 space-y-2">
            <span className="text-xs font-semibold text-muted-foreground block px-1">
              {locale === 'ar'
                ? `مواضيع التدقيق (${threads.length})`
                : `Review Threads (${threads.length})`}
            </span>
            <div className="divide-y divide-border/80 rounded-xl border border-border bg-card overflow-hidden">
              {threads.map((t) => {
                const isActive = t.id === activeThread?.id;
                const statusMeta = REVIEW_STATUS_LABELS[t.status];
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setActiveThreadId(t.id)}
                    className={cn(
                      'w-full text-start p-3.5 space-y-1.5 transition-colors min-h-[64px]',
                      isActive
                        ? 'bg-muted/70 border-s-2 border-s-primary'
                        : 'hover:bg-muted/30'
                    )}
                  >
                    <div className="flex items-center justify-between gap-1 text-[11px]">
                      <span dir="ltr" className="font-mono text-muted-foreground tabular-nums">
                        {t.id}
                      </span>
                      <span className={cn('font-mono font-semibold text-[10px]', statusMeta.colorClass)}>
                        {locale === 'ar' ? statusMeta.ar : statusMeta.en}
                      </span>
                    </div>

                    <p className="font-arabic-display text-sm font-bold text-foreground leading-snug line-clamp-2">
                      {t.title}
                    </p>

                    <div className="flex items-center justify-between gap-1 text-[10px] text-muted-foreground pt-0.5">
                      <span>{t.fieldLabelAr}</span>
                      <span className="font-mono tabular-nums">
                        {t.comments.length} {locale === 'ar' ? 'تعليقات' : 'notes'}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right / End Thread Detail Panel (8 cols) */}
          {activeThread && (
            <div className="lg:col-span-8 acl-archival-frame rounded-xl bg-card p-5 sm:p-6 space-y-5">
              {/* Thread Masthead */}
              <div className="space-y-2 border-b border-border/80 pb-4">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                  <div className="flex items-center gap-2">
                    <span dir="ltr" className="font-mono font-bold text-foreground">
                      {activeThread.id}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-semibold text-primary">{activeThread.fieldLabelAr}</span>
                    <span aria-hidden="true">·</span>
                    <span>{activeThread.authorName} ({activeThread.authorRole})</span>
                  </div>

                  <span
                    className={cn(
                      'font-mono text-xs font-semibold tabular-nums',
                      REVIEW_STATUS_LABELS[activeThread.status].colorClass
                    )}
                  >
                    {locale === 'ar'
                      ? REVIEW_STATUS_LABELS[activeThread.status].ar
                      : REVIEW_STATUS_LABELS[activeThread.status].en}
                  </span>
                </div>

                <h4 className="font-arabic-display text-xl font-bold text-foreground leading-snug">
                  {activeThread.title}
                </h4>
              </div>

              {/* Proposed Value Diff Plate (if any) */}
              {(activeThread.currentValue || activeThread.proposedValue) && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs rounded-xl border border-border/80 bg-muted/30 p-3.5">
                  <div className="space-y-1">
                    <span className="text-[10px] font-mono text-muted-foreground uppercase">
                      {locale === 'ar' ? 'القيمة الحالية بالمعجم' : 'Current Value'}
                    </span>
                    <p className="font-mono text-xs text-foreground bg-card/80 p-2 rounded border border-border">
                      {activeThread.currentValue || '—'}
                    </p>
                  </div>
                  <div className="space-y-1">
                    <span className="text-[10px] font-mono text-primary uppercase">
                      {locale === 'ar' ? 'القيمة المقترحة من المراجع' : 'Proposed Value'}
                    </span>
                    <p className="font-mono text-xs text-primary font-semibold bg-primary/5 p-2 rounded border border-primary/25">
                      {activeThread.proposedValue || '—'}
                    </p>
                  </div>
                </div>
              )}

              {/* Decision Resolution Banner (if decided) */}
              {activeThread.decision && (
                <div className="rounded-xl border border-border/90 bg-muted/40 p-4 space-y-2 text-xs">
                  <div className="flex items-center justify-between gap-2 border-b border-border/70 pb-2">
                    <div className="flex items-center gap-1.5 font-semibold text-foreground">
                      <ShieldCheck className="h-4 w-4 text-primary" />
                      <span>{locale === 'ar' ? 'القرار العلمي النهائي والتحكيم:' : 'Arbitration Decision:'}</span>
                      <span className={cn('ms-1 font-mono', REVIEW_STATUS_LABELS[activeThread.status].colorClass)}>
                        {REVIEW_STATUS_LABELS[activeThread.status].ar}
                      </span>
                    </div>
                    <span dir="ltr" className="font-mono text-[10px] text-muted-foreground tabular-nums">
                      {activeThread.decision.decidedAt.slice(0, 10)}
                    </span>
                  </div>
                  <p className="leading-relaxed text-foreground">
                    <strong className="text-muted-foreground">{locale === 'ar' ? 'التسبيب العلمي: ' : 'Rationale: '}</strong>
                    {activeThread.decision.rationale}
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    {locale === 'ar' ? 'المحكّم المستقل: ' : 'Arbitrated by: '}
                    <strong className="text-foreground">{activeThread.decision.decidedByName}</strong> ({activeThread.decision.decidedByRole})
                  </p>
                </div>
              )}

              {/* Comments Timeline */}
              <div className="space-y-3">
                <span className="text-xs font-semibold text-muted-foreground block">
                  {locale === 'ar' ? 'سجل المناقشات والملاحظات:' : 'Discussion & Audit Log:'}
                </span>

                <div className="space-y-2.5">
                  {activeThread.comments.map((c) => (
                    <div
                      key={c.id}
                      className="rounded-lg border border-border/70 bg-card p-3 space-y-1 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
                        <span className="font-semibold text-foreground">
                          {c.authorName} <span className="font-normal opacity-80">({c.authorRole})</span>
                        </span>
                        <span dir="ltr" className="font-mono text-[10px] tabular-nums">
                          {c.createdAt.slice(0, 16).replace('T', ' ')}
                        </span>
                      </div>
                      <p className="leading-relaxed text-foreground/90">{c.commentText}</p>
                    </div>
                  ))}
                </div>

                {/* Reply / Comment Input */}
                <div className="flex gap-2 pt-2">
                  <Input
                    value={commentInput}
                    onChange={(e) => setCommentInput(e.target.value)}
                    placeholder={locale === 'ar' ? 'أضف ملاحظة أو استفساراً في سجل المراجعة...' : 'Add a note...'}
                    className="h-9 text-xs"
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        void handlePostComment();
                      }
                    }}
                  />
                  <Button
                    type="button"
                    size="sm"
                    onClick={handlePostComment}
                    disabled={isPostingComment || !commentInput.trim()}
                    className="h-9 px-3 gap-1 shrink-0"
                  >
                    <Send className="h-3.5 w-3.5" />
                    <span>{locale === 'ar' ? 'إرسال' : 'Send'}</span>
                  </Button>
                </div>
              </div>

              {/* Scientific Council / Arbitrator Decision Actions */}
              {activeThread.status === 'open' && (
                <div className="pt-4 border-t border-border/80 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                      <UserCheck className="h-3.5 w-3.5 text-bronze" />
                      <span>{locale === 'ar' ? 'التحكيم المستقل واعتماد القرار' : 'Arbitrate & Resolve'}</span>
                    </span>
                    <span className="text-[10px] text-muted-foreground">
                      {locale === 'ar' ? 'ميثاق النزاهة: لا يجوز للمحرر اعتماد مقترحه بنفسه' : 'No self-approval permitted'}
                    </span>
                  </div>

                  {!decisionAction ? (
                    <div className="flex flex-wrap items-center gap-2">
                      <Button
                        type="button"
                        size="sm"
                        variant="default"
                        onClick={() => setDecisionAction('approved')}
                        className="h-8 text-xs gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>{locale === 'ar' ? 'اعتماد التعديل' : 'Approve'}</span>
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => setDecisionAction('changes_requested')}
                        className="h-8 text-xs gap-1.5 border-bronze text-bronze hover:bg-bronze/10"
                      >
                        <Clock className="h-3.5 w-3.5" />
                        <span>{locale === 'ar' ? 'طلب تعديلات إضافية' : 'Request Changes'}</span>
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="destructive"
                        onClick={() => setDecisionAction('rejected')}
                        className="h-8 text-xs gap-1.5"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        <span>{locale === 'ar' ? 'رفض المقترح' : 'Reject'}</span>
                      </Button>
                    </div>
                  ) : (
                    <div className="rounded-xl border border-border p-3.5 space-y-2.5 bg-muted/20">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-foreground">
                          {decisionAction === 'approved' && (locale === 'ar' ? 'تأكيد اعتماد التعديل' : 'Confirm Approval')}
                          {decisionAction === 'changes_requested' && (locale === 'ar' ? 'طلب استدراك وتعديل' : 'Confirm Request')}
                          {decisionAction === 'rejected' && (locale === 'ar' ? 'تأكيد الرفض التحريري' : 'Confirm Rejection')}
                        </span>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => setDecisionAction(null)}
                          className="h-6 text-xs text-muted-foreground"
                        >
                          {locale === 'ar' ? 'إلغاء' : 'Cancel'}
                        </Button>
                      </div>

                      <Textarea
                        value={decisionRationale}
                        onChange={(e) => setDecisionRationale(e.target.value)}
                        placeholder={
                          locale === 'ar'
                            ? 'اكتب تسبيب القرار العلمي المستقل بالاستناد إلى شواهد المعاجم...'
                            : 'Provide scientific rationale...'
                        }
                        rows={2}
                        className="text-xs"
                      />

                      <Button
                        type="button"
                        size="sm"
                        disabled={isSubmittingDecision}
                        onClick={handleSubmitDecision}
                        className="h-8 text-xs font-semibold w-full sm:w-auto"
                      >
                        {isSubmittingDecision
                          ? locale === 'ar' ? 'جاري تسجيل القرار...' : 'Recording...'
                          : locale === 'ar' ? 'حفظ وتثبيت القرار العلمي' : 'Record Final Decision'}
                      </Button>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
