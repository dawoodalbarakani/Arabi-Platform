import crypto from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import { normalizeArabicRoot } from '@/lib/arabic/normalize';
import { classifyArabicRoot } from '@/lib/arabic/root-classifier';
import { VERIFIED_ARABIC_ROOTS } from '@/lib/arabic/roots-database';

/**
 * Ensures the additive `root_catalog_meta` table exists and idempotently seeds
 * all authentic Arabic triliteral and quadrilateral roots from VERIFIED_ARABIC_ROOTS.
 *
 * - Preserves existing `root` IDs, `ACL-ROOT-*` public IDs, and `entry_root` links.
 * - Uses a single SQLite transaction for speed and atomicity.
 */
export function ensureAndSeedArabicRoots(db: DatabaseSync): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS root_catalog_meta (
      root_id TEXT PRIMARY KEY REFERENCES root(id) ON DELETE CASCADE,
      morph_class TEXT NOT NULL,
      first_letter TEXT NOT NULL,
      gloss_ar TEXT NOT NULL,
      gloss_en TEXT NOT NULL,
      sample_lemmas_json TEXT NOT NULL DEFAULT '[]'
    );
    CREATE INDEX IF NOT EXISTS idx_root_meta_first_letter
      ON root_catalog_meta(first_letter);
    CREATE INDEX IF NOT EXISTS idx_root_meta_morph_class
      ON root_catalog_meta(morph_class);
  `);

  const countRow = db
    .prepare('SELECT COUNT(*) as cnt FROM root_catalog_meta')
    .get() as { cnt: number };

  if (countRow.cnt >= VERIFIED_ARABIC_ROOTS.length) {
    return;
  }

  const findRootByKey = db.prepare(
    'SELECT id, root_text FROM root WHERE language_code = ? AND search_key = ?'
  );
  const insertRoot = db.prepare(
    `INSERT OR IGNORE INTO root (id, public_id, root_text, search_key, language_code, root_type)
     VALUES (?, ?, ?, ?, 'ar', ?)`
  );
  const upsertMeta = db.prepare(
    `INSERT INTO root_catalog_meta (root_id, morph_class, first_letter, gloss_ar, gloss_en, sample_lemmas_json)
     VALUES (?, ?, ?, ?, ?, ?)
     ON CONFLICT(root_id) DO UPDATE SET
       morph_class = excluded.morph_class,
       first_letter = excluded.first_letter,
       gloss_ar = excluded.gloss_ar,
       gloss_en = excluded.gloss_en,
       sample_lemmas_json = excluded.sample_lemmas_json`
  );
  const getSeqRow = db.prepare('SELECT next_val FROM id_sequence WHERE prefix = ?');
  const setSeqRow = db.prepare(
    `INSERT INTO id_sequence(prefix, next_val) VALUES (?, ?)
     ON CONFLICT(prefix) DO UPDATE SET next_val = excluded.next_val`
  );

  // Sync sequence baseline so newly created public_ids never collide
  const existingMax = db
    .prepare("SELECT MAX(CAST(SUBSTR(public_id, 10) AS INTEGER)) as max_num FROM root WHERE public_id LIKE 'ACL-ROOT-%'")
    .get() as { max_num: number | null };
  const seqRow = getSeqRow.get('ACL-ROOT') as { next_val: number } | undefined;
  let nextSeq = Math.max(seqRow?.next_val ?? 1, (existingMax?.max_num ?? 0) + 1);

  db.exec('BEGIN IMMEDIATE;');
  try {
    for (const [rootText, glossAr, glossEn, sampleLemmasCsv] of VERIFIED_ARABIC_ROOTS) {
      const norm = normalizeArabicRoot(rootText);
      if (!norm.compact) continue;
      const classification = classifyArabicRoot(rootText);
      const sampleLemmas = sampleLemmasCsv
        .split(/[،,]+/)
        .map((s) => s.trim())
        .filter(Boolean);

      const existing = findRootByKey.get('ar', norm.compact) as
        | { id: string; root_text: string }
        | undefined;

      let rootId: string;
      if (existing) {
        rootId = existing.id;
      } else {
        rootId = crypto.randomUUID();
        const publicId = `ACL-ROOT-${String(nextSeq).padStart(6, '0')}`;
        nextSeq += 1;
        insertRoot.run(
          rootId,
          publicId,
          rootText.trim(),
          norm.compact,
          classification.rootType === 'quadriliteral'
            ? 'quadriliteral'
            : classification.rootType === 'extended'
              ? 'extended'
              : 'consonantal'
        );
      }

      upsertMeta.run(
        rootId,
        classification.morphClass,
        classification.firstLetter,
        glossAr,
        glossEn,
        JSON.stringify(sampleLemmas)
      );
    }

    setSeqRow.run('ACL-ROOT', nextSeq);
    db.exec('COMMIT;');
  } catch (err) {
    db.exec('ROLLBACK;');
    throw err;
  }
}
