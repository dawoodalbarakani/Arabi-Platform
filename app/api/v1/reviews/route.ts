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
import { requireAuth } from '@/lib/auth/security';

export async function GET(req: NextRequest) {
  const auth = requireAuth(req, 'entries:review');
  if ('errorStatus' in auth) {
    return NextResponse.json({ error: auth.errorMessage }, { status: auth.errorStatus });
  }

  const { searchParams } = new URL(req.url);
  const entryPublicId = searchParams.get('entryId');
  const status = (searchParams.get('status') as ReviewStatus | 'all') || 'all';

  if (entryPublicId) {
    const threads = getEntryReviewThreads(entryPublicId);
    return NextResponse.json({ threads });
  }

  const threads = getAllReviewThreads(status);
  return NextResponse.json({ threads });
}

export async function POST(req: NextRequest) {
  const auth = requireAuth(req, 'entries:review');
  if ('errorStatus' in auth) {
    return NextResponse.json({ error: auth.errorMessage }, { status: auth.errorStatus });
  }
  const sessionUser = auth.user;

  try {
    const body = await req.json();
    const action = body.action || 'create_thread';

    if (action === 'create_thread') {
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
      const comment = addReviewComment(body.threadId, {
        authorEmail: sessionUser.email,
        authorName: sessionUser.displayName,
        authorRole: sessionUser.role,
        commentText: body.commentText,
      });
      return NextResponse.json({ comment });
    }

    if (action === 'submit_decision') {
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
