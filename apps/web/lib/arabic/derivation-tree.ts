/**
 * Catalog-backed root family data.
 *
 * This adapter deliberately does not invent derived forms or assign patterns
 * without morphological evidence. It exposes only entries already linked to
 * the requested root; a richer derivation corpus can replace this adapter later.
 */

export type DerivationTierCategory = 'catalog-linked';

export interface DerivationNode {
  id: string;
  lemmaVocalized: string;
  lemmaUnvocalized: string;
  patternFormula: string;
  formRoman: string | null;
  patternNameAr: string;
  patternNameEn: string;
  glossAr: string;
  glossEn: string;
  syntacticRole: string;
  examples: string[];
  hasCatalogEntry: boolean;
  catalogPublicId: string | null;
}

export interface DerivationTier {
  id: DerivationTierCategory;
  titleAr: string;
  titleEn: string;
  descriptionAr: string;
  descriptionEn: string;
  nodes: DerivationNode[];
}

export interface MorphologicalTreeData {
  rootText: string;
  rootType: 'triliteral' | 'quadriliteral';
  totalNodes: number;
  catalogLinkedCount: number;
  tiers: DerivationTier[];
}

export function buildMorphologicalTree(
  rootText: string,
  catalogEntries: Array<{ publicId: string; lemmaText: string; searchKey: string }> = []
): MorphologicalTreeData {
  const entries = [...catalogEntries].sort((a, b) =>
    a.lemmaText.localeCompare(b.lemmaText, 'ar')
  );

  const nodes: DerivationNode[] = entries.map((entry) => ({
    id: entry.publicId,
    lemmaVocalized: entry.lemmaText,
    lemmaUnvocalized: entry.searchKey || entry.lemmaText,
    patternFormula: 'غير مصنّف صرفياً',
    formRoman: null,
    patternNameAr: 'مدخل معجمي مرتبط بالجذر',
    patternNameEn: 'Root-linked lexicon entry',
    glossAr: 'مدخل موثق في المعجم؛ لم يُسنَد إليه وزن صرفي في هذه البيانات.',
    glossEn: 'A catalogued entry; no morphological pattern is asserted by this dataset.',
    syntacticRole: 'راجع بطاقة المدخل وتفاصيله الصرفية.',
    examples: [],
    hasCatalogEntry: true,
    catalogPublicId: entry.publicId,
  }));

  const tiers: DerivationTier[] = nodes.length
    ? [{
        id: 'catalog-linked',
        titleAr: 'المداخل المرتبطة الموثقة',
        titleEn: 'Catalog-linked entries',
        descriptionAr: 'يعرض هذا القسم المداخل المرتبطة بالجذر في قاعدة المعجم، دون افتراض اشتقاقات أو أوزان غير موثقة.',
        descriptionEn: 'Entries linked to this root in the lexicon database; unattested derivations and patterns are intentionally omitted.',
        nodes,
      }]
    : [];

  const consonants = rootText.replace(/[\s\u064B-\u065F\u0670]/g, '');
  return {
    rootText,
    rootType: Array.from(consonants).length >= 4 ? 'quadriliteral' : 'triliteral',
    totalNodes: nodes.length,
    catalogLinkedCount: nodes.length,
    tiers,
  };
}
