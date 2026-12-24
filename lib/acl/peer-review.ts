/**
 * Lexicographic Peer Review & Editorial Audit Trail System
 * Manages peer review threads, change proposals, reviewer feedback,
 * independent scientific arbitration, and version audit logs according
 * to the ACL v1.0 governance charter.
 */

import type { CertaintyCode, UserRole } from './types';

export type ReviewTargetField =
  | 'certainty_code'
  | 'lemma_text'
  | 'root_assignment'
  | 'sense_definition'
  | 'etymology_claim'
  | 'attestation_authenticity'
  | 'overall_entry';

export type ReviewStatus = 'open' | 'changes_requested' | 'approved' | 'rejected';

export interface ReviewComment {
  id: string;
  threadId: string;
  authorEmail: string;
  authorName: string;
  authorRole: UserRole;
  commentText: string;
  createdAt: string;
}

export interface ReviewDecision {
  decision: 'approved' | 'rejected' | 'changes_requested';
  decidedByEmail: string;
  decidedByName: string;
  decidedByRole: UserRole;
  rationale: string;
  decidedAt: string;
}

export interface ReviewThread {
  id: string;
  entryPublicId: string;
  entryLemma: string;
  field: ReviewTargetField;
  fieldLabelAr: string;
  title: string;
  status: ReviewStatus;
  authorEmail: string;
  authorName: string;
  authorRole: UserRole;
  assignedReviewerEmail: string | null;
  currentValue: string | null;
  proposedValue: string | null;
  certaintyCodeAffected?: CertaintyCode | null;
  comments: ReviewComment[];
  decision: ReviewDecision | null;
  createdAt: string;
  updatedAt: string;
}

export const REVIEW_FIELD_LABELS: Record<ReviewTargetField, { ar: string; en: string }> = {
  certainty_code: { ar: 'درجة اليقين (E1 – E5)', en: 'Certainty Code (E1 – E5)' },
  lemma_text: { ar: 'اللفظ وضبط التشكيل', en: 'Lemma & Diacritics' },
  root_assignment: { ar: 'إسناد الجذر الصرفي', en: 'Root Assignment' },
  sense_definition: { ar: 'صياغة المعنى والشواهد', en: 'Sense Definition' },
  etymology_claim: { ar: 'الفرضية التأصيلية', en: 'Etymological Hypothesis' },
  attestation_authenticity: { ar: 'صحة نسبة الشاهد للمصدر', en: 'Attestation Authenticity' },
  overall_entry: { ar: 'اعتماد نشر المدخل الكامل', en: 'Full Entry Publication' },
};

export const REVIEW_STATUS_LABELS: Record<ReviewStatus, { ar: string; en: string; colorClass: string }> = {
  open: { ar: 'قيد المراجعة', en: 'Open Review', colorClass: 'text-primary' },
  changes_requested: { ar: 'ملاحظات مطلوبة', en: 'Changes Requested', colorClass: 'text-bronze' },
  approved: { ar: 'معتمد ومحكّم', en: 'Approved', colorClass: 'text-emerald-600 dark:text-emerald-400' },
  rejected: { ar: 'مرفوض تحريرياً', en: 'Rejected', colorClass: 'text-destructive' },
};

