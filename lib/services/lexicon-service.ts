import crypto from 'node:crypto';
import {
  buildArabicSearchKeys,
  buildFtsPrefixQuery,
  editDistance,
  getArabicIndexLetter,
  normalizeArabicRoot,
} from '@/lib/arabic/normalize';
import { allocatePublicId, getDb, rebuildFtsForEntry, syncSequenceAtLeast } from '@/lib/db/sqlite';
import { evaluateWorkflowTransition } from '@/lib/acl/workflow';
import { evaluateEntryCompleteness } from '@/lib/acl/qa-completeness';
import { analyzeArabicMorphQuery, type MorphQueryAnalysis } from '@/lib/arabic/morph-query';
import type {
  ACLEntryJSONv1,
  AttestationDTO,
  CertaintyCode,
  DefinitionAudience,
  EditorialEventDTO,
  EditorialStatus,
  EntryDetailDTO,
  EntrySummaryDTO,
  EntryType,
  EtymologyClassification,
  FormType,
  MorphologyType,
  PronunciationSystem,
  RelationDirection,
  RelationType,
  RightsStatus,
  SenseStatus,
  SessionUser,
  SourceDTO,
  SourceType,
  TagDTO,
  TagVocabulary,
} from '@/lib/acl/types';

export interface SearchEntriesParams {
  q?: string;
  mode?: 'conservative' | 'extended' | 'exact' | 'root' | 'definition' | 'fuzzy';
  status?: string;
  pos?: string;
  domain?: string;
  region?: string;
  register?: string;
  period?: string;
  root?: string;
  letter?: string;
  certainty?: string;
  includeUnpublished?: boolean;
  page?: number;
  pageSize?: number;
}

export interface DashboardStats {
  totalEntries: number;
  publishedEntries: number;
  draftEntries: number;
  awaitingReview: number;
  totalSenses: number;
  totalSources: number;
  totalAttestations: number;
  totalRoots: number;
  totalForms: number;
  totalRelations: number;
  recentEvents: EditorialEventDTO[];
  statusBreakdown: Array<{ status: string; count: number }>;
  certaintyBreakdown: Array<{ certainty: string; count: number }>;
}

function safeJsonParse<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

/**
 * Node 22's `node:sqlite` returns objects with `null` prototypes, which React Server Components
 * cannot serialize to Client Components. Cloning via spread produces plain objects.
 */
function toPlainRows<T extends Record<string, unknown>>(rows: unknown[]): T[] {
  return rows.map((row) => ({ ...(row as T) }));
}

export function getDashboardStats(): DashboardStats {
  const db = getDb();
  const totalEntries = (db.prepare('SELECT COUNT(*) as c FROM lexical_entry').get() as { c: number }).c;
  const publishedEntries = (db.prepare("SELECT COUNT(*) as c FROM lexical_entry WHERE editorial_status = 'published'").get() as { c: number }).c;
  const draftEntries = (db.prepare("SELECT COUNT(*) as c FROM lexical_entry WHERE editorial_status IN ('discovered','candidate','under_research','draft')").get() as { c: number }).c;
  const awaitingReview = (db.prepare("SELECT COUNT(*) as c FROM lexical_entry WHERE editorial_status IN ('under_review','under_arbitration')").get() as { c: number }).c;
  const totalSenses = (db.prepare('SELECT COUNT(*) as c FROM sense').get() as { c: number }).c;
  const totalSources = (db.prepare('SELECT COUNT(*) as c FROM source').get() as { c: number }).c;
  const totalAttestations = (db.prepare('SELECT COUNT(*) as c FROM attestation').get() as { c: number }).c;
  const totalRoots = (db.prepare('SELECT COUNT(*) as c FROM root').get() as { c: number }).c;
  const totalForms = (db.prepare('SELECT COUNT(*) as c FROM lexical_form').get() as { c: number }).c;
  const totalRelations = (db.prepare('SELECT COUNT(*) as c FROM lexical_relation').get() as { c: number }).c;

  const statusBreakdown = toPlainRows<{ status: string; count: number }>(
    db
      .prepare('SELECT editorial_status as status, COUNT(*) as count FROM lexical_entry GROUP BY editorial_status ORDER BY count DESC')
      .all()
  );

  const certaintyBreakdown = toPlainRows<{ certainty: string; count: number }>(
    db
      .prepare('SELECT certainty_code as certainty, COUNT(*) as count FROM etymology_hypothesis WHERE is_preferred = 1 GROUP BY certainty_code ORDER BY certainty_code ASC')
      .all()
  );

  const recentEvents = listRecentEvents(10);

  return {
    totalEntries,
    publishedEntries,
    draftEntries,
    awaitingReview,
    totalSenses,
    totalSources,
    totalAttestations,
    totalRoots,
    totalForms,
    totalRelations,
    recentEvents,
    statusBreakdown,
    certaintyBreakdown,
  };
}

export function getPublicDashboardStats(): DashboardStats {
  const db = getDb();
  const count = (sql: string) => (db.prepare(sql).get() as { c: number }).c;

  const publishedEntries = count(
    "SELECT COUNT(*) as c FROM lexical_entry WHERE editorial_status = 'published'"
  );
  const totalSenses = count(
    `SELECT COUNT(*) as c FROM sense s
     JOIN lexical_entry e ON e.id = s.entry_id
     WHERE e.editorial_status = 'published'`
  );
  const totalSources = count(
    `SELECT COUNT(DISTINCT es.source_id) as c FROM entry_source es
     JOIN lexical_entry e ON e.id = es.entry_id
     WHERE e.editorial_status = 'published'`
  );
  const totalAttestations = count(
    `SELECT COUNT(DISTINCT a.id) as c FROM attestation a
     JOIN attestation_sense ats ON ats.attestation_id = a.id
     JOIN sense s ON s.id = ats.sense_id
     JOIN lexical_entry e ON e.id = s.entry_id
     WHERE e.editorial_status = 'published'`
  );
  const totalRoots = count(
    `SELECT COUNT(DISTINCT er.root_id) as c FROM entry_root er
     JOIN lexical_entry e ON e.id = er.entry_id
     WHERE e.editorial_status = 'published'`
  );
  const totalForms = count(
    `SELECT COUNT(*) as c FROM lexical_form f
     JOIN lexical_entry e ON e.id = f.entry_id
     WHERE e.editorial_status = 'published'`
  );
  const totalRelations = count(
    `SELECT COUNT(*) as c FROM lexical_relation r
     JOIN lexical_entry source_entry ON source_entry.id = COALESCE(
       r.source_entry_id,
       (SELECT entry_id FROM sense WHERE id = r.source_sense_id)
     )
     JOIN lexical_entry target_entry ON target_entry.id = COALESCE(
       r.target_entry_id,
       (SELECT entry_id FROM sense WHERE id = r.target_sense_id)
     )
     WHERE source_entry.editorial_status = 'published'
       AND target_entry.editorial_status = 'published'`
  );
  const certaintyBreakdown = toPlainRows<{ certainty: string; count: number }>(
    db.prepare(
      `SELECT h.certainty_code as certainty, COUNT(*) as count
       FROM etymology_hypothesis h
       JOIN lexical_entry e ON e.id = h.entry_id
       WHERE e.editorial_status = 'published' AND h.is_preferred = 1
       GROUP BY h.certainty_code ORDER BY h.certainty_code ASC`
    ).all()
  );

  return {
    totalEntries: publishedEntries,
    publishedEntries,
    draftEntries: 0,
    awaitingReview: 0,
    totalSenses,
    totalSources,
    totalAttestations,
    totalRoots,
    totalForms,
    totalRelations,
    recentEvents: [],
    statusBreakdown: [{ status: 'published', count: publishedEntries }],
    certaintyBreakdown,
  };
}

