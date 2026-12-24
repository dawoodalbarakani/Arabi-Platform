import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createReviewThread,
  addReviewComment,
  submitReviewDecision,
  getEntryReviewThreads,
  getAllReviewThreads,
} from './peer-review';

test('createReviewThread validates title and registers new thread', () => {
  assert.throws(() => {
    createReviewThread({
      entryPublicId: 'ACL-LEX-000001',
      entryLemma: 'كِتَاب',
      field: 'sense_definition',
      title: 'قصير',
      authorEmail: 'editor1@acl.org',
      authorName: 'محرر 1',
      authorRole: 'editor',
    });
  }, /5 أحرف/);

  const thread = createReviewThread({
    entryPublicId: 'ACL-LEX-000001',
    entryLemma: 'كِتَاب',
    field: 'sense_definition',
    title: 'تدقيق صياغة المعنى الأول وإضافة شاهد من لسان العرب',
    authorEmail: 'editor1@acl.org',
    authorName: 'محرر 1',
    authorRole: 'editor',
    initialCommentText: 'أقترح إعادة ترتيب الشاهد الشعري أولاً.',
  });

  assert.ok(thread.id.startsWith('REV-'));
  assert.equal(thread.status, 'open');
  assert.equal(thread.comments.length, 1);
});

test('addReviewComment appends comment and updates thread', () => {
  const thread = createReviewThread({
    entryPublicId: 'ACL-LEX-000014',
    entryLemma: 'عِلْم',
    field: 'certainty_code',
    title: 'طلب مراجعة درجة اليقين',
    authorEmail: 'editor2@acl.org',
    authorName: 'محرر 2',
    authorRole: 'editor',
  });

  const comment = addReviewComment(thread.id, {
    authorEmail: 'reviewer1@acl.org',
    authorName: 'مراجع 1',
    authorRole: 'reviewer',
    commentText: 'اطلعت على المصادر والشواهد مستقرة.',
  });

  assert.equal(comment.threadId, thread.id);
  assert.equal(thread.comments.length, 1);
});

test('submitReviewDecision forbids self-approval (Independent Review Rule)', () => {
  const thread = createReviewThread({
    entryPublicId: 'ACL-LEX-000010',
    entryLemma: 'حِكْمَة',
    field: 'lemma_text',
    title: 'مراجعة ضبط عين الكلمة',
    authorEmail: 'author@acl.org',
    authorName: 'المؤلف',
    authorRole: 'editor',
  });

  assert.throws(() => {
    submitReviewDecision(thread.id, {
      decision: 'approved',
      decidedByEmail: 'author@acl.org', // SAME AS AUTHOR
      decidedByName: 'المؤلف',
      decidedByRole: 'chief_editor',
      rationale: 'أرى أن التعديل ممتاز واعتمدته بنفسي.',
    });
  }, /لا يجوز للمحرر أو مقترح التعديل اعتماد قراره بنفسه/);
});

test('submitReviewDecision requires scientific council or arbitrator for E4 disputes', () => {
  const thread = createReviewThread({
    entryPublicId: 'ACL-LEX-000012',
    entryLemma: 'قَهْوَة',
    field: 'etymology_claim',
    title: 'تحكيم الخلاف التأصيلي بين الخمر والبن',
    authorEmail: 'editor@acl.org',
    authorName: 'محرر',
    authorRole: 'editor',
    certaintyCodeAffected: 'E4',
  });

  assert.throws(() => {
    submitReviewDecision(thread.id, {
      decision: 'approved',
      decidedByEmail: 'peer.editor@acl.org',
      decidedByName: 'محرر زميل',
      decidedByRole: 'editor', // NOT scientific council or arbitrator
      rationale: 'تم الاطلاع على المراجع والاعتماد مقبول.',
    });
  }, /حالات E4 يتطلب صفة عضو مجلس علمي أو محكّم مستقل/);
});

test('submitReviewDecision allows independent council approval with mandatory rationale', () => {
  const thread = createReviewThread({
    entryPublicId: 'ACL-LEX-000012',
    entryLemma: 'قَهْوَة',
    field: 'etymology_claim',
    title: 'تحكيم علمي لاعتماد تصنيف E4 وتفصيل فرضية البن',
    authorEmail: 'editor@acl.org',
    authorName: 'محرر',
    authorRole: 'editor',
    certaintyCodeAffected: 'E4',
  });

  // Short rationale fails
  assert.throws(() => {
    submitReviewDecision(thread.id, {
      decision: 'approved',
      decidedByEmail: 'council.member@acl.org',
      decidedByName: 'أ.د. المجلس العلمي',
      decidedByRole: 'scientific_council',
      rationale: 'موافق', // TOO SHORT
    });
  }, /تسبيب القرار العلمي إلزامي/);

  // Valid council decision succeeds
  const decided = submitReviewDecision(thread.id, {
    decision: 'approved',
    decidedByEmail: 'council.member@acl.org',
    decidedByName: 'أ.د. المجلس العلمي',
    decidedByRole: 'scientific_council',
    rationale: 'استوفت الفرضية شروط التحكيم التراثي مع تدوين الخلاف التاريخي وفق معيار E4.',
  });

  assert.equal(decided.status, 'approved');
  assert.equal(decided.decision?.decidedByEmail, 'council.member@acl.org');
});
