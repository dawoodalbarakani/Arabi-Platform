import { CERTAINTY_LABELS, EDITORIAL_STATUS_LABELS, ETYMOLOGY_LABELS, POS_LABELS } from '@/lib/acl/constants';
import type { EntryDetailDTO } from '@/lib/acl/types';
import { buildPronunciationPlan } from '@/lib/arabic/pronunciation';
import { classifyArabicRoot, MORPH_CLASS_META } from '@/lib/arabic/root-classifier';

export type MatrixCategory =
  | 'all'
  | 'orthography'
  | 'phonology'
  | 'morphology'
  | 'semantics'
  | 'etymology';

export type FeatureAgreement = 'identical' | 'partial' | 'divergent' | 'single';

export interface LinguisticMatrixCell {
  entryPublicId: string;
  displayAr: string;
  displayEn: string;
  normalizedKey: string;
  secondaryAr?: string | null;
  secondaryEn?: string | null;
  isMissing: boolean;
}

export interface LinguisticMatrixRow {
  id: string;
  category: Exclude<MatrixCategory, 'all'>;
  labelAr: string;
  labelEn: string;
  agreement: FeatureAgreement;
  cells: LinguisticMatrixCell[];
}

export interface LinguisticMatrixSummary {
  totalFeatures: number;
  identicalCount: number;
  partialCount: number;
  divergentCount: number;
  rows: LinguisticMatrixRow[];
}

function normKey(value: string | null | undefined): string {
  return (value ?? '').trim().toLowerCase().replace(/\s+/g, ' ');
}

function computeAgreement(cells: LinguisticMatrixCell[]): FeatureAgreement {
  if (cells.length <= 1) return 'single';
  const keys = cells.map((c) => c.normalizedKey);
  const unique = new Set(keys);
  if (unique.size === 1) return 'identical';
  if (unique.size < cells.length) return 'partial';
  return 'divergent';
}

function collectTagValues(entry: EntryDetailDTO, vocabulary: 'domain' | 'register' | 'period' | 'region'): {
  ar: string[];
  en: string[];
  codes: string[];
} {
  const arSet = new Set<string>();
  const enSet = new Set<string>();
  const codeSet = new Set<string>();

  for (const s of entry.senses) {
    for (const tag of s.tags) {
      if (tag.vocabulary === vocabulary) {
        arSet.add(tag.labelAr);
        enSet.add(tag.labelEn ?? tag.labelAr);
        codeSet.add(tag.code);
      }
    }
  }

  if (vocabulary === 'region') {
    for (const f of entry.forms) {
      if (f.regionCode) {
        codeSet.add(f.regionCode);
        arSet.add(f.regionCode);
        enSet.add(f.regionCode);
      }
    }
    for (const p of entry.pronunciations) {
      if (p.regionCode) {
        codeSet.add(p.regionCode);
        arSet.add(p.regionCode);
        enSet.add(p.regionCode);
      }
    }
  }

  return {
    ar: Array.from(arSet),
    en: Array.from(enSet),
    codes: Array.from(codeSet).sort(),
  };
}

