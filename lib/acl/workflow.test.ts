import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluateWorkflowTransition } from './workflow';

test('prevents publishing an entry without at least one sense', () => {
  const res = evaluateWorkflowTransition({
    fromStatus: 'approved',
    toStatus: 'published',
    senseCount: 0,
    actorId: 'u-chief',
    actorRole: 'chief_editor',
    createdBy: 'u-editor',
  });
  assert.equal(res.allowed, false);
  assert.equal(res.code, 'MISSING_SENSE');
});

test('prevents editor from independently approving their own entry', () => {
  const res = evaluateWorkflowTransition({
    fromStatus: 'under_review',
    toStatus: 'approved',
    senseCount: 1,
    actorId: 'u-editor-1',
    actorRole: 'chief_editor',
    createdBy: 'u-editor-1',
  });
  assert.equal(res.allowed, false);
  assert.equal(res.code, 'SELF_APPROVAL_FORBIDDEN');
});

test('allows independent approval and publication when entry has senses', () => {
  const approve = evaluateWorkflowTransition({
    fromStatus: 'under_review',
    toStatus: 'approved',
    senseCount: 2,
    actorId: 'u-reviewer',
    actorRole: 'chief_editor',
    createdBy: 'u-editor-1',
  });
  assert.equal(approve.allowed, true);

  const publish = evaluateWorkflowTransition({
    fromStatus: 'approved',
    toStatus: 'published',
    senseCount: 2,
    actorId: 'u-reviewer',
    actorRole: 'chief_editor',
    createdBy: 'u-editor-1',
  });
  assert.equal(publish.allowed, true);
});

test('requires documented reason for rejection and blocks invalid jumps', () => {
  const missingReason = evaluateWorkflowTransition({
    fromStatus: 'under_review',
    toStatus: 'rejected',
    senseCount: 1,
    actorId: 'u-reviewer',
    actorRole: 'reviewer',
    createdBy: 'u-editor-1',
    reason: '',
  });
  assert.equal(missingReason.allowed, false);
  assert.equal(missingReason.code, 'REASON_REQUIRED');

  const badJump = evaluateWorkflowTransition({
    fromStatus: 'draft',
    toStatus: 'published',
    senseCount: 1,
    actorId: 'u-admin',
    actorRole: 'super_admin',
    createdBy: 'u-editor-1',
  });
  assert.equal(badJump.allowed, false);
  assert.equal(badJump.code, 'INVALID_TRANSITION');
});