// In-memory persistent seed review threads for active entries
let IN_MEMORY_THREADS: ReviewThread[] = [
  {
    id: 'REV-001',
    entryPublicId: 'ACL-LEX-000017',
    entryLemma: 'بَيَان',
    field: 'certainty_code',
    fieldLabelAr: 'درجة اليقين (E1 – E5)',
    title: 'ترقية يقين جذر (ب ي ن) من E2 إلى E1 نظراً لتوافر شواهد القرآن والمعاجم الخمسة',
    status: 'approved',
    authorEmail: 'editor.linguistics@acl.org',
    authorName: 'د. عاصم اللغوي',
    authorRole: 'editor',
    assignedReviewerEmail: 'arbitrator@acl.org',
    currentValue: 'E2',
    proposedValue: 'E1',
    certaintyCodeAffected: 'E1',
    comments: [
      {
        id: 'c-01',
        threadId: 'REV-001',
        authorEmail: 'editor.linguistics@acl.org',
        authorName: 'د. عاصم اللغوي',
        authorRole: 'editor',
        commentText: 'تم توثيق ورود الجذر في سورة الرحمن (علمه البيان) وفي العين واللسان والمقاييس دون أي خلاف معجمي.',
        createdAt: '2026-12-24T10:15:00.000Z',
      },
      {
        id: 'c-02',
        threadId: 'REV-001',
        authorEmail: 'arbitrator@acl.org',
        authorName: 'أ.د. عبد القاهر المراجع',
        authorRole: 'scientific_council',
        commentText: 'فحصت الشواهد والمراجع، الترقية إلى E1 مستحقة تماماً وفق المعيار الأول لمقياس اليقين.',
        createdAt: '2026-12-24T10:30:00.000Z',
      },
    ],
    decision: {
      decision: 'approved',
      decidedByEmail: 'arbitrator@acl.org',
      decidedByName: 'أ.د. عبد القاهر المراجع',
      decidedByRole: 'scientific_council',
      rationale: 'ثبوت الشواهد النصية القطعية في القرآن الكريم والمعاجم الخمسة الأولى دون اضطراب.',
      decidedAt: '2026-12-24T10:32:00.000Z',
    },
    createdAt: '2026-12-24T10:15:00.000Z',
    updatedAt: '2026-12-24T10:32:00.000Z',
  },
  {
    id: 'REV-002',
    entryPublicId: 'ACL-LEX-000012',
    entryLemma: 'قَهْوَة',
    field: 'etymology_claim',
    fieldLabelAr: 'الفرضية التأصيلية',
    title: 'تحكيم فرضية الانتقال من الخمر إلى البن (E4) وضبط مصادر الزبيدي',
    status: 'open',
    authorEmail: 'it.almadarph@gmail.com',
    authorName: 'محرر النظام',
    authorRole: 'editor',
    assignedReviewerEmail: 'scientific.council@acl.org',
    currentValue: 'فرضية وحيدة غير مفصلة',
    proposedValue: 'فصل فرضية الإقهاء التراثية (تثبيط الشهية) عن فرضية منشأ البن اليمني المتأخر',
    certaintyCodeAffected: 'E4',
    comments: [
      {
        id: 'c-03',
        threadId: 'REV-002',
        authorEmail: 'it.almadarph@gmail.com',
        authorName: 'محرر النظام',
        authorRole: 'editor',
        commentText: 'نظراً لأن القهوة تحمل تصنيف E4 (متنازع فيه)، فإن الفصل بين الاستعمالين ضروري علمياً حتى لا يُظن أن العرب الجاهليين شربوا البن.',
        createdAt: '2026-12-24T11:00:00.000Z',
      },
    ],
    decision: null,
    createdAt: '2026-12-24T11:00:00.000Z',
    updatedAt: '2026-12-24T11:00:00.000Z',
  },
];

export interface CreateThreadInput {
  entryPublicId: string;
  entryLemma: string;
  field: ReviewTargetField;
  title: string;
  authorEmail: string;
  authorName: string;
  authorRole: UserRole;
  currentValue?: string | null;
  proposedValue?: string | null;
  certaintyCodeAffected?: CertaintyCode | null;
  initialCommentText?: string;
}

export function createReviewThread(input: CreateThreadInput): ReviewThread {
  if (!input.title || input.title.trim().length < 5) {
    throw new Error('عنوان المراجعة يجب أن يحتوي على 5 أحرف على الأقل.');
  }

  const threadId = `REV-${String(IN_MEMORY_THREADS.length + 1).padStart(3, '0')}`;
  const now = new Date().toISOString();

  const comments: ReviewComment[] = [];
  if (input.initialCommentText?.trim()) {
    comments.push({
      id: `c-${Date.now()}-1`,
      threadId,
      authorEmail: input.authorEmail,
      authorName: input.authorName,
      authorRole: input.authorRole,
      commentText: input.initialCommentText.trim(),
      createdAt: now,
    });
  }

  const newThread: ReviewThread = {
    id: threadId,
    entryPublicId: input.entryPublicId,
    entryLemma: input.entryLemma,
    field: input.field,
    fieldLabelAr: REVIEW_FIELD_LABELS[input.field].ar,
    title: input.title.trim(),
    status: 'open',
    authorEmail: input.authorEmail,
    authorName: input.authorName,
    authorRole: input.authorRole,
    assignedReviewerEmail: null,
    currentValue: input.currentValue ?? null,
    proposedValue: input.proposedValue ?? null,
    certaintyCodeAffected: input.certaintyCodeAffected ?? null,
    comments,
    decision: null,
    createdAt: now,
    updatedAt: now,
  };

  IN_MEMORY_THREADS = [newThread, ...IN_MEMORY_THREADS];
  return newThread;
}