export function buildLinguisticComparisonMatrix(entries: EntryDetailDTO[]): LinguisticMatrixSummary {
  const rows: LinguisticMatrixRow[] = [];

  const pushRow = (
    id: string,
    category: Exclude<MatrixCategory, 'all'>,
    labelAr: string,
    labelEn: string,
    buildCell: (entry: EntryDetailDTO) => Omit<LinguisticMatrixCell, 'entryPublicId'>
  ) => {
    const cells: LinguisticMatrixCell[] = entries.map((entry) => ({
      entryPublicId: entry.publicId,
      ...buildCell(entry),
    }));
    rows.push({
      id,
      category,
      labelAr,
      labelEn,
      agreement: computeAgreement(cells),
      cells,
    });
  };

  // 1. Orthography & Keys
  pushRow('entry_type', 'orthography', 'نوع الوحدة المعجمية', 'Lexical Unit Type', (e) => {
    const map: Record<string, [string, string]> = {
      word: ['كلمة مفردة', 'Single word'],
      multiword_expression: ['تعبير مركّب', 'Multiword expression'],
      root_family: ['عائلة جذرية', 'Root family'],
      affix: ['سابقة / لاحقة', 'Affix'],
    };
    const [ar, en] = map[e.entryType] ?? [e.entryType, e.entryType];
    return { displayAr: ar, displayEn: en, normalizedKey: normKey(e.entryType), isMissing: false };
  });

  pushRow('diacritization', 'orthography', 'الضبط بالشكل في العرض', 'Display Diacritics', (e) => ({
    displayAr: e.lemma.displayDiacritics ? 'مشكول بالكامل' : 'غير مضبوط / اختياري',
    displayEn: e.lemma.displayDiacritics ? 'Vocalized' : 'Unvocalized',
    normalizedKey: String(e.lemma.displayDiacritics),
    isMissing: false,
  }));

  pushRow('key_sensitivity', 'orthography', 'حساسية الهمزة والياء', 'Hamza / Alif Key Divergence', (e) => {
    const differs = e.lemma.searchKey !== e.lemma.searchKeyExtended;
    return {
      displayAr: differs ? 'يتأثر بالتجريد الموسّع' : 'متطابق في الطبقتين',
      displayEn: differs ? 'Diverges in extended key' : 'Identical across keys',
      secondaryAr: `${e.lemma.searchKey} ← ${e.lemma.searchKeyExtended}`,
      secondaryEn: `${e.lemma.searchKey} → ${e.lemma.searchKeyExtended}`,
      normalizedKey: String(differs),
      isMissing: false,
    };
  });

  // 2. Phonology & Prosody
  pushRow('ipa_transcription', 'phonology', 'النسخ الصوتي (IPA)', 'IPA Transcription', (e) => {
    const p = e.pronunciations[0];
    if (!p) {
      return { displayAr: 'غير مسجّل', displayEn: 'Not recorded', normalizedKey: '__none__', isMissing: true };
    }
    return {
      displayAr: p.value,
      displayEn: p.value,
      secondaryAr: p.varietyCode ?? null,
      secondaryEn: p.varietyCode ?? null,
      normalizedKey: normKey(p.value),
      isMissing: false,
    };
  });

  pushRow('syllable_prosody', 'phonology', 'البنية المقطعية والشَّدّة', 'Syllable & Gemination Structure', (e) => {
    const plan = buildPronunciationPlan(e.lemma.textOriginal, 'classical');
    const hasGem = plan.segments.some((s) => s.hasShadda);
    const hasLong = plan.longCount > 0 || plan.overlongCount > 0;
    const pattern = plan.segments.map((s) => s.ipa).join(' · ');
    return {
      displayAr: `${plan.segments.length} مقاطع (${hasGem ? 'تشديد' : 'بلا تشديد'} · ${hasLong ? 'مدّ' : 'قصير'})`,
      displayEn: `${plan.segments.length} syllables (${hasGem ? 'geminated' : 'plain'} · ${hasLong ? 'long vowel' : 'short'})`,
      secondaryAr: pattern,
      secondaryEn: pattern,
      normalizedKey: `${plan.segments.length}:${hasGem}:${hasLong}`,
      isMissing: false,
    };
  });

  pushRow('root_phonological_class', 'phonology', 'الصنف الصرفي الصوتي للجذر', 'Root Weak/Sound Class', (e) => {
    const rootText = e.roots[0]?.rootText;
    if (!rootText) {
      return { displayAr: 'دون جذر مسند', displayEn: 'No consonantal root', normalizedKey: '__none__', isMissing: true };
    }
    const cls = classifyArabicRoot(rootText);
    const meta = MORPH_CLASS_META[cls.morphClass];
    return {
      displayAr: meta.labelAr,
      displayEn: meta.labelEn,
      secondaryAr: rootText,
      secondaryEn: rootText,
      normalizedKey: cls.morphClass,
      isMissing: false,
    };
  });

  // 3. Morphology & Inflection
  pushRow('part_of_speech', 'morphology', 'القسم الكلامي', 'Part of Speech', (e) => {
    if (e.partOfSpeech.length === 0) {
      return { displayAr: 'غير محدد', displayEn: 'Unspecified', normalizedKey: '__none__', isMissing: true };
    }
    const sorted = [...e.partOfSpeech].sort();
    return {
      displayAr: sorted.map((p) => POS_LABELS[p]?.ar ?? p).join(' · '),
      displayEn: sorted.map((p) => POS_LABELS[p]?.en ?? p).join(' · '),
      normalizedKey: sorted.join('|'),
      isMissing: false,
    };
  });

  pushRow('morph_pattern', 'morphology', 'الوزن الصرفي (الميزان)', 'Morphological Pattern', (e) => {
    const pattern = e.morphology.find((m) => m.patternText)?.patternText ?? null;
    if (!pattern) {
      return { displayAr: 'غير متصرّف / جامد', displayEn: 'Unpatterned / non-templatic', normalizedKey: '__none__', isMissing: true };
    }
    return {
      displayAr: pattern,
      displayEn: pattern,
      normalizedKey: normKey(pattern),
      isMissing: false,
    };
  });

  pushRow('inflection_inventory', 'morphology', 'الصيغ المتصرفة واللهجية', 'Inflected & Variant Forms', (e) => {
    if (e.forms.length === 0) {
      return { displayAr: 'بلا صيغ إضافية', displayEn: 'No additional forms', normalizedKey: '0', isMissing: true };
    }
    const types = Array.from(new Set(e.forms.map((f) => f.formType))).sort();
    const preview = e.forms.slice(0, 3).map((f) => f.formText).join('، ');
    return {
      displayAr: `${e.forms.length} صيغ (${preview})`,
      displayEn: `${e.forms.length} forms (${preview})`,
      secondaryAr: types.join(' · '),
      secondaryEn: types.join(' · '),
      normalizedKey: `${e.forms.length}:${types.join(',')}`,
      isMissing: false,
    };
  });

  // 4. Semantics, Register & Geography
  pushRow('sense_polysemy', 'semantics', 'تعدد المعاني الدلالية', 'Semantic Polysemy', (e) => ({
    displayAr: `${e.senses.length} معانٍ مسجّلة`,
    displayEn: `${e.senses.length} ${e.senses.length === 1 ? 'sense' : 'senses'}`,
    normalizedKey: String(e.senses.length),
    isMissing: e.senses.length === 0,
  }));

  pushRow('registers', 'semantics', 'المستويات اللغوية (السجلات)', 'Sociolinguistic Registers', (e) => {
    const vals = collectTagValues(e, 'register');
    if (vals.codes.length === 0) {
      return { displayAr: 'غير موسوم', displayEn: 'Untagged', normalizedKey: '__none__', isMissing: true };
    }
    return {
      displayAr: vals.ar.join(' · '),
      displayEn: vals.en.join(' · '),
      normalizedKey: vals.codes.join('|'),
      isMissing: false,
    };
  });

  pushRow('domains', 'semantics', 'المجالات الدلالية', 'Semantic Domains', (e) => {
    const vals = collectTagValues(e, 'domain');
    if (vals.codes.length === 0) {
      return { displayAr: 'عام / غير مقيّد', displayEn: 'General / untagged', normalizedKey: '__none__', isMissing: true };
    }
    return {
      displayAr: vals.ar.join(' · '),
      displayEn: vals.en.join(' · '),
      normalizedKey: vals.codes.join('|'),
      isMissing: false,
    };
  });

  pushRow('regions', 'semantics', 'النطاق الجغرافي والإقليمي', 'Geographic Region Scope', (e) => {
    const vals = collectTagValues(e, 'region');
    if (vals.codes.length === 0) {
      return { displayAr: 'عربي عام (غير محصور بإقليم)', displayEn: 'Pan-Arabic / unlocalized', normalizedKey: 'pan_arabic', isMissing: false };
    }
    return {
      displayAr: vals.ar.join(' · '),
      displayEn: vals.en.join(' · '),
      normalizedKey: vals.codes.join('|'),
      isMissing: false,
    };
  });

  // 5. Etymology & Evidence
  pushRow('etymology_class', 'etymology', 'التصنيف التأصيلي', 'Etymological Classification', (e) => {
    const et = e.etymologies[0];
    if (!et) {
      return { displayAr: 'غير موثّق', displayEn: 'Undocumented', normalizedKey: '__none__', isMissing: true };
    }
    return {
      displayAr: ETYMOLOGY_LABELS[et.classification]?.ar ?? et.classification,
      displayEn: ETYMOLOGY_LABELS[et.classification]?.en ?? et.classification,
      secondaryAr: et.sourceLanguage ? `${et.sourceLanguage}${et.sourceForm ? ` (${et.sourceForm})` : ''}` : null,
      secondaryEn: et.sourceLanguage ? `${et.sourceLanguage}${et.sourceForm ? ` (${et.sourceForm})` : ''}` : null,
      normalizedKey: et.classification,
      isMissing: false,
    };
  });

  pushRow('certainty_grade', 'etymology', 'درجة اليقين (E1–E5)', 'Certainty Grade (E1–E5)', (e) => {
    const code = e.etymologies[0]?.certaintyCode ?? null;
    if (!code) {
      return { displayAr: 'غير مصنّف', displayEn: 'Unrated', normalizedKey: '__none__', isMissing: true };
    }
    return {
      displayAr: `${code} · ${CERTAINTY_LABELS[code].ar}`,
      displayEn: `${code} · ${CERTAINTY_LABELS[code].en}`,
      normalizedKey: code,
      isMissing: false,
    };
  });

  pushRow('competing_hypotheses', 'etymology', 'الفرضيات المتنازَع فيها', 'Competing Hypotheses', (e) => {
    const count = e.etymologies.reduce((acc, et) => acc + et.competingHypotheses.length, 0);
    return {
      displayAr: count > 0 ? `${count} فرضيات متقابلة` : 'لا يوجد نزاع تأصيلي',
      displayEn: count > 0 ? `${count} competing hypotheses` : 'Uncontested',
      normalizedKey: String(count > 0 ? `contested:${count}` : '0'),
      isMissing: false,
    };
  });

  pushRow('evidence_footprint', 'etymology', 'الرصيد التوثيقي والمصادر', 'Sources & Editorial Status', (e) => {
    const statusAr = EDITORIAL_STATUS_LABELS[e.editorialStatus]?.ar ?? e.editorialStatus;
    const statusEn = EDITORIAL_STATUS_LABELS[e.editorialStatus]?.en ?? e.editorialStatus;
    return {
      displayAr: `${statusAr} · ${e.sources.length} مصادر · ${e.relations.length} علاقات`,
      displayEn: `${statusEn} · ${e.sources.length} sources · ${e.relations.length} links`,
      normalizedKey: `${e.editorialStatus}:${e.sources.length}:${e.relations.length}`,
      isMissing: false,
    };
  });

  const identicalCount = rows.filter((r) => r.agreement === 'identical').length;
  const partialCount = rows.filter((r) => r.agreement === 'partial').length;
  const divergentCount = rows.filter((r) => r.agreement === 'divergent').length;

  return {
    totalFeatures: rows.length,
    identicalCount,
    partialCount,
    divergentCount,
    rows,
  };
}

export function filterComparisonMatrixRows(
  rows: LinguisticMatrixRow[],
  options: {
    category: MatrixCategory;
    divergentOnly: boolean;
    query?: string;
  }
): LinguisticMatrixRow[] {
  const q = (options.query ?? '').trim().toLowerCase();
  return rows.filter((row) => {
    if (options.category !== 'all' && row.category !== options.category) return false;
    if (options.divergentOnly && row.agreement === 'identical') return false;
    if (!q) return true;
    if (row.labelAr.toLowerCase().includes(q) || row.labelEn.toLowerCase().includes(q)) return true;
    return row.cells.some(
      (c) =>
        c.displayAr.toLowerCase().includes(q) ||
        c.displayEn.toLowerCase().includes(q) ||
        (c.secondaryAr ?? '').toLowerCase().includes(q) ||
        (c.secondaryEn ?? '').toLowerCase().includes(q)
    );
  });
}
