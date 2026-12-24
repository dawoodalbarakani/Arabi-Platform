import { NextRequest, NextResponse } from 'next/server';
import {
  createReviewThread,
  addReviewComment,
  submitReviewDecision,
  getAllReviewThreads,
  getEntryReviewThreads,
  type ReviewStatus,
  type ReviewTargetField,
} from '@/lib/acl/peer-review';
import { hasPermission } from '@/lib/acl/constants';
import { requireAuth } from '@/lib/auth/security';

export async function GET(req: NextRequest) {
  const auth = requireAuth(req);
  if ('errorStatus' in auth) {
    return NextResponse.json({ error: auth.errorMessage }, { status: auth.errorStatus });
  }

  const { searchParams } = new URL(req.url);
  const entryPublicId = searchParams.get('entryId');
  const status = (searchParams.get('status') as ReviewStatus | 'all') || 'all';
  const canReviewAll = hasPermission(auth.user.role, 'entries:review');
  const isParticipant = (thread: { authorEmail: string; comments: Array<{ authorEmail: string }> }) =>
    thread.authorEmail === auth.user.email ||
    thread.comments.some((comment) => comment.authorEmail === auth.user.email);
  const filterThreads = <T extends { authorEmail: string; comments: Array<{ authorEmail: string }> }>(
    threads: T[]
  ) => (canReviewAll ? threads : threads.filter(isParticipant));

  if (entryPublicId) {
    const threads = getEntryReviewThreads(entryPublicId);
    return NextResponse.json({ threads: filterThreads(threads) });
  }

  const threads = getAllReviewThreads(status);
  return NextResponse.json({ threads: filterThreads(threads) });
}

export async function POST(req: NextRequest) {
  const auth = requireAuth(req);
  if ('errorStatus' in auth) {
    return NextResponse.json({ error: auth.errorMessage }, { status: auth.errorStatus });
  }
  const sessionUser = auth.user;

  try {
    const body = await req.json();
    const action = body.action || 'create_thread';

    if (action === 'create_thread') {
      if (
        !hasPermission(sessionUser.role, 'entries:write') &&
        !hasPermission(sessionUser.role, 'entries:review')
      ) {
        return NextResponse.json({ error: 'لا تملك صلاحية إنشاء طلب مراجعة.' }, { status: 403 });
      }
      const thread = createReviewThread({
        entryPublicId: body.entryPublicId,
        entryLemma: body.entryLemma,
        field: body.field as ReviewTargetField,
        title: body.title,
        authorEmail: sessionUser.email,
        authorName: sessionUser.displayName,
        authorRole: sessionUser.role,
        currentValue: body.currentValue,
        proposedValue: body.proposedValue,
        certaintyCodeAffected: body.certaintyCodeAffected,
        initialCommentText: body.commentText,
      });
      return NextResponse.json({ thread }, { status: 201 });
    }

    if (action === 'add_comment') {
      if (
        !hasPermission(sessionUser.role, 'entries:write') &&
        !hasPermission(sessionUser.role, 'entries:review')
      ) {
        return NextResponse.json({ error: 'لا تملك صلاحية المشاركة في المراجعة.' }, { status: 403 });
      }
      const comment = addReviewComment(body.threadId, {
        authorEmail: sessionUser.email,
        authorName: sessionUser.displayName,
        authorRole: sessionUser.role,
        commentText: body.commentText,
      });
      return NextResponse.json({ comment });
    }

    if (action === 'submit_decision') {
      if (!hasPermission(sessionUser.role, 'entries:review')) {
        return NextResponse.json({ error: 'لا تملك صلاحية إصدار قرار تحكيم أو مراجعة.' }, { status: 403 });
      }
      const thread = submitReviewDecision(body.threadId, {
        decision: body.decision,
        decidedByEmail: sessionUser.email,
        decidedByName: sessionUser.displayName,
        decidedByRole: sessionUser.role,
        rationale: body.rationale,
      });
      return NextResponse.json({ thread });
    }

    return NextResponse.json({ error: 'إجراء غير معروف.' }, { status: 400 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'حدث خطأ في معالجة طلب المراجعة.';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
