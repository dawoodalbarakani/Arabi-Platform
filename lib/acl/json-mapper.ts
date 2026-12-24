import type { ACLEntryJSONv1, EntryDetailDTO } from './types';

/**
 * Converts an internal EntryDetailDTO into strict upstream ACL-ENTRY v1.0 JSON
 * compatible with schemas/acl-entry.schema.json.
 */
export function toAclEntryJsonV1(entry: EntryDetailDTO): ACLEntryJSONv1 {
  const posList = entry.partOfSpeech.length > 0 ? entry.partOfSpeech : undefined;

  const forms =
    entry.forms.length > 0
      ? entry.forms.map((f) => ({
          id: f.publicId,
          text: f.formText,
          formType: f.formType,
          features: f.features,
          ...(f.registerCode ? { register: [f.registerCode] } : {}),
          ...(f.regionCode ? { region: [f.regionCode] } : {}),
        }))
      : undefined;

  const morphology =
    entry.morphology.length > 0
      ? entry.morphology.map((m) => ({
          analysisType: m.analysisType,
          root: m.rootText ?? null,
          pattern: m.patternText ?? null,
          ...(Object.keys(m.features).length > 0 ? { features: m.features } : {}),
          ...(m.clitics.length > 0 ? { clitics: m.clitics } : {}),
          ...(m.confidence !== null ? { confidence: m.confidence } : {}),
        }))
      : undefined;

  const pronunciations =
    entry.pronunciations.length > 0
      ? entry.pronunciations.map((p) => ({
          system: p.system,
          value: p.value,
          ...(p.varietyCode ? { variety: p.varietyCode } : {}),
          ...(p.regionCode ? { region: p.regionCode } : {}),
          ...(p.confidence !== null ? { confidence: p.confidence } : {}),
        }))
      : undefined;

  const senses = entry.senses.map((s) => {
    const arDef = s.definitions.find((d) => d.languageCode === 'ar');
    const enDef = s.definitions.find((d) => d.languageCode === 'en');
    const definition: { ar?: string; en?: string } = {};
    if (arDef?.definitionText) definition.ar = arDef.definitionText;
    if (enDef?.definitionText) definition.en = enDef.definitionText;
    if (!definition.ar && !definition.en && s.definitions[0]) {
      definition.ar = s.definitions[0].definitionText;
    }

    const usageNote = arDef?.usageNote ? { ar: arDef.usageNote } : undefined;
    const domains = s.tags.filter((t) => t.vocabulary === 'domain').map((t) => t.code);
    const registers = s.tags.filter((t) => t.vocabulary === 'register').map((t) => t.code);
    const periods = s.tags.filter((t) => t.vocabulary === 'period').map((t) => t.code);
    const regions = s.tags.filter((t) => t.vocabulary === 'region').map((t) => t.code);

    const examples =
      s.examples.length > 0
        ? s.examples.map((ex) => ({
            text: ex.text,
            ...(ex.translation ? { translation: ex.translation } : {}),
            exampleType: ex.exampleType,
            ...(ex.note ? { note: ex.note } : {}),
          }))
        : undefined;

    const attestationIds = s.attestations.map((a) => a.publicId);

    return {
      id: s.publicId,
      ...(s.label ? { label: s.label } : {}),
      definition,
      ...(usageNote ? { usageNote } : {}),
      ...(s.partOfSpeech ? { partOfSpeech: s.partOfSpeech } : {}),
      ...(domains.length > 0 ? { domains } : {}),
      ...(registers.length > 0 ? { registers } : {}),
      ...(periods.length > 0 ? { periods } : {}),
      ...(regions.length > 0 ? { regions } : {}),
      ...(examples ? { examples } : {}),
      ...(attestationIds.length > 0 ? { attestationIds } : {}),
      status: s.status,
    };
  });

  const etymologies =
    entry.etymologies.length > 0
      ? entry.etymologies.map((et) => ({
          classification: et.classification,
          ...(et.explanation ? { explanation: et.explanation } : {}),
          ...(et.sourceLanguage ? { sourceLanguage: et.sourceLanguage } : {}),
          ...(et.sourceForm ? { sourceForm: et.sourceForm } : {}),
          certainty: et.certaintyCode,
          ...(et.sourceIds.length > 0 ? { sourceIds: et.sourceIds } : {}),
          ...(et.competingHypotheses.length > 0
            ? { competingHypotheses: et.competingHypotheses }
            : {}),
        }))
      : undefined;

  const relations =
    entry.relations.length > 0
      ? entry.relations
          .filter((r) => Boolean(r.targetEntryPublicId))
          .map((r) => ({
            type: r.relationType,
            targetType: 'entry' as const,
            targetId: r.targetEntryPublicId!,
            direction: r.direction,
            ...(r.note ? { note: r.note } : {}),
            ...(r.confidence !== null ? { confidence: r.confidence } : {}),
          }))
      : undefined;

  const history =
    entry.events.length > 0
      ? entry.events.map((ev) => ({
          status: ev.toStatus ?? ev.eventType,
          at: ev.eventAt.includes('T')
            ? ev.eventAt
            : `${ev.eventAt.replace(' ', 'T')}Z`,
          ...(ev.actorName ? { actor: ev.actorName } : {}),
          ...(ev.note ? { reason: ev.note } : {}),
        }))
      : [
          {
            status: entry.editorialStatus,
            at: entry.createdAt.includes('T')
              ? entry.createdAt
              : `${entry.createdAt.replace(' ', 'T')}Z`,
          },
        ];

  const createdIso = entry.createdAt.includes('T')
    ? entry.createdAt
    : `${entry.createdAt.replace(' ', 'T')}Z`;
  const updatedIso = entry.updatedAt.includes('T')
    ? entry.updatedAt
    : `${entry.updatedAt.replace(' ', 'T')}Z`;

  return {
    id: entry.publicId,
    schemaVersion: '1.0',
    entryType: entry.entryType,
    lemma: {
      text: entry.lemma.textOriginal,
      normalizedSearchKey: entry.lemma.searchKey,
      language: 'ar',
      script: 'Arab',
      displayDiacritics: entry.lemma.displayDiacritics,
      ...(entry.lemma.transliteration ? { transliteration: entry.lemma.transliteration } : {}),
    },
    ...(forms ? { forms } : {}),
    ...(posList ? { partOfSpeech: posList } : {}),
    ...(morphology ? { morphology } : {}),
    ...(pronunciations ? { pronunciations } : {}),
    senses,
    ...(etymologies ? { etymologies } : {}),
    ...(relations && relations.length > 0 ? { relations } : {}),
    editorial: {
      status: entry.editorialStatus,
      ...(entry.createdBy ? { createdBy: entry.createdBy } : {}),
      ...(entry.approvedBy ? { approvedBy: entry.approvedBy } : {}),
      history,
    },
    metadata: {
      createdAt: createdIso,
      updatedAt: updatedIso,
      sourceIds: entry.sources.map((s) => s.publicId),
      language: 'ar',
      revision: entry.versionNo,
    },
  };
}