export function addReviewComment(
  threadId: string,
  input: {
    authorEmail: string;
    authorName: string;
    authorRole: UserRole;
    commentText: string;
  }
): ReviewComment {
  const thread = IN_MEMORY_THREADS.find((t) => t.id === threadId);
  if (!thread) {
    throw new Error(`لم يتم العثور على موضوع المراجعة: ${threadId}`);
  }

  if (!input.commentText || input.commentText.trim().length < 2) {
    throw new Error('نص التعليق لا يمكن أن يكون فارغاً.');
  }

  const comment: ReviewComment = {
    id: `c-${Date.now()}`,
    threadId,
    authorEmail: input.authorEmail,
    authorName: input.authorName,
    authorRole: input.authorRole,
    commentText: input.commentText.trim(),
    createdAt: new Date().toISOString(),
  };

  thread.comments.push(comment);
  thread.updatedAt = comment.createdAt;
  return comment;
}

export function submitReviewDecision(
  threadId: string,
  input: {
    decision: 'approved' | 'rejected' | 'changes_requested';
    decidedByEmail: string;
    decidedByName: string;
    decidedByRole: UserRole;
    rationale: string;
  }
): ReviewThread {
  const thread = IN_MEMORY_THREADS.find((t) => t.id === threadId);
  if (!thread) {
    throw new Error(`لم يتم العثور على موضوع المراجعة: ${threadId}`);
  }

  // Governance rule 1: Independent Reviewer constraint (Self-approval forbidden)
  if (thread.authorEmail.toLowerCase() === input.decidedByEmail.toLowerCase()) {
    throw new Error('وفق الميثاق العلمي للمعجم العربي، لا يجوز للمحرر أو مقترح التعديل اعتماد قراره بنفسه؛ يلزم تحكيم مستقل من محرر أقران أو عضو هيئة علمية.');
  }

  // Governance rule 2: E4 / Disputed certainty requires scientific council or arbitrator role
  if (thread.certaintyCodeAffected === 'E4' || thread.field === 'etymology_claim') {
    const allowedRoles: UserRole[] = ['scientific_council', 'arbitrator', 'chief_editor', 'super_admin'];
    if (!allowedRoles.includes(input.decidedByRole)) {
      throw new Error('تحكيم حالات الخلاف التأصيلي وحالات E4 يتطلب صفة عضو مجلس علمي أو محكّم مستقل أو رئيس تحرير.');
    }
  }

  // Governance rule 3: Decision rationale is mandatory
  if (!input.rationale || input.rationale.trim().length < 8) {
    throw new Error('تسبيب القرار العلمي إلزامي ويجب ألا يقل عن 8 أحرف لضمان سلامة سجل التحكيم.');
  }

  const now = new Date().toISOString();
  thread.status = input.decision;
  thread.decision = {
    decision: input.decision,
    decidedByEmail: input.decidedByEmail,
    decidedByName: input.decidedByName,
    decidedByRole: input.decidedByRole,
    rationale: input.rationale.trim(),
    decidedAt: now,
  };
  thread.updatedAt = now;

  return thread;
}

export function getEntryReviewThreads(entryPublicId: string): ReviewThread[] {
  return IN_MEMORY_THREADS.filter((t) => t.entryPublicId === entryPublicId);
}

export function getAllReviewThreads(filterStatus?: ReviewStatus | 'all'): ReviewThread[] {
  if (!filterStatus || filterStatus === 'all') {
    return IN_MEMORY_THREADS;
  }
  return IN_MEMORY_THREADS.filter((t) => t.status === filterStatus);
}
