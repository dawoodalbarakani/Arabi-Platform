import type { EditorialStatus, UserRole } from './types';
import { hasPermission } from './constants';

export const ALLOWED_TRANSITIONS: Record<EditorialStatus, EditorialStatus[]> = {
  discovered: ['candidate', 'under_research', 'rejected'],
  candidate: ['under_research', 'draft', 'rejected'],
  under_research: ['draft', 'under_arbitration', 'rejected'],
  draft: ['under_review', 'under_research', 'rejected'],
  under_review: ['approved', 'under_arbitration', 'draft', 'rejected'],
  under_arbitration: ['approved', 'draft', 'rejected'],
  approved: ['published', 'draft', 'under_arbitration'],
  published: ['revised', 'deprecated'],
  revised: ['under_review', 'published', 'deprecated'],
  deprecated: ['draft', 'revised'],
  rejected: ['candidate', 'draft'],
};

export interface TransitionCheckInput {
  fromStatus: EditorialStatus;
  toStatus: EditorialStatus;
  senseCount: number;
  actorId: string;
  actorRole: UserRole;
  createdBy: string | null;
  reason?: string;
}

export interface TransitionCheckResult {
  allowed: boolean;
  code?: string;
  messageAr?: string;
  messageEn?: string;
}

/**
 * Enforces ACL-EDITORIAL-001 scientific governance rules:
 * 1. Transition must be valid in the 11-state lifecycle.
 * 2. Actor role must hold required permission.
 * 3. Independent Approval Rule: editor cannot independently approve their own entry
 *    (unless explicitly super_admin performing initial system review override? NO — even
 *     editors/chief_editors cannot self-approve; only a distinct user or arbitrator can).
 * 4. Published Sense Invariant: entry cannot become `published` without >= 1 sense.
 * 5. Rejection requires a documented reason.
 */
export function evaluateWorkflowTransition(
  input: TransitionCheckInput
): TransitionCheckResult {
  const { fromStatus, toStatus, senseCount, actorId, actorRole, createdBy, reason } = input;

  if (fromStatus === toStatus) {
    return {
      allowed: false,
      code: 'NO_CHANGE',
      messageAr: 'المدخل في هذه الحالة بالفعل.',
      messageEn: 'Entry is already in this status.',
    };
  }

  const nextAllowed = ALLOWED_TRANSITIONS[fromStatus] ?? [];
  if (!nextAllowed.includes(toStatus)) {
    return {
      allowed: false,
      code: 'INVALID_TRANSITION',
      messageAr: `لا يمكن الانتقال مباشرةً من «${fromStatus}» إلى «${toStatus}».`,
      messageEn: `Cannot transition directly from '${fromStatus}' to '${toStatus}'.`,
    };
  }

  if (toStatus === 'under_review' && !hasPermission(actorRole, 'entries:submit')) {
    return {
      allowed: false,
      code: 'FORBIDDEN',
      messageAr: 'لا يملك دورك صلاحية إرسال المدخل للمراجعة.',
      messageEn: 'Your role does not have permission to submit entries for review.',
    };
  }

  if (toStatus === 'under_arbitration' && !hasPermission(actorRole, 'entries:review') && !hasPermission(actorRole, 'entries:submit')) {
    return {
      allowed: false,
      code: 'FORBIDDEN',
      messageAr: 'لا يملك دورك صلاحية الإحالة إلى التحكيم.',
      messageEn: 'Your role cannot escalate entries to arbitration.',
    };
  }

  if (toStatus === 'approved') {
    if (!hasPermission(actorRole, 'entries:approve')) {
      return {
        allowed: false,
        code: 'FORBIDDEN',
        messageAr: 'لا يملك دورك صلاحية اعتماد المداخل.',
        messageEn: 'Your role does not have permission to approve entries.',
      };
    }
    if (createdBy && createdBy === actorId && actorRole !== 'arbitrator') {
      return {
        allowed: false,
        code: 'SELF_APPROVAL_FORBIDDEN',
        messageAr:
          'لا يجوز للمحرر اعتماد مدخل أنشأه بنفسه؛ يلزم مراجع أو محكّم مستقل.',
        messageEn:
          'An editor cannot independently approve their own entry. Independent review is required.',
      };
    }
  }

  if (toStatus === 'published') {
    if (!hasPermission(actorRole, 'entries:publish')) {
      return {
        allowed: false,
        code: 'FORBIDDEN',
        messageAr: 'لا يملك دورك صلاحية النشر.',
        messageEn: 'Your role does not have permission to publish entries.',
      };
    }
    if (senseCount < 1) {
      return {
        allowed: false,
        code: 'MISSING_SENSE',
        messageAr: 'لا يمكن نشر مدخل معجمي دون معنى واحد على الأقل.',
        messageEn: 'A published ACL entry must contain at least one sense.',
      };
    }
  }

  if (toStatus === 'deprecated' && !hasPermission(actorRole, 'entries:deprecate')) {
    return {
      allowed: false,
      code: 'FORBIDDEN',
      messageAr: 'لا يملك دورك صلاحية ترك/إيقاف مدخل منشور.',
      messageEn: 'Your role does not have permission to deprecate entries.',
    };
  }

  if (toStatus === 'rejected') {
    if (!reason || reason.trim().length < 5) {
      return {
        allowed: false,
        code: 'REASON_REQUIRED',
        messageAr: 'يتطلب رفض المدخل توثيق سبب واضح (٥ أحرف على الأقل).',
        messageEn: 'Rejecting an entry requires a documented reason (min 5 characters).',
      };
    }
  }

  return { allowed: true };
}