export function listRecentEvents(limit = 30): EditorialEventDTO[] {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT ev.id, ev.entry_id, e.public_id as entry_public_id, l.text_original as entry_lemma,
              ev.event_type, ev.from_status, ev.to_status, ev.actor_id, ev.actor_name,
              ev.event_at, ev.note
       FROM editorial_event ev
       JOIN lexical_entry e ON e.id = ev.entry_id
       JOIN lemma l ON l.entry_id = e.id
       ORDER BY ev.event_at DESC
       LIMIT ?`
    )
    .all(limit) as Array<{
      id: string;
      entry_id: string;
      entry_public_id: string;
      entry_lemma: string;
      event_type: string;
      from_status: string | null;
      to_status: string | null;
      actor_id: string | null;
      actor_name: string | null;
      event_at: string;
      note: string | null;
    }>;

  return rows.map((r) => ({
    id: r.id,
    entryId: r.entry_id,
    entryPublicId: r.entry_public_id,
    entryLemma: r.entry_lemma,
    eventType: r.event_type,
    fromStatus: r.from_status,
    toStatus: r.to_status,
    actorId: r.actor_id,
    actorName: r.actor_name,
    eventAt: r.event_at,
    note: r.note,
  }));
}

function hydrateEntrySummary(db: ReturnType<typeof getDb>, entryId: string, matchMode?: string): EntrySummaryDTO | null {
  const row = db
    .prepare(
      `SELECT e.id, e.public_id, e.entry_type, e.editorial_status, e.part_of_speech_json,
              e.version_no, e.is_demo, e.updated_at, l.text_original, l.search_key, l.transliteration
       FROM lexical_entry e
       JOIN lemma l ON l.entry_id = e.id
       WHERE e.id = ?`
    )
    .get(entryId) as
    | {
        id: string;
        public_id: string;
        entry_type: EntryType;
        editorial_status: EditorialStatus;
        part_of_speech_json: string;
        version_no: number;
        is_demo: number;
        updated_at: string;
        text_original: string;
        search_key: string;
        transliteration: string | null;
      }
    | undefined;

  if (!row) return null;

  const roots = db
    .prepare(
      `SELECT r.root_text, er.certainty_code FROM entry_root er JOIN root r ON r.id = er.root_id WHERE er.entry_id = ?`
    )
    .all(entryId) as Array<{ root_text: string; certainty_code: CertaintyCode | null }>;

  const morph = db
    .prepare('SELECT pattern_text FROM morphology_analysis WHERE entry_id = ? AND pattern_text IS NOT NULL LIMIT 1')
    .get(entryId) as { pattern_text: string } | undefined;

  const defAr = db
    .prepare(
      `SELECT d.definition_text FROM definition d JOIN sense s ON s.id = d.sense_id
       WHERE s.entry_id = ? AND d.language_code = 'ar' ORDER BY s.display_order ASC, d.is_preferred DESC LIMIT 1`
    )
    .get(entryId) as { definition_text: string } | undefined;

  const defEn = db
    .prepare(
      `SELECT d.definition_text FROM definition d JOIN sense s ON s.id = d.sense_id
       WHERE s.entry_id = ? AND d.language_code = 'en' ORDER BY s.display_order ASC, d.is_preferred DESC LIMIT 1`
    )
    .get(entryId) as { definition_text: string } | undefined;

  const ety = db
    .prepare(
      'SELECT classification, certainty_code, explanation FROM etymology_hypothesis WHERE entry_id = ? ORDER BY is_preferred DESC LIMIT 1'
    )
    .get(entryId) as { classification: string; certainty_code: CertaintyCode; explanation: string | null } | undefined;

  const tagRows = db
    .prepare(
      `SELECT t.vocabulary, t.label_ar FROM entry_tag et JOIN tag t ON t.id = et.tag_id WHERE et.entry_id = ?`
    )
    .all(entryId) as Array<{ vocabulary: string; label_ar: string }>;

  const senseRows = db
    .prepare(
      `SELECT s.id,
              (SELECT d.definition_text FROM definition d WHERE d.sense_id = s.id AND d.language_code = 'ar' ORDER BY d.is_preferred DESC LIMIT 1) as def_ar,
              (SELECT d.definition_text FROM definition d WHERE d.sense_id = s.id AND d.language_code = 'en' ORDER BY d.is_preferred DESC LIMIT 1) as def_en,
              (SELECT d.usage_note FROM definition d WHERE d.sense_id = s.id AND d.language_code = 'ar' ORDER BY d.is_preferred DESC LIMIT 1) as usage_note,
              (SELECT COUNT(*) FROM sense_example sx WHERE sx.sense_id = s.id) as example_count,
              (SELECT COUNT(*) FROM attestation_sense ax WHERE ax.sense_id = s.id) as attestation_count,
              (SELECT COUNT(*) FROM sense_tag st JOIN tag t ON t.id = st.tag_id WHERE st.sense_id = s.id AND t.vocabulary = 'domain') as domain_count
       FROM sense s
       WHERE s.entry_id = ?
       ORDER BY s.display_order ASC`
    )
    .all(entryId) as Array<{
      id: string;
      def_ar: string | null;
      def_en: string | null;
      usage_note: string | null;
      example_count: number;
      attestation_count: number;
      domain_count: number;
    }>;

  const senseCount = senseRows.length;
  const formCount = (db.prepare('SELECT COUNT(*) as c FROM lexical_form WHERE entry_id = ?').get(entryId) as { c: number }).c;
  const pronCount = (db.prepare('SELECT COUNT(*) as c FROM pronunciation WHERE entry_id = ?').get(entryId) as { c: number }).c;
  const sourceCount = (db.prepare('SELECT COUNT(*) as c FROM entry_source WHERE entry_id = ?').get(entryId) as { c: number }).c;
  const relationCount = (
    db
      .prepare('SELECT COUNT(*) as c FROM lexical_relation WHERE source_entry_id = ? OR target_entry_id = ?')
      .get(entryId, entryId) as { c: number }
  ).c;
  const attestationCount = (
    db
      .prepare(
        `SELECT COUNT(DISTINCT a.id) as c FROM attestation a
         JOIN attestation_sense asx ON asx.attestation_id = a.id
         JOIN sense s ON s.id = asx.sense_id
         WHERE s.entry_id = ?`
      )
      .get(entryId) as { c: number }
  ).c;

  const posList = safeJsonParse<string[]>(row.part_of_speech_json, []);
  const qa = evaluateEntryCompleteness({
    lemmaText: row.text_original,
    transliteration: row.transliteration,
    partOfSpeech: posList,
    rootText: roots[0]?.root_text ?? null,
    rootCertainty: roots[0]?.certainty_code ?? null,
    patternText: morph?.pattern_text ?? null,
    pronunciationCount: pronCount,
    formCount,
    senses: senseRows.map((sr) => ({
      definitionAr: sr.def_ar ?? '',
      definitionEn: sr.def_en ?? null,
      usageNote: sr.usage_note ?? null,
      exampleCount: Number(sr.example_count ?? 0),
      attestationCount: Number(sr.attestation_count ?? 0),
      domainCount: Number(sr.domain_count ?? 0),
    })),
    etymology: ety
      ? {
          classification: ety.classification,
          certaintyCode: ety.certainty_code,
          explanation: ety.explanation,
        }
      : null,
    sourceCount,
    relationCount,
  });

  return {
    id: row.id,
    publicId: row.public_id,
    entryType: row.entry_type,
    lemmaText: row.text_original,
    searchKey: row.search_key,
    partOfSpeech: posList,
    roots: roots.map((r) => r.root_text),
    primaryPattern: morph?.pattern_text ?? null,
    primaryDefinitionAr: defAr?.definition_text ?? null,
    primaryDefinitionEn: defEn?.definition_text ?? null,
    editorialStatus: row.editorial_status,
    certaintyCode: ety?.certainty_code ?? null,
    domains: tagRows.filter((t) => t.vocabulary === 'domain').map((t) => t.label_ar),
    regions: tagRows.filter((t) => t.vocabulary === 'region').map((t) => t.label_ar),
    registers: tagRows.filter((t) => t.vocabulary === 'register').map((t) => t.label_ar),
    senseCount,
    formCount,
    attestationCount,
    relationCount,
    qaScore: qa.score,
    qaTier: qa.tier,
    versionNo: row.version_no,
    isDemo: row.is_demo === 1,
    updatedAt: row.updated_at,
    matchMode,
  };
}

export function searchEntries(params: SearchEntriesParams = {}): {
  items: EntrySummaryDTO[];
  total: number;
  page: number;
  pageSize: number;
} {
  const db = getDb();
  const page = Math.max(1, params.page ?? 1);
  const pageSize = Math.min(100, Math.max(1, params.pageSize ?? 24));
  const includeUnpublished = params.includeUnpublished ?? true;

  const baseRows = db
    .prepare(
      `SELECT e.id, e.public_id, e.editorial_status, e.part_of_speech_json,
              l.text_original, l.search_key, l.search_key_extended, e.updated_at
       FROM lexical_entry e
       JOIN lemma l ON l.entry_id = e.id
       ORDER BY e.updated_at DESC, e.public_id ASC`
    )
    .all() as Array<{
      id: string;
      public_id: string;
      editorial_status: string;
      part_of_speech_json: string;
      text_original: string;
      search_key: string;
      search_key_extended: string;
      updated_at: string;
    }>;

  const qRaw = (params.q ?? '').trim();
  const qKeys = buildArabicSearchKeys(qRaw);
  const morphAnalysis = qRaw ? analyzeArabicMorphQuery(qRaw) : null;
  const mode = params.mode ?? 'conservative';

  // Optional FTS5 candidate set for speed
  let ftsIds = new Set<string>();
  if (qRaw) {
    const ftsQuery = buildFtsPrefixQuery(
      mode === 'extended' || mode === 'fuzzy' ? qKeys.extended : qKeys.conservative
    );
    if (ftsQuery) {
      try {
        const ftsMatches = db
          .prepare('SELECT entry_id FROM lexical_fts WHERE lexical_fts MATCH ? LIMIT 200')
          .all(ftsQuery) as Array<{ entry_id: string }>;
        ftsIds = new Set(ftsMatches.map((m) => m.entry_id));
      } catch {
        ftsIds = new Set();
      }
    }
  }

  // Preload tag/root/certainty/form lookup maps when filtering
  const scored: Array<{ id: string; score: number; matchMode: string }> = [];

  for (const row of baseRows) {
    if (!includeUnpublished && row.editorial_status !== 'published') continue;
    if (params.status && params.status !== 'all' && row.editorial_status !== params.status) continue;
    if (params.pos && params.pos !== 'all') {
      const posList = safeJsonParse<string[]>(row.part_of_speech_json, []);
      if (!posList.includes(params.pos)) continue;
    }
    if (params.letter && params.letter !== 'all') {
      if (getArabicIndexLetter(row.text_original) !== params.letter) continue;
    }

    if (params.root && params.root.trim()) {
      const normRoot = normalizeArabicRoot(params.root).compact;
      const rootMatch = db
        .prepare(
          `SELECT 1 FROM entry_root er JOIN root r ON r.id = er.root_id
           WHERE er.entry_id = ? AND r.search_key = ? LIMIT 1`
        )
        .get(row.id, normRoot);
      if (!rootMatch) continue;
    }

    const checkTag = (vocab: TagVocabulary, code?: string) => {
      if (!code || code === 'all') return true;
      const found = db
        .prepare(
          `SELECT 1 FROM entry_tag et JOIN tag t ON t.id = et.tag_id
           WHERE et.entry_id = ? AND t.vocabulary = ? AND t.code = ? LIMIT 1`
        )
        .get(row.id, vocab, code);
      return Boolean(found);
    };
    if (!checkTag('domain', params.domain)) continue;
    if (!checkTag('region', params.region)) continue;
    if (!checkTag('register', params.register)) continue;
    if (!checkTag('period', params.period)) continue;

    if (params.certainty && params.certainty !== 'all') {
      const cFound = db
        .prepare(
          `SELECT 1 FROM etymology_hypothesis WHERE entry_id = ? AND certainty_code = ? LIMIT 1`
        )
        .get(row.id, params.certainty);
      if (!cFound) continue;
    }

    if (!qRaw) {
      scored.push({ id: row.id, score: 10, matchMode: 'browse' });
      continue;
    }

    let score = 0;
    let matchMode = '';

    if (row.public_id.toLowerCase() === qRaw.toLowerCase()) {
      score = 120;
      matchMode = 'exact_id';
    } else if (row.text_original === qRaw) {
      score = 110;
      matchMode = 'exact_original';
    } else if (mode === 'exact') {
      if (row.text_original.includes(qRaw)) {
        score = 80;
        matchMode = 'exact_substring';
      }
    } else if (mode === 'root') {
      const qRoot = normalizeArabicRoot(qRaw).compact;
      const rm = db
        .prepare(
          `SELECT 1 FROM entry_root er JOIN root r ON r.id = er.root_id
           WHERE er.entry_id = ? AND (r.search_key = ? OR r.root_text LIKE ?) LIMIT 1`
        )
        .get(row.id, qRoot, `%${qRaw}%`);
      if (rm) {
        score = 95;
        matchMode = 'root';
      }
    } else if (mode === 'definition') {
      const dm = db
        .prepare(
          `SELECT 1 FROM definition d JOIN sense s ON s.id = d.sense_id
           WHERE s.entry_id = ? AND d.definition_text LIKE ? LIMIT 1`
        )
        .get(row.id, `%${qRaw}%`);
      if (dm) {
        score = 75;
        matchMode = 'definition';
      }
    } else {
      // Conservative or Extended / Fuzzy multi-signal ranking
      if (row.search_key === qKeys.conservative) {
        score = 100;
        matchMode = 'exact_conservative';
      } else if (
        (mode === 'extended' || mode === 'fuzzy') &&
        row.search_key_extended === qKeys.extended
      ) {
        score = 90;
        matchMode = 'exact_extended';
      } else if (row.search_key.startsWith(qKeys.conservative)) {
        score = 82;
        matchMode = 'prefix';
      } else if (
        (mode === 'extended' || mode === 'fuzzy') &&
        row.search_key_extended.startsWith(qKeys.extended)
      ) {
        score = 74;
        matchMode = 'prefix_extended';
      } else {
        // Check forms
        const formMatch = db
          .prepare(
            mode === 'extended' || mode === 'fuzzy'
              ? `SELECT 1 FROM lexical_form WHERE entry_id = ? AND (search_key_extended LIKE ? OR form_text LIKE ?) LIMIT 1`
              : `SELECT 1 FROM lexical_form WHERE entry_id = ? AND (search_key LIKE ? OR form_text LIKE ?) LIMIT 1`
          )
          .get(
            row.id,
            `%${mode === 'extended' || mode === 'fuzzy' ? qKeys.extended : qKeys.conservative}%`,
            `%${qRaw}%`
          );
        if (formMatch) {
          score = 68;
          matchMode = 'form';
        } else {
          // Check root
          const normRoot = normalizeArabicRoot(qRaw).compact;
          const rootMatch = normRoot.length >= 2
            ? db
                .prepare(
                  `SELECT 1 FROM entry_root er JOIN root r ON r.id = er.root_id
                   WHERE er.entry_id = ? AND r.search_key = ? LIMIT 1`
                )
                .get(row.id, normRoot)
            : undefined;
            if (rootMatch) {
            score = 65;
            matchMode = 'root';
          } else {
            const candidateRoots = morphAnalysis?.candidateRoots ?? [];
            let morphRootMatched = false;
            if (candidateRoots.length > 0) {
              const placeholders = candidateRoots.map(() => '?').join(', ');
              const mFound = db
                .prepare(
                  `SELECT 1 FROM entry_root er JOIN root r ON r.id = er.root_id
                   WHERE er.entry_id = ? AND r.search_key IN (${placeholders}) LIMIT 1`
                )
                .get(row.id, ...candidateRoots);
              morphRootMatched = Boolean(mFound);
            }
            if (morphRootMatched) {
              score = 62;
              matchMode = 'morph_root';
            } else if (ftsIds.has(row.id)) {
              score = 55;
              matchMode = 'definition';
            } else if (row.search_key.includes(qKeys.conservative)) {
              score = 50;
              matchMode = 'contains';
            } else if (mode === 'extended' || mode === 'fuzzy') {
              const dist = editDistance(row.search_key_extended, qKeys.extended);
              if (dist <= 2 && qKeys.extended.length >= 2) {
                score = 40 - dist * 5;
                matchMode = 'fuzzy';
              }
            }
          }
        }
      }
    }

    if (score > 0) {
      scored.push({ id: row.id, score, matchMode });
    }
  }

  scored.sort((a, b) => b.score - a.score);
  const total = scored.length;
  const start = (page - 1) * pageSize;
  const slice = scored.slice(start, start + pageSize);

  const items = slice
    .map((s) => hydrateEntrySummary(db, s.id, s.matchMode))
    .filter((x): x is EntrySummaryDTO => x !== null);

  return { items, total, page, pageSize };
}

export function getEntryDetail(idOrPublicId: string): EntryDetailDTO | null {
  const db = getDb();
  const row = db
    .prepare(
      `SELECT e.id, e.public_id, e.entry_type, e.language_code, e.script_code,
              e.editorial_status, e.part_of_speech_json, e.is_demo, e.version_no,
              e.created_at, e.updated_at, e.created_by, e.updated_by, e.approved_by,
              e.extensions_json,
              l.text_original, l.search_key, l.search_key_extended, l.display_diacritics,
              l.transliteration
       FROM lexical_entry e
       JOIN lemma l ON l.entry_id = e.id
       WHERE e.id = ? OR e.public_id = ?
       LIMIT 1`
    )
    .get(idOrPublicId, idOrPublicId) as
    | {
        id: string;
        public_id: string;
        entry_type: EntryType;
        language_code: string;
        script_code: string;
        editorial_status: EditorialStatus;
        part_of_speech_json: string;
        is_demo: number;
        version_no: number;
        created_at: string;
        updated_at: string;
        created_by: string | null;
        updated_by: string | null;
        approved_by: string | null;
        extensions_json: string;
        text_original: string;
        search_key: string;
        search_key_extended: string;
        display_diacritics: number;
        transliteration: string | null;
      }
    | undefined;

  if (!row) return null;

  const roots = (
    db
      .prepare(
        `SELECT r.id as root_id, r.public_id, r.root_text, r.search_key, r.root_type,
                er.relation_type, er.confidence, er.certainty_code, er.editorial_note
         FROM entry_root er
         JOIN root r ON r.id = er.root_id
         WHERE er.entry_id = ?`
      )
      .all(row.id) as Array<{
      root_id: string;
      public_id: string;
      root_text: string;
      search_key: string;
      root_type: 'consonantal' | 'quadriliteral' | 'extended' | 'other';
      relation_type: string;
      confidence: number | null;
      certainty_code: CertaintyCode | null;
      editorial_note: string | null;
    }>
  ).map((r) => ({
    rootId: r.root_id,
    publicId: r.public_id,
    rootText: r.root_text,
    searchKey: r.search_key,
    rootType: r.root_type,
    relationType: r.relation_type,
    confidence: r.confidence,
    certaintyCode: r.certainty_code,
    editorialNote: r.editorial_note,
  }));

  const forms = (
    db
      .prepare(
        `SELECT id, public_id, form_text, search_key, search_key_extended,
                form_type, features_json, register_code, region_code
         FROM lexical_form WHERE entry_id = ? ORDER BY created_at ASC`
      )
      .all(row.id) as Array<{
      id: string;
      public_id: string;
      form_text: string;
      search_key: string;
      search_key_extended: string;
      form_type: FormType;
      features_json: string;
      register_code: string | null;
      region_code: string | null;
    }>
  ).map((f) => ({
    id: f.id,
    publicId: f.public_id,
    formText: f.form_text,
    searchKey: f.search_key,
    searchKeyExtended: f.search_key_extended,
    formType: f.form_type,
    features: safeJsonParse<Record<string, string | number | boolean | null>>(f.features_json, {}),
    registerCode: f.register_code,
    regionCode: f.region_code,
  }));

  const senseRows = db
    .prepare(
      `SELECT id, public_id, sense_key, label, display_order, part_of_speech, status
       FROM sense WHERE entry_id = ? ORDER BY display_order ASC`
    )
    .all(row.id) as Array<{
    id: string;
    public_id: string;
    sense_key: string | null;
    label: string | null;
    display_order: number;
    part_of_speech: string | null;
    status: SenseStatus;
  }>;

  const senses = senseRows.map((s) => {
    const definitions = (
      db
        .prepare(
          `SELECT id, language_code, audience, definition_text, usage_note, is_preferred, reviewed
           FROM definition WHERE sense_id = ?`
        )
        .all(s.id) as Array<{
        id: string;
        language_code: string;
        audience: DefinitionAudience;
        definition_text: string;
        usage_note: string | null;
        is_preferred: number;
        reviewed: number;
      }>
    ).map((d) => ({
      id: d.id,
      languageCode: d.language_code,
      audience: d.audience,
      definitionText: d.definition_text,
      usageNote: d.usage_note,
      isPreferred: d.is_preferred === 1,
      reviewed: d.reviewed === 1,
    }));

    const examples = (
      db
        .prepare(
          `SELECT id, text, translation, example_type, attestation_id, note
           FROM sense_example WHERE sense_id = ?`
        )
        .all(s.id) as Array<{
        id: string;
        text: string;
        translation: string | null;
        example_type: 'editorial' | 'attested';
        attestation_id: string | null;
        note: string | null;
      }>
    ).map((ex) => ({
      id: ex.id,
      text: ex.text,
      translation: ex.translation,
      exampleType: ex.example_type,
      attestationId: ex.attestation_id,
      note: ex.note,
    }));

    const attestations = (
      db
        .prepare(
          `SELECT a.id, a.public_id, a.source_id, src.public_id as source_public_id,
                  src.title as source_title, src.creator as source_creator,
                  a.original_text, a.locator, a.quotation_context, a.attestation_type,
                  a.date_from, a.date_to, a.date_note, a.rights_note
           FROM attestation a
           JOIN attestation_sense asx ON asx.attestation_id = a.id
           JOIN source src ON src.id = a.source_id
           WHERE asx.sense_id = ?`
        )
        .all(s.id) as Array<{
        id: string;
        public_id: string;
        source_id: string;
        source_public_id: string;
        source_title: string;
        source_creator: string | null;
        original_text: string;
        locator: string | null;
        quotation_context: string | null;
        attestation_type: AttestationDTO['attestationType'];
        date_from: number | null;
        date_to: number | null;
        date_note: string | null;
        rights_note: string | null;
      }>
    ).map((a) => ({
      id: a.id,
      publicId: a.public_id,
      sourceId: a.source_id,
      sourcePublicId: a.source_public_id,
      sourceTitle: a.source_title,
      sourceCreator: a.source_creator,
      originalText: a.original_text,
      locator: a.locator,
      quotationContext: a.quotation_context,
      attestationType: a.attestation_type,
      dateFrom: a.date_from,
      dateTo: a.date_to,
      dateNote: a.date_note,
      rightsNote: a.rights_note,
    }));

    const tags = (
      db
        .prepare(
          `SELECT t.id, t.vocabulary, t.code, t.label_ar, t.label_en
           FROM tag t JOIN sense_tag st ON st.tag_id = t.id WHERE st.sense_id = ?`
        )
        .all(s.id) as Array<{
        id: string;
        vocabulary: TagVocabulary;
        code: string;
        label_ar: string;
        label_en: string | null;
      }>
    ).map((t) => ({
      id: t.id,
      vocabulary: t.vocabulary,
      code: t.code,
      labelAr: t.label_ar,
      labelEn: t.label_en,
    }));

    return {
      id: s.id,
      publicId: s.public_id,
      senseKey: s.sense_key,
      label: s.label,
      displayOrder: s.display_order,
      partOfSpeech: s.part_of_speech,
      status: s.status,
      definitions,
      examples,
      attestations,
      tags,
    };
  });

  const morphology = (
    db
      .prepare(
        `SELECT id, analysis_type, root_id, root_text, pattern_text, features_json,
                clitics_json, confidence, source_note
         FROM morphology_analysis WHERE entry_id = ?`
      )
      .all(row.id) as Array<{
      id: string;
      analysis_type: MorphologyType;
      root_id: string | null;
      root_text: string | null;
      pattern_text: string | null;
      features_json: string;
      clitics_json: string;
      confidence: number | null;
      source_note: string | null;
    }>
  ).map((m) => ({
    id: m.id,
    analysisType: m.analysis_type,
    rootId: m.root_id,
    rootText: m.root_text,
    patternText: m.pattern_text,
    features: safeJsonParse<Record<string, string | number | boolean | null>>(m.features_json, {}),
    clitics: safeJsonParse<string[]>(m.clitics_json, []),
    confidence: m.confidence,
    sourceNote: m.source_note,
  }));

  const pronunciations = (
    db
      .prepare(
        `SELECT id, form_id, system, value, variety_code, region_code, confidence
         FROM pronunciation WHERE entry_id = ?`
      )
      .all(row.id) as Array<{
      id: string;
      form_id: string | null;
      system: PronunciationSystem;
      value: string;
      variety_code: string | null;
      region_code: string | null;
      confidence: number | null;
    }>
  ).map((p) => ({
    id: p.id,
    formId: p.form_id,
    system: p.system,
    value: p.value,
    varietyCode: p.variety_code,
    regionCode: p.region_code,
    confidence: p.confidence,
  }));

  const etymologies = (
    db
      .prepare(
        `SELECT id, classification, explanation, source_language, source_form,
                certainty_code, competing_hypotheses_json, is_preferred
         FROM etymology_hypothesis WHERE entry_id = ? ORDER BY is_preferred DESC`
      )
      .all(row.id) as Array<{
      id: string;
      classification: EtymologyClassification;
      explanation: string | null;
      source_language: string | null;
      source_form: string | null;
      certainty_code: CertaintyCode;
      competing_hypotheses_json: string;
      is_preferred: number;
    }>
  ).map((et) => {
    const sIds = (
      db
        .prepare(
          `SELECT s.public_id FROM etymology_source es JOIN source s ON s.id = es.source_id WHERE es.hypothesis_id = ?`
        )
        .all(et.id) as Array<{ public_id: string }>
    ).map((x) => x.public_id);
    return {
      id: et.id,
      classification: et.classification,
      explanation: et.explanation,
      sourceLanguage: et.source_language,
      sourceForm: et.source_form,
      certaintyCode: et.certainty_code,
      competingHypotheses: safeJsonParse<string[]>(et.competing_hypotheses_json, []),
      isPreferred: et.is_preferred === 1,
      sourceIds: sIds,
    };
  });

  const relations = (
    db
      .prepare(
        `SELECT r.id, r.relation_type, r.direction,
                r.source_entry_id, se.public_id as source_public_id, sl.text_original as source_lemma,
                r.target_entry_id, te.public_id as target_public_id, tl.text_original as target_lemma,
                r.confidence, r.note
         FROM lexical_relation r
         LEFT JOIN lexical_entry se ON se.id = r.source_entry_id
         LEFT JOIN lemma sl ON sl.entry_id = r.source_entry_id
         LEFT JOIN lexical_entry te ON te.id = r.target_entry_id
         LEFT JOIN lemma tl ON tl.entry_id = r.target_entry_id
         WHERE r.source_entry_id = ? OR r.target_entry_id = ?`
      )
      .all(row.id, row.id) as Array<{
      id: string;
      relation_type: RelationType;
      direction: RelationDirection;
      source_entry_id: string | null;
      source_public_id: string | null;
      source_lemma: string | null;
      target_entry_id: string | null;
      target_public_id: string | null;
      target_lemma: string | null;
      confidence: number | null;
      note: string | null;
    }>
  ).map((r) => ({
    id: r.id,
    relationType: r.relation_type,
    direction: r.direction,
    sourceEntryId: r.source_entry_id,
    sourceEntryPublicId: r.source_public_id,
    sourceLemma: r.source_lemma,
    targetEntryId: r.target_entry_id,
    targetEntryPublicId: r.target_public_id,
    targetLemma: r.target_lemma,
    confidence: r.confidence,
    note: r.note,
  }));

  const sources = (
    db
      .prepare(
        `SELECT s.id, s.public_id, s.source_type, s.title, s.creator, s.publisher,
                s.publication_year, s.edition, s.identifier_type, s.identifier_value,
                s.url, s.rights_status, s.license_name, s.rights_note, s.citation,
                s.reliability_note, es.contribution_type, es.note
         FROM entry_source es
         JOIN source s ON s.id = es.source_id
         WHERE es.entry_id = ?`
      )
      .all(row.id) as Array<{
      id: string;
      public_id: string;
      source_type: SourceType;
      title: string;
      creator: string | null;
      publisher: string | null;
      publication_year: number | null;
      edition: string | null;
      identifier_type: string | null;
      identifier_value: string | null;
      url: string | null;
      rights_status: RightsStatus;
      license_name: string | null;
      rights_note: string | null;
      citation: string | null;
      reliability_note: string | null;
      contribution_type: string;
      note: string | null;
    }>
  ).map((s) => ({
    id: s.id,
    publicId: s.public_id,
    sourceType: s.source_type,
    title: s.title,
    creator: s.creator,
    publisher: s.publisher,
    publicationYear: s.publication_year,
    edition: s.edition,
    identifierType: s.identifier_type,
    identifierValue: s.identifier_value,
    url: s.url,
    rightsStatus: s.rights_status,
    licenseName: s.license_name,
    rightsNote: s.rights_note,
    citation: s.citation,
    reliabilityNote: s.reliability_note,
    contributionType: s.contribution_type,
    note: s.note,
  }));

  const tags = (
    db
      .prepare(
        `SELECT t.id, t.vocabulary, t.code, t.label_ar, t.label_en
         FROM tag t JOIN entry_tag et ON et.tag_id = t.id WHERE et.entry_id = ?`
      )
      .all(row.id) as Array<{
      id: string;
      vocabulary: TagVocabulary;
      code: string;
      label_ar: string;
      label_en: string | null;
    }>
  ).map((t) => ({
    id: t.id,
    vocabulary: t.vocabulary,
    code: t.code,
    labelAr: t.label_ar,
    labelEn: t.label_en,
  }));

  const events = (
    db
      .prepare(
        `SELECT id, entry_id, event_type, from_status, to_status, actor_id, actor_name, event_at, note
         FROM editorial_event WHERE entry_id = ? ORDER BY event_at DESC`
      )
      .all(row.id) as Array<{
      id: string;
      entry_id: string;
      event_type: string;
      from_status: string | null;
      to_status: string | null;
      actor_id: string | null;
      actor_name: string | null;
      event_at: string;
      note: string | null;
    }>
  ).map((ev) => ({
    id: ev.id,
    entryId: ev.entry_id,
    eventType: ev.event_type,
    fromStatus: ev.from_status,
    toStatus: ev.to_status,
    actorId: ev.actor_id,
    actorName: ev.actor_name,
    eventAt: ev.event_at,
    note: ev.note,
  }));

  const revisions = (
    db
      .prepare(
        `SELECT id, version_no, editorial_status, actor_name, reason, created_at, snapshot_json
         FROM revision_snapshot WHERE entry_id = ? ORDER BY version_no DESC`
      )
      .all(row.id) as Array<{
      id: string;
      version_no: number;
      editorial_status: string;
      actor_name: string | null;
      reason: string | null;
      created_at: string;
      snapshot_json: string;
    }>
  ).map((rv) => ({
    id: rv.id,
    versionNo: rv.version_no,
    editorialStatus: rv.editorial_status,
    actorName: rv.actor_name,
    reason: rv.reason,
    createdAt: rv.created_at,
    snapshot: safeJsonParse<Record<string, unknown>>(rv.snapshot_json, {}),
  }));

  return {
    id: row.id,
    publicId: row.public_id,
    entryType: row.entry_type,
    languageCode: row.language_code,
    scriptCode: row.script_code,
    editorialStatus: row.editorial_status,
    partOfSpeech: safeJsonParse<string[]>(row.part_of_speech_json, []),
    isDemo: row.is_demo === 1,
    versionNo: row.version_no,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    createdBy: row.created_by,
    updatedBy: row.updated_by,
    approvedBy: row.approved_by,
    extensions: safeJsonParse<Record<string, unknown>>(row.extensions_json, {}),
    lemma: {
      textOriginal: row.text_original,
      searchKey: row.search_key,
      searchKeyExtended: row.search_key_extended,
      displayDiacritics: row.display_diacritics === 1,
      transliteration: row.transliteration,
    },
    roots,
    forms,
    senses,
    morphology,
    pronunciations,
    etymologies,
    relations,
    sources,
    tags,
    events,
    revisions,
  };
}

export interface UpsertEntryInput {
  publicId?: string;
  entryType?: EntryType;
  lemmaText: string;
  displayDiacritics?: boolean;
  transliteration?: string | null;
  partOfSpeech?: string[];
  rootText?: string | null;
  rootCertainty?: CertaintyCode | null;
  patternText?: string | null;
  pronunciations?: Array<{
    system: PronunciationSystem;
    value: string;
    varietyCode?: string | null;
    regionCode?: string | null;
    confidence?: number | null;
  }>;
  forms?: Array<{
    formText: string;
    formType: FormType;
    registerCode?: string | null;
    regionCode?: string | null;
    features?: Record<string, string | number | boolean | null>;
  }>;
  senses: Array<{
    label?: string | null;
    partOfSpeech?: string | null;
    status?: SenseStatus;
    definitionAr: string;
    definitionEn?: string | null;
    usageNote?: string | null;
    domains?: string[];
    registers?: string[];
    periods?: string[];
    regions?: string[];
    examples?: Array<{
      text: string;
      translation?: string | null;
      exampleType?: 'editorial' | 'attested';
      note?: string | null;
    }>;
    attestations?: Array<{
      sourceId: string;
      originalText: string;
      locator?: string | null;
      quotationContext?: string | null;
      attestationType?: 'textual' | 'spoken' | 'lexicographic' | 'corpus' | 'editorial_example';
      dateFrom?: number | null;
      dateTo?: number | null;
      dateNote?: string | null;
    }>;
  }>;
  etymology?: {
    classification: EtymologyClassification;
    certaintyCode: CertaintyCode;
    explanation?: string | null;
    sourceLanguage?: string | null;
    sourceForm?: string | null;
    competingHypotheses?: string[];
  } | null;
  relations?: Array<{
    targetEntryId: string;
    relationType: RelationType;
    direction?: RelationDirection;
    confidence?: number | null;
    note?: string | null;
  }>;
  sourceIds?: string[];
  note?: string;
  isDemo?: boolean;
}

export function createEntry(input: UpsertEntryInput, actor: SessionUser): EntryDetailDTO {
  const db = getDb();
  const id = crypto.randomUUID();
  const publicId = input.publicId?.trim() || allocatePublicId(db, 'ACL-LEX');
  const now = new Date().toISOString();
  const keys = buildArabicSearchKeys(input.lemmaText);

  db.exec('BEGIN');
  try {
    syncSequenceAtLeast(db, 'ACL-LEX', publicId);

    db.prepare(
      `INSERT INTO lexical_entry(
        id, public_id, entry_type, language_code, script_code, editorial_status,
        part_of_speech_json, is_demo, created_at, updated_at, created_by, updated_by, version_no
      ) VALUES (?, ?, ?, 'ar', 'Arab', 'draft', ?, ?, ?, ?, ?, ?, 1)`
    ).run(
      id,
      publicId,
      input.entryType ?? 'word',
      JSON.stringify(input.partOfSpeech ?? ['noun']),
      input.isDemo ? 1 : 0,
      now,
      now,
      actor.id,
      actor.id
    );

    db.prepare(
      `INSERT INTO lemma(
        entry_id, text_original, search_key, search_key_extended, display_diacritics, transliteration
      ) VALUES (?, ?, ?, ?, ?, ?)`
    ).run(
      id,
      keys.original,
      keys.conservative,
      keys.extended,
      input.displayDiacritics === false ? 0 : 1,
      input.transliteration ?? null
    );

    writeEntryChildren(db, id, input);

    db.prepare(
      `INSERT INTO editorial_event(id, entry_id, event_type, from_status, to_status, actor_id, actor_name, note)
       VALUES (?, ?, 'created', NULL, 'draft', ?, ?, ?)`
    ).run(crypto.randomUUID(), id, actor.id, actor.displayName, input.note ?? 'إنشاء مسودة مدخل جديد');

    db.prepare(
      `INSERT INTO revision_snapshot(id, entry_id, version_no, editorial_status, snapshot_json, actor_id, actor_name, reason)
       VALUES (?, ?, 1, 'draft', ?, ?, ?, ?)`
    ).run(
      crypto.randomUUID(),
      id,
      JSON.stringify({ publicId, lemma: keys.original, sensesCount: input.senses.length }),
      actor.id,
      actor.displayName,
      input.note ?? 'النسخة الأولى'
    );

    rebuildFtsForEntry(db, id);
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  return getEntryDetail(id)!;
}

export function updateEntry(
  idOrPublicId: string,
  input: UpsertEntryInput,
  actor: SessionUser
): EntryDetailDTO {
  const db = getDb();
  const existing = getEntryDetail(idOrPublicId);
  if (!existing) {
    throw new Error('ENTRY_NOT_FOUND');
  }

  const nextVersion = existing.versionNo + 1;
  const now = new Date().toISOString();
  const keys = buildArabicSearchKeys(input.lemmaText);

  db.exec('BEGIN');
  try {
    db.prepare(
      `UPDATE lexical_entry
       SET entry_type = ?, part_of_speech_json = ?, updated_at = ?, updated_by = ?, version_no = ?
       WHERE id = ?`
    ).run(
      input.entryType ?? existing.entryType,
      JSON.stringify(input.partOfSpeech ?? existing.partOfSpeech),
      now,
      actor.id,
      nextVersion,
      existing.id
    );

    db.prepare(
      `UPDATE lemma
       SET text_original = ?, search_key = ?, search_key_extended = ?,
           display_diacritics = ?, transliteration = ?
       WHERE entry_id = ?`
    ).run(
      keys.original,
      keys.conservative,
      keys.extended,
      input.displayDiacritics === false ? 0 : 1,
      input.transliteration ?? null,
      existing.id
    );

    // Replace editable child tables cleanly inside transaction
    db.prepare('DELETE FROM entry_root WHERE entry_id = ?').run(existing.id);
    db.prepare('DELETE FROM morphology_analysis WHERE entry_id = ?').run(existing.id);
    db.prepare('DELETE FROM pronunciation WHERE entry_id = ?').run(existing.id);
    db.prepare('DELETE FROM lexical_form WHERE entry_id = ?').run(existing.id);
    db.prepare('DELETE FROM etymology_source WHERE hypothesis_id IN (SELECT id FROM etymology_hypothesis WHERE entry_id = ?)').run(existing.id);
    db.prepare('DELETE FROM etymology_hypothesis WHERE entry_id = ?').run(existing.id);
    db.prepare('DELETE FROM entry_source WHERE entry_id = ?').run(existing.id);
    db.prepare('DELETE FROM entry_tag WHERE entry_id = ?').run(existing.id);

    const oldSenses = db
      .prepare('SELECT id FROM sense WHERE entry_id = ?')
      .all(existing.id) as Array<{ id: string }>;
    const candidateOrphanAttestationIds = new Set<string>();
    for (const os of oldSenses) {
      const linkedAtts = db
        .prepare('SELECT attestation_id FROM attestation_sense WHERE sense_id = ?')
        .all(os.id) as Array<{ attestation_id: string }>;
      for (const la of linkedAtts) {
        candidateOrphanAttestationIds.add(la.attestation_id);
      }
      db.prepare('DELETE FROM sense_tag WHERE sense_id = ?').run(os.id);
      db.prepare('DELETE FROM sense_example WHERE sense_id = ?').run(os.id);
      db.prepare('DELETE FROM definition WHERE sense_id = ?').run(os.id);
      db.prepare('DELETE FROM attestation_sense WHERE sense_id = ?').run(os.id);
    }
    for (const attId of candidateOrphanAttestationIds) {
      const stillReferenced = db
        .prepare(
          `SELECT 1 FROM attestation_sense WHERE attestation_id = ?
           UNION
           SELECT 1 FROM sense_example WHERE attestation_id = ?
           LIMIT 1`
        )
        .get(attId, attId);
      if (!stillReferenced) {
        db.prepare('DELETE FROM attestation WHERE id = ?').run(attId);
      }
    }
    db.prepare('DELETE FROM sense WHERE entry_id = ?').run(existing.id);
    if (input.relations !== undefined) {
      db.prepare('DELETE FROM lexical_relation WHERE source_entry_id = ?').run(existing.id);
    }

    writeEntryChildren(db, existing.id, input);

    db.prepare(
      `INSERT INTO editorial_event(id, entry_id, event_type, from_status, to_status, actor_id, actor_name, note)
       VALUES (?, ?, 'updated', ?, ?, ?, ?, ?)`
    ).run(
      crypto.randomUUID(),
      existing.id,
      existing.editorialStatus,
      existing.editorialStatus,
      actor.id,
      actor.displayName,
      input.note ?? `تحديث المدخل (إصدار ${nextVersion})`
    );

    db.prepare(
      `INSERT INTO revision_snapshot(id, entry_id, version_no, editorial_status, snapshot_json, actor_id, actor_name, reason)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      crypto.randomUUID(),
      existing.id,
      nextVersion,
      existing.editorialStatus,
      JSON.stringify({
        publicId: existing.publicId,
        lemma: keys.original,
        sensesCount: input.senses.length,
        formsCount: (input.forms ?? []).length,
        root: input.rootText ?? null,
      }),
      actor.id,
      actor.displayName,
      input.note ?? `تعديل البيانات المعجمية`
    );

    rebuildFtsForEntry(db, existing.id);
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  return getEntryDetail(existing.id)!;
}

