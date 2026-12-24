import type { TagDTO } from '@/lib/acl/types';

export type DialectHeatmapMetric = 'dialect_atlas' | 'acl_corpus';

export interface DialectRegionGeoSpec {
  code: string;
  labelAr: string;
  labelEn: string;
  subDialectsAr: string;
  subDialectsEn: string;
  qafReflex: string;
  interrogativeSample: string;
  negationPattern: string;
  representativeLexemes: string[];
  estimatedSpeakersMillions: number;
  atlasLexicalRichness: number; // Documented regional sub-variety & isogloss index (0-100)
  centerLonLat: [number, number];
  // Simplified [lon, lat] polygon rings for d3.geoMercator rendering across Arab World
  coordinates: [number, number][][];
}

export interface DialectRegionNode extends DialectRegionGeoSpec {
  aclEntryCount: number;
  aclFormCount: number;
  aclPronunciationCount: number;
  aclTotalAttestations: number;
  hasAclTag: boolean;
  heatValue: number;
  heatNormalized: number; // 0..1 relative to active metric max
  descriptionAr: string | null;
  descriptionEn: string | null;
}

export interface RegionalDbStats {
  regionCode: string;
  entryCount: number;
  formCount: number;
  pronunciationCount: number;
}

export const ARAB_DIALECT_GEO_REGIONS: DialectRegionGeoSpec[] = [
  {
    code: 'maghreb',
    labelAr: 'المغرب العربي',
    labelEn: 'Maghreb',
    subDialectsAr: 'المغربية، الجزائرية، التونسية، الليبية، الحسانية',
    subDialectsEn: 'Moroccan, Algerian, Tunisian, Libyan, Hassaniya',
    qafReflex: '[q] · [g]',
    interrogativeSample: 'آش / شنو / علاش / كيفاش',
    negationPattern: 'ما ... ش (ma- ... -š)',
    representativeLexemes: ['بَزّاف', 'مَزْيان', 'دابا', 'عْلاش'],
    estimatedSpeakersMillions: 98,
    atlasLexicalRichness: 92,
    centerLonLat: [2.5, 28.5],
    coordinates: [
      [
        [-16.8, 21.0],
        [-13.0, 27.8],
        [-6.2, 35.8],
        [3.0, 36.8],
        [10.8, 37.2],
        [11.5, 33.2],
        [24.8, 31.8],
        [24.8, 20.0],
        [15.0, 19.5],
        [9.5, 23.2],
        [4.0, 19.5],
        [-6.0, 25.0],
        [-13.5, 16.2],
        [-16.8, 21.0],
      ],
    ],
  },
  {
    code: 'egypt',
    labelAr: 'مصر ووادي النيل الشمالي',
    labelEn: 'Egypt',
    subDialectsAr: 'القاهرية، البحيري، الصعيدي، السيناوي',
    subDialectsEn: 'Cairene, Delta, Saʿīdi (Upper Egypt)',
    qafReflex: '[ʔ] · [g] (Upper)',
    interrogativeSample: 'إيه / فين / إزاي / ليه',
    negationPattern: 'ما ... ش / مش',
    representativeLexemes: ['إيه', 'كِده', 'عَشان', 'دِلْوقتي'],
    estimatedSpeakersMillions: 109,
    atlasLexicalRichness: 86,
    centerLonLat: [30.2, 26.8],
    coordinates: [
      [
        [25.0, 31.7],
        [32.5, 31.3],
        [34.2, 31.2],
        [34.6, 28.0],
        [36.5, 22.1],
        [25.0, 22.0],
        [25.0, 31.7],
      ],
    ],
  },
  {
    code: 'sudan',
    labelAr: 'السودان وحوض النيل الجنوبي',
    labelEn: 'Sudan',
    subDialectsAr: 'الخرطومية، الشمالية، البقارة، الشكرية',
    subDialectsEn: 'Khartoum, Northern Sudanese, Baggara',
    qafReflex: '[g] · [ɢ]',
    interrogativeSample: 'شنو / وين / كيف',
    negationPattern: 'ما ... (pre-verbal)',
    representativeLexemes: ['شِنو', 'هَسِّي', 'يا زُول', 'كَويِّس'],
    estimatedSpeakersMillions: 46,
    atlasLexicalRichness: 74,
    centerLonLat: [30.0, 15.8],
    coordinates: [
      [
        [25.0, 22.0],
        [36.6, 22.0],
        [38.5, 18.0],
        [36.4, 12.2],
        [32.5, 9.6],
        [24.5, 10.2],
        [22.0, 15.8],
        [25.0, 20.0],
        [25.0, 22.0],
      ],
    ],
  },
  {
    code: 'levant',
    labelAr: 'بلاد الشام',
    labelEn: 'Levant',
    subDialectsAr: 'الدمشقية، الحلبية، البيروتية، المقدسية، الأردنية',
    subDialectsEn: 'Damascene, Aleppine, Lebanese, Palestinian, Jordanian',
    qafReflex: '[ʔ] · [q] · [g]',
    interrogativeSample: 'شو / وين / ليش / كيف',
    negationPattern: 'ما / مش (و ما ... ش جنوباً)',
    representativeLexemes: ['شُو', 'هَلّق', 'مْنِيح', 'وِين'],
    estimatedSpeakersMillions: 45,
    atlasLexicalRichness: 88,
    centerLonLat: [36.8, 33.4],
    coordinates: [
      [
        [34.3, 31.2],
        [35.8, 35.8],
        [37.5, 36.8],
        [42.2, 37.0],
        [39.2, 32.8],
        [38.8, 31.8],
        [35.2, 29.6],
        [34.3, 31.2],
      ],
    ],
  },
  {
    code: 'iraq',
    labelAr: 'العراق والرافدين',
    labelEn: 'Mesopotamia (Iraq)',
    subDialectsAr: 'البغدادية (گِلِت)، الموصلية (قِلْتُ)، الجنوبية',
    subDialectsEn: 'Baghdadi (Gilit), Mosul (Qeltu), Southern Iraqi',
    qafReflex: '[g] · [q]',
    interrogativeSample: 'شنو / شلون / ليش / وين',
    negationPattern: 'ما / مو',
    representativeLexemes: ['شِنُو', 'شْلُون', 'هَسَّة', 'خُوش'],
    estimatedSpeakersMillions: 44,
    atlasLexicalRichness: 83,
    centerLonLat: [43.8, 33.0],
    coordinates: [
      [
        [39.0, 32.8],
        [42.2, 37.0],
        [45.8, 36.4],
        [47.8, 31.0],
        [48.5, 29.9],
        [44.6, 29.1],
        [39.2, 31.9],
        [39.0, 32.8],
      ],
    ],
  },
  {
    code: 'saudi_arabia',
    labelAr: 'الجزيرة العربية (نجد والحجاز)',
    labelEn: 'Arabian Peninsula',
    subDialectsAr: 'النجدية، الحجازية، العسيرية، الشمالية',
    subDialectsEn: 'Najdi, Hijazi, Asiri, Northern Bedouin',
    qafReflex: '[g] · [q] (Hijazi urban)',
    interrogativeSample: 'وش / إيش / وين / ليه',
    negationPattern: 'ما / مب / مهوب',
    representativeLexemes: ['وش', 'هالحين', 'مَرَّة', 'زَين'],
    estimatedSpeakersMillions: 34,
    atlasLexicalRichness: 84,
    centerLonLat: [44.2, 24.0],
    coordinates: [
      [
        [35.0, 29.5],
        [39.2, 31.8],
        [44.6, 29.1],
        [47.8, 28.4],
        [50.2, 26.2],
        [51.4, 24.1],
        [55.2, 22.7],
        [52.0, 19.0],
        [47.0, 17.5],
        [43.0, 16.5],
        [40.6, 19.8],
        [38.5, 22.5],
        [35.0, 28.2],
        [35.0, 29.5],
      ],
    ],
  },
  {
    code: 'gulf',
    labelAr: 'الخليج العربي',
    labelEn: 'Arabian Gulf',
    subDialectsAr: 'الكويتية، البحرانية، القطرية، الإماراتية، العمانية',
    subDialectsEn: 'Kuwaiti, Bahrani, Qatari, Emirati, Omani',
    qafReflex: '[g] · [dʒ] · [q] (Omani)',
    interrogativeSample: 'شنو / شلون / وين / ليش',
    negationPattern: 'ما / مب / مو',
    representativeLexemes: ['شْلُونك', 'وايِد', 'الحِين', 'زِين'],
    estimatedSpeakersMillions: 22,
    atlasLexicalRichness: 79,
    centerLonLat: [54.2, 23.8],
    coordinates: [
      [
        [47.6, 29.9],
        [48.5, 29.2],
        [50.6, 26.3],
        [51.5, 25.3],
        [54.5, 24.5],
        [56.5, 25.8],
        [59.8, 22.4],
        [57.2, 19.0],
        [53.0, 16.8],
        [52.1, 19.0],
        [55.0, 22.7],
        [51.2, 24.1],
        [49.8, 26.2],
        [47.6, 28.5],
        [47.6, 29.9],
      ],
    ],
  },
  {
    code: 'yemen',
    labelAr: 'اليمن',
    labelEn: 'Yemen',
    subDialectsAr: 'الصنعانية، التعزية، العدنية، الحضرمية، التهامية',
    subDialectsEn: 'Sanaʿani, Taʿizzi-Adeni, Hadhrami, Tihami',
    qafReflex: '[g] · [q] (Sanaʿa/Highlands)',
    interrogativeSample: 'أيش / مو / فين / ليش',
    negationPattern: 'ما ... ش / مش',
    representativeLexemes: ['أَيْش', 'ذَحِّين', 'مَلِيح', 'خَيرَات'],
    estimatedSpeakersMillions: 34,
    atlasLexicalRichness: 95,
    centerLonLat: [47.5, 15.2],
    coordinates: [
      [
        [42.8, 16.6],
        [47.0, 17.5],
        [52.2, 19.0],
        [53.0, 16.7],
        [49.5, 14.5],
        [45.0, 12.8],
        [43.3, 12.7],
        [42.8, 15.2],
        [42.8, 16.6],
      ],
    ],
  },
];

export function buildDialectHeatmapData(input: {
  tags: Array<TagDTO & { entryCount: number }>;
  regionalStats: RegionalDbStats[];
  metric: DialectHeatmapMetric;
}): {
  regions: DialectRegionNode[];
  maxHeatValue: number;
  totalAclAttestations: number;
  totalEstimatedSpeakers: number;
} {
  const tagByCode = new Map(input.tags.map((t) => [t.code, t]));
  const statByCode = new Map(input.regionalStats.map((s) => [s.regionCode, s]));

  const preliminary = ARAB_DIALECT_GEO_REGIONS.map((spec) => {
    const tag = tagByCode.get(spec.code);
    const dbStat = statByCode.get(spec.code);
    const aclEntryCount = Math.max(tag?.entryCount ?? 0, dbStat?.entryCount ?? 0);
    const aclFormCount = dbStat?.formCount ?? 0;
    const aclPronunciationCount = dbStat?.pronunciationCount ?? 0;
    const aclTotalAttestations = aclEntryCount + aclFormCount + aclPronunciationCount;
    const heatValue =
      input.metric === 'acl_corpus' ? aclTotalAttestations : spec.atlasLexicalRichness;

    return {
      ...spec,
      aclEntryCount,
      aclFormCount,
      aclPronunciationCount,
      aclTotalAttestations,
      hasAclTag: Boolean(tag),
      heatValue,
      descriptionAr: tag?.descriptionAr ?? spec.subDialectsAr,
      descriptionEn: tag?.descriptionEn ?? spec.subDialectsEn,
    };
  });

  const maxHeatValue = Math.max(1, ...preliminary.map((r) => r.heatValue));

  const regions: DialectRegionNode[] = preliminary.map((r) => ({
    ...r,
    heatNormalized:
      input.metric === 'acl_corpus' && r.heatValue === 0
        ? 0
        : Math.max(0.18, Number((r.heatValue / maxHeatValue).toFixed(3))),
  }));

  return {
    regions,
    maxHeatValue,
    totalAclAttestations: regions.reduce((acc, r) => acc + r.aclTotalAttestations, 0),
    totalEstimatedSpeakers: regions.reduce((acc, r) => acc + r.estimatedSpeakersMillions, 0),
  };
}