function writeEntryChildren(
  db: ReturnType<typeof getDb>,
  entryId: string,
  input: UpsertEntryInput
): void {
  let rootId: string | null = null;
  if (input.rootText && input.rootText.trim()) {
    const normRoot = normalizeArabicRoot(input.rootText);
    const existingRoot = db
      .prepare('SELECT id FROM root WHERE language_code = ? AND search_key = ?')
      .get('ar', normRoot.compact) as { id: string } | undefined;
    if (existingRoot) {
      rootId = existingRoot.id;
    } else {
      rootId = crypto.randomUUID();
      db.prepare(
        `INSERT INTO root(id, public_id, root_text, search_key, language_code, root_type)
         VALUES (?, ?, ?, ?, 'ar', ?)`
      ).run(rootId, allocatePublicId(db, 'ACL-RT'), normRoot.display, normRoot.compact, normRoot.rootType);
    }

    db.prepare(
      `INSERT OR REPLACE INTO entry_root(entry_id, root_id, relation_type, confidence, certainty_code)
       VALUES (?, ?, 'root_of', ?, ?)`
    ).run(entryId, rootId, 0.9, input.rootCertainty ?? 'E2');
  }

  if (rootId || input.patternText) {
    db.prepare(
      `INSERT INTO morphology_analysis(
        id, entry_id, analysis_type, root_id, root_text, pattern_text, features_json, clitics_json, confidence
      ) VALUES (?, ?, 'root_pattern', ?, ?, ?, '{}', '[]', 0.9)`
    ).run(
      crypto.randomUUID(),
      entryId,
      rootId,
      input.rootText ? normalizeArabicRoot(input.rootText).display : null,
      input.patternText ?? null
    );
  }

  for (const p of input.pronunciations ?? []) {
    if (!p.value.trim()) continue;
    db.prepare(
      `INSERT INTO pronunciation(id, entry_id, form_id, system, value, variety_code, region_code, confidence)
       VALUES (?, ?, NULL, ?, ?, ?, ?, ?)`
    ).run(
      crypto.randomUUID(),
      entryId,
      p.system,
      p.value.trim(),
      p.varietyCode ?? null,
      p.regionCode ?? null,
      p.confidence ?? 0.9
    );
  }

  for (const f of input.forms ?? []) {
    if (!f.formText.trim()) continue;
    const fKeys = buildArabicSearchKeys(f.formText);
    db.prepare(
      `INSERT INTO lexical_form(
        id, public_id, entry_id, form_text, search_key, search_key_extended,
        form_type, features_json, register_code, region_code
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      crypto.randomUUID(),
      allocatePublicId(db, 'ACL-FRM'),
      entryId,
      fKeys.original,
      fKeys.conservative,
      fKeys.extended,
      f.formType,
      JSON.stringify(f.features ?? {}),
      f.registerCode ?? null,
      f.regionCode ?? null
    );
  }

  const tagByCode = (vocab: string, code: string): string | null => {
    const row = db
      .prepare('SELECT id FROM tag WHERE vocabulary = ? AND code = ?')
      .get(vocab, code) as { id: string } | undefined;
    return row?.id ?? null;
  };

  for (let i = 0; i < input.senses.length; i++) {
    const s = input.senses[i];
    if (!s.definitionAr.trim()) continue;
    const sId = crypto.randomUUID();
    db.prepare(
      `INSERT INTO sense(id, public_id, entry_id, sense_key, label, display_order, part_of_speech, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      sId,
      allocatePublicId(db, 'ACL-SNS'),
      entryId,
      `sense_${i + 1}`,
      s.label ?? null,
      i + 1,
      s.partOfSpeech ?? input.partOfSpeech?.[0] ?? null,
      s.status ?? 'draft'
    );

    db.prepare(
      `INSERT INTO definition(id, sense_id, language_code, audience, definition_text, usage_note, is_preferred, reviewed)
       VALUES (?, ?, 'ar', 'general', ?, ?, 1, 0)`
    ).run(crypto.randomUUID(), sId, s.definitionAr.trim(), s.usageNote ?? null);

    if (s.definitionEn && s.definitionEn.trim()) {
      db.prepare(
        `INSERT INTO definition(id, sense_id, language_code, audience, definition_text, usage_note, is_preferred, reviewed)
         VALUES (?, ?, 'en', 'general', ?, NULL, 1, 0)`
      ).run(crypto.randomUUID(), sId, s.definitionEn.trim());
    }

    const linkTags = (vocab: string, codes?: string[]) => {
      for (const code of codes ?? []) {
        const tid = tagByCode(vocab, code);
        if (!tid) continue;
        db.prepare('INSERT OR IGNORE INTO sense_tag(sense_id, tag_id) VALUES (?, ?)').run(sId, tid);
        db.prepare('INSERT OR IGNORE INTO entry_tag(entry_id, tag_id) VALUES (?, ?)').run(entryId, tid);
      }
    };
    linkTags('domain', s.domains);
    linkTags('register', s.registers);
    linkTags('period', s.periods);
    linkTags('region', s.regions);

    for (const ex of s.examples ?? []) {
      if (!ex.text.trim()) continue;
      db.prepare(
        `INSERT INTO sense_example(id, sense_id, text, translation, example_type, note)
         VALUES (?, ?, ?, ?, ?, ?)`
      ).run(
        crypto.randomUUID(),
        sId,
        ex.text.trim(),
        ex.translation ?? null,
        ex.exampleType ?? 'editorial',
        ex.note ?? null
      );
    }

    for (const att of s.attestations ?? []) {
      if (!att.originalText?.trim() || !att.sourceId?.trim()) continue;
      const src = db
        .prepare('SELECT id FROM source WHERE id = ? OR public_id = ?')
        .get(att.sourceId.trim(), att.sourceId.trim()) as { id: string } | undefined;
      if (!src) continue;
      const attId = crypto.randomUUID();
      const attPublicId = allocatePublicId(db, 'ACL-ATT');
      const attKeys = buildArabicSearchKeys(att.originalText.trim());
      db.prepare(
        `INSERT INTO attestation(
          id, public_id, source_id, original_text, normalized_search_text,
          locator, quotation_context, attestation_type, date_from, date_to, date_note
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(
        attId,
        attPublicId,
        src.id,
        att.originalText.trim(),
        attKeys.extended,
        att.locator?.trim() || null,
        att.quotationContext?.trim() || null,
        att.attestationType ?? 'textual',
        att.dateFrom ?? null,
        att.dateTo ?? null,
        att.dateNote?.trim() || null
      );
      db.prepare(
        `INSERT OR IGNORE INTO attestation_sense(attestation_id, sense_id, relevance_note)
         VALUES (?, ?, NULL)`
      ).run(attId, sId);
    }
  }

  if (input.etymology) {
    db.prepare(
      `INSERT INTO etymology_hypothesis(
        id, entry_id, classification, explanation, source_language, source_form,
        certainty_code, competing_hypotheses_json, is_preferred
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)`
    ).run(
      crypto.randomUUID(),
      entryId,
      input.etymology.classification,
      input.etymology.explanation ?? null,
      input.etymology.sourceLanguage ?? null,
      input.etymology.sourceForm ?? null,
      input.etymology.certaintyCode,
      JSON.stringify(input.etymology.competingHypotheses ?? [])
    );
  }

  for (const sRef of input.sourceIds ?? []) {
    const src = db
      .prepare('SELECT id FROM source WHERE id = ? OR public_id = ?')
      .get(sRef, sRef) as { id: string } | undefined;
    if (!src) continue;
    db.prepare(
      `INSERT OR IGNORE INTO entry_source(entry_id, source_id, contribution_type)
       VALUES (?, ?, 'general_reference')`
    ).run(entryId, src.id);
  }

  if (input.relations !== undefined) {
    for (const rel of input.relations) {
      if (!rel.targetEntryId?.trim()) continue;
      const tgt = db
        .prepare('SELECT id FROM lexical_entry WHERE id = ? OR public_id = ?')
        .get(rel.targetEntryId.trim(), rel.targetEntryId.trim()) as { id: string } | undefined;
      if (!tgt || tgt.id === entryId) continue;
      db.prepare(
        `INSERT INTO lexical_relation(id, relation_type, source_entry_id, target_entry_id, direction, confidence, note)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      ).run(
        crypto.randomUUID(),
        rel.relationType,
        entryId,
        tgt.id,
        rel.direction ?? 'outgoing',
        rel.confidence ?? 0.9,
        rel.note?.trim() || null
      );
    }
  }
}

export function transitionEntryWorkflow(
  idOrPublicId: string,
  toStatus: EditorialStatus,
  actor: SessionUser,
  reason?: string
): { ok: true; entry: EntryDetailDTO } | { ok: false; code: string; message: string } {
  const db = getDb();
  const entry = getEntryDetail(idOrPublicId);
  if (!entry) {
    return { ok: false, code: 'NOT_FOUND', message: 'المدخل غير موجود.' };
  }

  const check = evaluateWorkflowTransition({
    fromStatus: entry.editorialStatus,
    toStatus,
    senseCount: entry.senses.length,
    actorId: actor.id,
    actorRole: actor.role,
    createdBy: entry.createdBy,
    reason,
  });

  if (!check.allowed) {
    return {
      ok: false,
      code: check.code ?? 'FORBIDDEN',
      message: check.messageAr ?? 'الإجراء غير مسموح به.',
    };
  }

  const nextVersion = entry.versionNo + 1;
  const now = new Date().toISOString();
  const approvedBy = toStatus === 'approved' || toStatus === 'published' ? actor.id : entry.approvedBy;

  db.exec('BEGIN');
  try {
    db.prepare(
      `UPDATE lexical_entry
       SET editorial_status = ?, updated_at = ?, updated_by = ?, approved_by = ?, version_no = ?
       WHERE id = ?`
    ).run(toStatus, now, actor.id, approvedBy, nextVersion, entry.id);

    if (toStatus === 'published') {
      db.prepare("UPDATE sense SET status = 'published' WHERE entry_id = ? AND status != 'deprecated'").run(
        entry.id
      );
    }

    const eventType =
      toStatus === 'approved'
        ? 'approved'
        : toStatus === 'published'
        ? 'published'
        : toStatus === 'rejected'
        ? 'rejected'
        : toStatus === 'deprecated'
        ? 'deprecated'
        : toStatus === 'under_arbitration'
        ? 'arbitrated'
        : toStatus === 'under_review'
        ? 'reviewed'
        : 'status_changed';

    db.prepare(
      `INSERT INTO editorial_event(id, entry_id, event_type, from_status, to_status, actor_id, actor_name, note)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      crypto.randomUUID(),
      entry.id,
      eventType,
      entry.editorialStatus,
      toStatus,
      actor.id,
      actor.displayName,
      reason ?? `انتقال الحالة من ${entry.editorialStatus} إلى ${toStatus}`
    );

    db.prepare(
      `INSERT INTO revision_snapshot(id, entry_id, version_no, editorial_status, snapshot_json, actor_id, actor_name, reason)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      crypto.randomUUID(),
      entry.id,
      nextVersion,
      toStatus,
      JSON.stringify({
        publicId: entry.publicId,
        lemma: entry.lemma.textOriginal,
        fromStatus: entry.editorialStatus,
        toStatus,
        sensesCount: entry.senses.length,
      }),
      actor.id,
      actor.displayName,
      reason ?? `انتقال حالة إلى ${toStatus}`
    );

    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  return { ok: true, entry: getEntryDetail(entry.id)! };
}

export interface RootCatalogRow {
  id: string;
  publicId: string;
  rootText: string;
  searchKey: string;
  rootType: string;
  entryCount: number;
  morphClass: string | null;
  firstLetter: string | null;
  glossAr: string | null;
  glossEn: string | null;
  sampleLemmas: string[];
}

export function listRoots(): RootCatalogRow[] {
  const db = getDb();
  const rows = toPlainRows<{
    id: string;
    publicId: string;
    rootText: string;
    searchKey: string;
    rootType: string;
    entryCount: number;
    morphClass: string | null;
    firstLetter: string | null;
    glossAr: string | null;
    glossEn: string | null;
    sampleLemmasJson: string | null;
  }>(
    db
      .prepare(
        `SELECT r.id, r.public_id as publicId, r.root_text as rootText, r.search_key as searchKey,
                r.root_type as rootType, COUNT(er.entry_id) as entryCount,
                m.morph_class as morphClass, m.first_letter as firstLetter,
                m.gloss_ar as glossAr, m.gloss_en as glossEn,
                m.sample_lemmas_json as sampleLemmasJson
         FROM root r
         LEFT JOIN entry_root er ON er.root_id = r.id
         LEFT JOIN root_catalog_meta m ON m.root_id = r.id
         GROUP BY r.id
         ORDER BY entryCount DESC, r.search_key ASC`
      )
      .all()
  );

  return rows.map((row) => {
    let sampleLemmas: string[] = [];
    if (row.sampleLemmasJson) {
      try {
        const parsed = JSON.parse(row.sampleLemmasJson);
        if (Array.isArray(parsed)) {
          sampleLemmas = parsed.filter((s): s is string => typeof s === 'string');
        }
      } catch {
        sampleLemmas = [];
      }
    }
    return {
      id: row.id,
      publicId: row.publicId,
      rootText: row.rootText,
      searchKey: row.searchKey,
      rootType: row.rootType,
      entryCount: row.entryCount,
      morphClass: row.morphClass,
      firstLetter: row.firstLetter,
      glossAr: row.glossAr,
      glossEn: row.glossEn,
      sampleLemmas,
    };
  });
}

export function getRootMeta(searchKey: string): RootCatalogRow | null {
  const db = getDb();
  const row = db
    .prepare(
      `SELECT r.id, r.public_id as publicId, r.root_text as rootText, r.search_key as searchKey,
              r.root_type as rootType, COUNT(er.entry_id) as entryCount,
              m.morph_class as morphClass, m.first_letter as firstLetter,
              m.gloss_ar as glossAr, m.gloss_en as glossEn,
              m.sample_lemmas_json as sampleLemmasJson
       FROM root r
       LEFT JOIN entry_root er ON er.root_id = r.id
       LEFT JOIN root_catalog_meta m ON m.root_id = r.id
       WHERE r.search_key = ?
       GROUP BY r.id`
    )
    .get(searchKey) as
    | {
        id: string;
        publicId: string;
        rootText: string;
        searchKey: string;
        rootType: string;
        entryCount: number;
        morphClass: string | null;
        firstLetter: string | null;
        glossAr: string | null;
        glossEn: string | null;
        sampleLemmasJson: string | null;
      }
    | undefined;

  if (!row) return null;

  let sampleLemmas: string[] = [];
  if (row.sampleLemmasJson) {
    try {
      const parsed = JSON.parse(row.sampleLemmasJson);
      if (Array.isArray(parsed)) {
        sampleLemmas = parsed.filter((s): s is string => typeof s === 'string');
      }
    } catch {
      sampleLemmas = [];
    }
  }

  return {
    id: row.id,
    publicId: row.publicId,
    rootText: row.rootText,
    searchKey: row.searchKey,
    rootType: row.rootType,
    entryCount: Number(row.entryCount ?? 0),
    morphClass: row.morphClass,
    firstLetter: row.firstLetter,
    glossAr: row.glossAr,
    glossEn: row.glossEn,
    sampleLemmas,
  };
}

export type RootSemanticRelationRow = {
  id: string;
  relationType: RelationType;
  sourceEntryId: string | null;
  sourcePublicId: string | null;
  sourceLemma: string | null;
  targetEntryId: string | null;
  targetPublicId: string | null;
  targetLemma: string | null;
  note: string | null;
};

export function getRootSemanticRelations(entryIds: string[]): RootSemanticRelationRow[] {
  if (entryIds.length === 0) return [];
  const db = getDb();
  const placeholders = entryIds.map(() => '?').join(', ');
  const sql = `
    SELECT r.id, r.relation_type as relationType,
           r.source_entry_id as sourceEntryId, se.public_id as sourcePublicId, sl.text_original as sourceLemma,
           r.target_entry_id as targetEntryId, te.public_id as targetPublicId, tl.text_original as targetLemma,
           r.note
    FROM lexical_relation r
    LEFT JOIN lexical_entry se ON se.id = r.source_entry_id
    LEFT JOIN lemma sl ON sl.entry_id = r.source_entry_id
    LEFT JOIN lexical_entry te ON te.id = r.target_entry_id
    LEFT JOIN lemma tl ON tl.entry_id = r.target_entry_id
    WHERE r.source_entry_id IN (${placeholders})
       OR r.target_entry_id IN (${placeholders})
  `;
  return toPlainRows<RootSemanticRelationRow>(
    db.prepare(sql).all(...entryIds, ...entryIds)
  );
}

export function listTags(vocabulary?: TagVocabulary): Array<TagDTO & { entryCount: number }> {
  const db = getDb();
  const rows = vocabulary
    ? db
        .prepare(
          `SELECT t.id, t.vocabulary, t.code, t.label_ar, t.label_en, t.description_ar,
                  COUNT(et.entry_id) as entry_count
           FROM tag t LEFT JOIN entry_tag et ON et.tag_id = t.id
           WHERE t.vocabulary = ?
           GROUP BY t.id ORDER BY entry_count DESC, t.label_ar ASC`
        )
        .all(vocabulary)
    : db
        .prepare(
          `SELECT t.id, t.vocabulary, t.code, t.label_ar, t.label_en, t.description_ar,
                  COUNT(et.entry_id) as entry_count
           FROM tag t LEFT JOIN entry_tag et ON et.tag_id = t.id
           GROUP BY t.id ORDER BY t.vocabulary ASC, entry_count DESC`
        )
        .all();

  return (
    rows as Array<{
      id: string;
      vocabulary: TagVocabulary;
      code: string;
      label_ar: string;
      label_en: string | null;
      description_ar: string | null;
      entry_count: number;
    }>
  ).map((r) => ({
    id: r.id,
    vocabulary: r.vocabulary,
    code: r.code,
    labelAr: r.label_ar,
    labelEn: r.label_en,
    descriptionAr: r.description_ar,
    entryCount: r.entry_count,
  }));
}

export type RegionalDialectStatRow = {
  regionCode: string;
  entryCount: number;
  formCount: number;
  pronunciationCount: number;
};

export function getRegionalDialectStats(): RegionalDialectStatRow[] {
  const db = getDb();
  const tagRows = db
    .prepare(
      `SELECT t.code as regionCode, COUNT(DISTINCT et.entry_id) as entryCount
       FROM tag t
       LEFT JOIN entry_tag et ON et.tag_id = t.id
       WHERE t.vocabulary = 'region'
       GROUP BY t.code`
    )
    .all() as Array<{ regionCode: string; entryCount: number }>;

  const formRows = db
    .prepare(
      `SELECT region_code as regionCode, COUNT(*) as formCount
       FROM lexical_form
       WHERE region_code IS NOT NULL AND TRIM(region_code) != ''
       GROUP BY region_code`
    )
    .all() as Array<{ regionCode: string; formCount: number }>;

  const pronRows = db
    .prepare(
      `SELECT region_code as regionCode, COUNT(*) as pronunciationCount
       FROM pronunciation
       WHERE region_code IS NOT NULL AND TRIM(region_code) != ''
       GROUP BY region_code`
    )
    .all() as Array<{ regionCode: string; pronunciationCount: number }>;

  const map = new Map<string, RegionalDialectStatRow>();
  const ensure = (code: string) => {
    let row = map.get(code);
    if (!row) {
      row = { regionCode: code, entryCount: 0, formCount: 0, pronunciationCount: 0 };
      map.set(code, row);
    }
    return row;
  };

  for (const r of tagRows) {
    ensure(r.regionCode).entryCount = Number(r.entryCount ?? 0);
  }
  for (const r of formRows) {
    ensure(r.regionCode).formCount = Number(r.formCount ?? 0);
  }
  for (const r of pronRows) {
    ensure(r.regionCode).pronunciationCount = Number(r.pronunciationCount ?? 0);
  }

  return Array.from(map.values());
}

export function listSources(): Array<SourceDTO & { entryCount: number; attestationCount: number }> {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT s.*,
              (SELECT COUNT(*) FROM entry_source es WHERE es.source_id = s.id) as entry_count,
              (SELECT COUNT(*) FROM attestation a WHERE a.source_id = s.id) as att_count
       FROM source s ORDER BY s.public_id ASC`
    )
    .all() as Array<{
    id: string;
    public_id: string;
    source_type: SourceType;
    title: string;
    creator: string | null;
    publisher: string | null;
    publication_year: number | null;
    edition: string | null;
    identifier_type: string | null;
    identifier_value: string | null;
    url: string | null;
    rights_status: RightsStatus;
    license_name: string | null;
    rights_note: string | null;
    citation: string | null;
    reliability_note: string | null;
    entry_count: number;
    att_count: number;
  }>;

  return rows.map((r) => ({
    id: r.id,
    publicId: r.public_id,
    sourceType: r.source_type,
    title: r.title,
    creator: r.creator,
    publisher: r.publisher,
    publicationYear: r.publication_year,
    edition: r.edition,
    identifierType: r.identifier_type,
    identifierValue: r.identifier_value,
    url: r.url,
    rightsStatus: r.rights_status,
    licenseName: r.license_name,
    rightsNote: r.rights_note,
    citation: r.citation,
    reliabilityNote: r.reliability_note,
    entryCount: r.entry_count,
    attestationCount: r.att_count,
  }));
}

export function createSource(input: {
  title: string;
  sourceType: SourceType;
  creator?: string | null;
  publisher?: string | null;
  publicationYear?: number | null;
  edition?: string | null;
  url?: string | null;
  rightsStatus?: RightsStatus;
  licenseName?: string | null;
  citation?: string | null;
  reliabilityNote?: string | null;
}): SourceDTO {
  const db = getDb();
  const id = crypto.randomUUID();
  const publicId = allocatePublicId(db, 'ACL-SRC');
  db.prepare(
    `INSERT INTO source(
      id, public_id, source_type, title, creator, publisher, publication_year,
      edition, url, rights_status, license_name, citation, reliability_note
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    id,
    publicId,
    input.sourceType,
    input.title,
    input.creator ?? null,
    input.publisher ?? null,
    input.publicationYear ?? null,
    input.edition ?? null,
    input.url ?? null,
    input.rightsStatus ?? 'unknown',
    input.licenseName ?? null,
    input.citation ?? null,
    input.reliabilityNote ?? null
  );
  return {
    id,
    publicId,
    sourceType: input.sourceType,
    title: input.title,
    creator: input.creator ?? null,
    publisher: input.publisher ?? null,
    publicationYear: input.publicationYear ?? null,
    edition: input.edition ?? null,
    identifierType: null,
    identifierValue: null,
    url: input.url ?? null,
    rightsStatus: input.rightsStatus ?? 'unknown',
    licenseName: input.licenseName ?? null,
    rightsNote: null,
    citation: input.citation ?? null,
    reliabilityNote: input.reliabilityNote ?? null,
  };
}

export function listAllRelations() {
  const db = getDb();
  return toPlainRows<{
    id: string;
    relationType: RelationType;
    direction: RelationDirection;
    confidence: number | null;
    note: string | null;
    sourcePublicId: string | null;
    sourceLemma: string | null;
    targetPublicId: string | null;
    targetLemma: string | null;
  }>(
    db
      .prepare(
        `SELECT r.id, r.relation_type as relationType, r.direction, r.confidence, r.note,
                se.public_id as sourcePublicId, sl.text_original as sourceLemma,
                te.public_id as targetPublicId, tl.text_original as targetLemma
         FROM lexical_relation r
         LEFT JOIN lexical_entry se ON se.id = r.source_entry_id
         LEFT JOIN lemma sl ON sl.entry_id = r.source_entry_id
         LEFT JOIN lexical_entry te ON te.id = r.target_entry_id
         LEFT JOIN lemma tl ON tl.entry_id = r.target_entry_id
         ORDER BY r.relation_type ASC`
      )
      .all()
  );
}

export function createRelation(input: {
  sourceEntryId: string;
  targetEntryId: string;
  relationType: RelationType;
  direction?: RelationDirection;
  confidence?: number;
  note?: string;
}) {
  const db = getDb();
  const src = db
    .prepare('SELECT id FROM lexical_entry WHERE id = ? OR public_id = ?')
    .get(input.sourceEntryId, input.sourceEntryId) as { id: string } | undefined;
  const tgt = db
    .prepare('SELECT id FROM lexical_entry WHERE id = ? OR public_id = ?')
    .get(input.targetEntryId, input.targetEntryId) as { id: string } | undefined;
  if (!src || !tgt) throw new Error('TARGET_NOT_FOUND');
  if (src.id === tgt.id) throw new Error('SELF_RELATION_FORBIDDEN');
  const id = crypto.randomUUID();
  db.prepare(
    `INSERT INTO lexical_relation(id, relation_type, source_entry_id, target_entry_id, direction, confidence, note)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  ).run(
    id,
    input.relationType,
    src.id,
    tgt.id,
    input.direction ?? 'outgoing',
    input.confidence ?? 0.9,
    input.note ?? null
  );
  return { id };
}

export function deleteRelation(id: string): boolean {
  const db = getDb();
  const res = db.prepare('DELETE FROM lexical_relation WHERE id = ?').run(id);
  return Number(res.changes ?? 0) > 0;
}

export function searchMatchingRoots(
  rawQuery: string,
  limit = 6
): { roots: RootCatalogRow[]; detectedMorph: MorphQueryAnalysis } {
  const detectedMorph = analyzeArabicMorphQuery(rawQuery);
  const trimmed = rawQuery.trim();
  if (!trimmed) {
    return { roots: [], detectedMorph };
  }

  const db = getDb();
  const norm = normalizeArabicRoot(trimmed);
  const allCandidateKeys = Array.from(
    new Set([
      ...(detectedMorph.explicitRootCompact ? [detectedMorph.explicitRootCompact] : []),
      ...detectedMorph.candidateRoots,
      ...(norm.compact.length >= 2 && norm.compact.length <= 4 ? [norm.compact] : []),
    ])
  ).filter(Boolean);

  const collected = new Map<string, { row: RootCatalogRow; rank: number }>();

  const mapDbRow = (r: {
    id: string;
    publicId: string;
    rootText: string;
    searchKey: string;
    rootType: string;
    entryCount: number;
    morphClass: string | null;
    firstLetter: string | null;
    glossAr: string | null;
    glossEn: string | null;
    sampleLemmasJson: string | null;
  }): RootCatalogRow => {
    let sampleLemmas: string[] = [];
    if (r.sampleLemmasJson) {
      try {
        const parsed = JSON.parse(r.sampleLemmasJson);
        if (Array.isArray(parsed)) {
          sampleLemmas = parsed.filter((s): s is string => typeof s === 'string');
        }
      } catch {
        sampleLemmas = [];
      }
    }
    return {
      id: r.id,
      publicId: r.publicId,
      rootText: r.rootText,
      searchKey: r.searchKey,
      rootType: r.rootType,
      entryCount: Number(r.entryCount ?? 0),
      morphClass: r.morphClass,
      firstLetter: r.firstLetter,
      glossAr: r.glossAr,
      glossEn: r.glossEn,
      sampleLemmas,
    };
  };

  if (allCandidateKeys.length > 0) {
    const placeholders = allCandidateKeys.map(() => '?').join(', ');
    const exactRows = db
      .prepare(
        `SELECT r.id, r.public_id as publicId, r.root_text as rootText, r.search_key as searchKey,
                r.root_type as rootType, COUNT(er.entry_id) as entryCount,
                m.morph_class as morphClass, m.first_letter as firstLetter,
                m.gloss_ar as glossAr, m.gloss_en as glossEn,
                m.sample_lemmas_json as sampleLemmasJson
         FROM root r
         LEFT JOIN entry_root er ON er.root_id = r.id
         LEFT JOIN root_catalog_meta m ON m.root_id = r.id
         WHERE r.search_key IN (${placeholders})
         GROUP BY r.id`
      )
      .all(...allCandidateKeys) as Array<{
        id: string;
        publicId: string;
        rootText: string;
        searchKey: string;
        rootType: string;
        entryCount: number;
        morphClass: string | null;
        firstLetter: string | null;
        glossAr: string | null;
        glossEn: string | null;
        sampleLemmasJson: string | null;
      }>;

    for (const r of exactRows) {
      const mapped = mapDbRow(r);
      const isExplicit = r.searchKey === detectedMorph.explicitRootCompact || r.searchKey === norm.compact;
      const rank = (isExplicit ? 200 : 120) + (mapped.entryCount > 0 ? 40 + mapped.entryCount : 0);
      collected.set(mapped.searchKey, { row: mapped, rank });
    }
  }

  // Also check prefix matches on compact key or glosses if fewer than limit
  if (norm.compact.length >= 2 || trimmed.length >= 2) {
    const likeCompact = `${norm.compact || detectedMorph.cleanKey}%`;
    const likeGloss = `%${trimmed}%`;
    const prefixRows = db
      .prepare(
        `SELECT r.id, r.public_id as publicId, r.root_text as rootText, r.search_key as searchKey,
                r.root_type as rootType, COUNT(er.entry_id) as entryCount,
                m.morph_class as morphClass, m.first_letter as firstLetter,
                m.gloss_ar as glossAr, m.gloss_en as glossEn,
                m.sample_lemmas_json as sampleLemmasJson
         FROM root r
         LEFT JOIN entry_root er ON er.root_id = r.id
         LEFT JOIN root_catalog_meta m ON m.root_id = r.id
         WHERE r.search_key LIKE ? OR m.gloss_ar LIKE ? OR LOWER(COALESCE(m.gloss_en, '')) LIKE LOWER(?)
         GROUP BY r.id
         ORDER BY entryCount DESC, r.search_key ASC
         LIMIT ?`
      )
      .all(likeCompact, likeGloss, likeGloss, limit * 2) as Array<{
        id: string;
        publicId: string;
        rootText: string;
        searchKey: string;
        rootType: string;
        entryCount: number;
        morphClass: string | null;
        firstLetter: string | null;
        glossAr: string | null;
        glossEn: string | null;
        sampleLemmasJson: string | null;
      }>;

    for (const r of prefixRows) {
      if (collected.has(r.searchKey)) continue;
      const mapped = mapDbRow(r);
      const rank = (mapped.entryCount > 0 ? 50 + mapped.entryCount : 15) + (r.searchKey.startsWith(norm.compact) ? 20 : 0);
      collected.set(mapped.searchKey, { row: mapped, rank });
    }
  }

  const roots = Array.from(collected.values())
    .sort((a, b) => b.rank - a.rank)
    .slice(0, limit)
    .map((x) => x.row);

  return { roots, detectedMorph };
}

export function importAclEntryJson(payload: ACLEntryJSONv1, actor: SessionUser): EntryDetailDTO {
  const existing = getEntryDetail(payload.id);
  const firstMorphRoot = payload.morphology?.find((m) => m.root)?.root ?? null;
  const firstMorphPattern = payload.morphology?.find((m) => m.pattern)?.pattern ?? null;
  const firstEty = payload.etymologies?.[0];

  const mapped: UpsertEntryInput = {
    publicId: payload.id,
    entryType: payload.entryType,
    lemmaText: payload.lemma.text,
    displayDiacritics: payload.lemma.displayDiacritics ?? true,
    transliteration: payload.lemma.transliteration ?? null,
    partOfSpeech: payload.partOfSpeech ?? ['noun'],
    rootText: firstMorphRoot,
    rootCertainty: firstEty?.certainty ?? 'E3',
    patternText: firstMorphPattern,
    pronunciations: (payload.pronunciations ?? []).map((p) => ({
      system: p.system,
      value: p.value,
      varietyCode: p.variety ?? null,
      regionCode: p.region ?? null,
      confidence: p.confidence ?? null,
    })),
    forms: (payload.forms ?? []).map((f) => ({
      formText: f.text,
      formType: f.formType,
      registerCode: f.register?.[0] ?? null,
      regionCode: f.region?.[0] ?? null,
      features: f.features,
    })),
    senses: payload.senses.map((s) => ({
      label: s.label ?? null,
      partOfSpeech: s.partOfSpeech ?? null,
      status: s.status,
      definitionAr: s.definition.ar ?? s.definition.en ?? '',
      definitionEn: s.definition.en ?? null,
      usageNote: s.usageNote?.ar ?? null,
      domains: s.domains ?? [],
      registers: s.registers ?? [],
      periods: s.periods ?? [],
      regions: s.regions ?? [],
      examples: (s.examples ?? []).map((ex) => ({
        text: ex.text,
        translation: ex.translation ?? null,
        exampleType: ex.exampleType,
        note: ex.note ?? null,
      })),
    })),
    etymology: firstEty
      ? {
          classification: firstEty.classification,
          certaintyCode: firstEty.certainty,
          explanation: firstEty.explanation ?? null,
          sourceLanguage: firstEty.sourceLanguage ?? null,
          sourceForm: firstEty.sourceForm ?? null,
          competingHypotheses: firstEty.competingHypotheses ?? [],
        }
      : null,
    sourceIds: payload.metadata.sourceIds ?? [],
    note: `استيراد متوافق مع مخطط ACL-ENTRY v1.0 (${payload.id})`,
  };

  if (existing) {
    return updateEntry(existing.id, mapped, actor);
  }
  return createEntry(mapped, actor);
}
