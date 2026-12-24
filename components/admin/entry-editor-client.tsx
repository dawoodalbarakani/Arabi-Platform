'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Circle,
  Columns2,
  Download,
  ExternalLink,
  Link2,
  Plus,
  Save,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import { useApp } from '@/components/providers/app-providers';
import { AuthGate } from './auth-gate';
import { PeerReviewPanel } from './peer-review-panel';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input, Textarea } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { buildArabicSearchKeys } from '@/lib/arabic/normalize';
import {
  CERTAINTY_LABELS,
  EDITORIAL_STATUS_LABELS,
  ENTRY_TYPE_LABELS,
  ETYMOLOGY_LABELS,
  FORM_TYPE_LABELS,
  POS_LABELS,
  RELATION_LABELS,
} from '@/lib/acl/constants';
import { evaluateEntryCompleteness, type QaTabTarget } from '@/lib/acl/qa-completeness';
import { ALLOWED_TRANSITIONS } from '@/lib/acl/workflow';
import type {
  CertaintyCode,
  EditorialStatus,
  EntryDetailDTO,
  EntryType,
  EtymologyClassification,
  FormType,
  PronunciationSystem,
  RelationDirection,
  RelationType,
  SourceDTO,
} from '@/lib/acl/types';

interface ExampleDraft {
  text: string;
  translation: string;
  exampleType: 'editorial' | 'attested';
}

interface AttestationDraft {
  sourceId: string;
  originalText: string;
  locator: string;
  quotationContext: string;
  attestationType: 'textual' | 'spoken' | 'lexicographic' | 'corpus' | 'editorial_example';
  dateNote: string;
}

interface SenseDraft {
  label: string;
  definitionAr: string;
  definitionEn: string;
  usageNote: string;
  domains: string;
  registers: string;
  regions: string;
  periods: string;
  examples: ExampleDraft[];
  attestations: AttestationDraft[];
}

interface FormDraft {
  formText: string;
  formType: FormType;
  regionCode: string;
  registerCode: string;
}

interface PronunciationDraft {
  system: PronunciationSystem;
  value: string;
  varietyCode: string;
  regionCode: string;
}

interface RelationDraft {
  id?: string;
  targetEntryId: string;
  targetPublicId: string;
  targetLemma: string;
  relationType: RelationType;
  direction: RelationDirection;
  confidence: number;
  note: string;
}

function EntryEditorInner({
  initialEntry,
  allSources,
}: {
  initialEntry: EntryDetailDTO | null;
  allSources: SourceDTO[];
}) {
  const { apiFetch, locale } = useApp();
  const isAr = locale === 'ar';
  const router = useRouter();
  const isNew = !initialEntry;

  const [activeTab, setActiveTab] = useState<QaTabTarget | 'workflow' | 'peer_review'>('general');
  const [entryState, setEntryState] = useState<EntryDetailDTO | null>(initialEntry);
  const [lemmaText, setLemmaText] = useState(initialEntry?.lemma.textOriginal ?? '');
  const [entryType, setEntryType] = useState<EntryType>(initialEntry?.entryType ?? 'word');
  const [transliteration, setTransliteration] = useState(initialEntry?.lemma.transliteration ?? '');
  const [partOfSpeechList, setPartOfSpeechList] = useState<string[]>(
    initialEntry?.partOfSpeech?.length ? initialEntry.partOfSpeech : ['noun']
  );
  const [rootText, setRootText] = useState(initialEntry?.roots[0]?.rootText ?? '');
  const [rootCertainty, setRootCertainty] = useState<CertaintyCode>(
    initialEntry?.roots[0]?.certaintyCode ?? 'E2'
  );
  const [patternText, setPatternText] = useState(
    initialEntry?.morphology.find((m) => m.patternText)?.patternText ?? ''
  );

  const [pronunciations, setPronunciations] = useState<PronunciationDraft[]>(
    initialEntry && initialEntry.pronunciations.length > 0
      ? initialEntry.pronunciations.map((p) => ({
          system: p.system,
          value: p.value,
          varietyCode: p.varietyCode ?? '',
          regionCode: p.regionCode ?? '',
        }))
      : [
          {
            system: 'IPA',
            value: '',
            varietyCode: isAr ? 'الفصحى المعاصرة' : 'Modern Standard Arabic',
            regionCode: '',
          },
        ]
  );

  const [senses, setSenses] = useState<SenseDraft[]>(
    initialEntry && initialEntry.senses.length > 0
      ? initialEntry.senses.map((s) => ({
          label: s.label ?? '',
          definitionAr: s.definitions.find((d) => d.languageCode === 'ar')?.definitionText ?? '',
          definitionEn: s.definitions.find((d) => d.languageCode === 'en')?.definitionText ?? '',
          usageNote: s.definitions.find((d) => d.languageCode === 'ar')?.usageNote ?? '',
          domains: s.tags.filter((t) => t.vocabulary === 'domain').map((t) => t.code).join(', '),
          registers: s.tags.filter((t) => t.vocabulary === 'register').map((t) => t.code).join(', '),
          regions: s.tags.filter((t) => t.vocabulary === 'region').map((t) => t.code).join(', '),
          periods: s.tags.filter((t) => t.vocabulary === 'period').map((t) => t.code).join(', '),
          examples:
            s.examples.length > 0
              ? s.examples.map((ex) => ({
                  text: ex.text,
                  translation: ex.translation ?? '',
                  exampleType: ex.exampleType,
                }))
              : [],
          attestations: s.attestations.map((att) => ({
            sourceId: att.sourceId,
            originalText: att.originalText,
            locator: att.locator ?? '',
            quotationContext: att.quotationContext ?? '',
            attestationType: att.attestationType,
            dateNote: att.dateNote ?? '',
          })),
        }))
      : [
          {
            label: '',
            definitionAr: '',
            definitionEn: '',
            usageNote: '',
            domains: 'language',
            registers: 'standard',
            regions: '',
            periods: '',
            examples: [],
            attestations: [],
          },
        ]
  );

  const [forms, setForms] = useState<FormDraft[]>(
    initialEntry?.forms.map((f) => ({
      formText: f.formText,
      formType: f.formType,
      regionCode: f.regionCode ?? '',
      registerCode: f.registerCode ?? '',
    })) ?? []
  );

  const [etyClass, setEtyClass] = useState<EtymologyClassification>(
    initialEntry?.etymologies[0]?.classification ?? 'inherited_arabic'
  );
  const [etyCertainty, setEtyCertainty] = useState<CertaintyCode>(
    initialEntry?.etymologies[0]?.certaintyCode ?? 'E3'
  );
  const [etyExplanation, setEtyExplanation] = useState(
    initialEntry?.etymologies[0]?.explanation ?? ''
  );
  const [etySourceLang, setEtySourceLang] = useState(
    initialEntry?.etymologies[0]?.sourceLanguage ?? ''
  );
  const [etySourceForm, setEtySourceForm] = useState(
    initialEntry?.etymologies[0]?.sourceForm ?? ''
  );
  const [etyCompeting, setEtyCompeting] = useState(
    (initialEntry?.etymologies[0]?.competingHypotheses ?? []).join('\n')
  );

  const [selectedSourceIds, setSelectedSourceIds] = useState<string[]>(
    initialEntry?.sources.map((s) => s.publicId) ?? []
  );

  const mapOutgoingRelations = (entry: EntryDetailDTO | null): RelationDraft[] =>
    (entry?.relations ?? [])
      .filter((r) => r.sourceEntryId === entry?.id && r.targetEntryId)
      .map((r) => ({
        id: r.id,
        targetEntryId: r.targetEntryId!,
        targetPublicId: r.targetEntryPublicId ?? r.targetEntryId!,
        targetLemma: r.targetLemma ?? r.targetEntryPublicId ?? '',
        relationType: r.relationType,
        direction: r.direction,
        confidence: r.confidence ?? 0.9,
        note: r.note ?? '',
      }));

  const [outgoingRelations, setOutgoingRelations] = useState<RelationDraft[]>(() =>
    mapOutgoingRelations(initialEntry)
  );
  const incomingRelations = useMemo(
    () =>
      (entryState?.relations ?? []).filter(
        (r) => r.targetEntryId === entryState?.id && r.sourceEntryId !== entryState?.id
      ),
    [entryState]
  );

  // Relation picker state
  const [relQuery, setRelQuery] = useState('');
  const [relSuggestions, setRelSuggestions] = useState<
    Array<{ publicId: string; lemmaText: string; roots: string[] }>
  >([]);
  const [selectedTarget, setSelectedTarget] = useState<{
    publicId: string;
    lemmaText: string;
  } | null>(null);
  const [relType, setRelType] = useState<RelationType>('synonym');
  const [relNote, setRelNote] = useState('');
  const [relBusy, setRelBusy] = useState(false);

  const [saving, setSaving] = useState(false);
  const [transitionReason, setTransitionReason] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiDraft, setAiDraft] = useState<{
    model: string;
    data: {
      suggestedRoot: string | null;
      suggestedPattern: string | null;
      draftDefinitionsAr: string[];
      draftDefinitionEn: string;
      potentialSemanticRelations: string[];
      scientificCaveatAr: string;
    };
  } | null>(null);

  useEffect(() => {
    const trimmed = relQuery.trim();
    if (!trimmed) return;
    let active = true;
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/v1/search/suggestions?q=${encodeURIComponent(trimmed)}`);
        const data = (await res.json()) as {
          suggestions?: Array<{ publicId: string; lemmaText: string; roots: string[] }>;
        };
        if (active) {
          setRelSuggestions(
            (data.suggestions ?? []).filter((s) => s.publicId !== entryState?.publicId)
          );
        }
      } catch {
        if (active) setRelSuggestions([]);
      }
    }, 180);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [relQuery, entryState?.publicId]);

  const liveKeys = useMemo(() => buildArabicSearchKeys(lemmaText || ''), [lemmaText]);

  const qaReport = useMemo(
    () =>
      evaluateEntryCompleteness({
        lemmaText,
        transliteration,
        partOfSpeech: partOfSpeechList,
        rootText,
        rootCertainty: rootText.trim() ? rootCertainty : null,
        patternText,
        pronunciationCount: pronunciations.filter((p) => p.value.trim()).length,
        formCount: forms.filter((f) => f.formText.trim()).length,
        senses: senses.map((s) => ({
          definitionAr: s.definitionAr,
          definitionEn: s.definitionEn,
          usageNote: s.usageNote,
          exampleCount: s.examples.filter((ex) => ex.text.trim()).length,
          attestationCount: s.attestations.filter((a) => a.originalText.trim() && a.sourceId).length,
          domainCount: s.domains.split(',').map((x) => x.trim()).filter(Boolean).length,
        })),
        etymology: {
          classification: etyClass,
          certaintyCode: etyCertainty,
          explanation: etyExplanation,
        },
        sourceCount: selectedSourceIds.length,
        relationCount: outgoingRelations.length + incomingRelations.length,
      }),
    [
      lemmaText,
      transliteration,
      partOfSpeechList,
      rootText,
      rootCertainty,
      patternText,
      pronunciations,
      forms,
      senses,
      etyClass,
      etyCertainty,
      etyExplanation,
      selectedSourceIds.length,
      outgoingRelations.length,
      incomingRelations.length,
    ]
  );

  const togglePos = (posCode: string) => {
    setPartOfSpeechList((prev) => {
      if (prev.includes(posCode)) {
        return prev.length > 1 ? prev.filter((p) => p !== posCode) : prev;
      }
      return [...prev, posCode];
    });
  };

  const handleSave = async () => {
    if (!lemmaText.trim()) {
      toast.error(
        isAr ? 'يرجى إدخال اللفظ المعجمي الأصلي.' : 'Please enter the original headword.'
      );
      setActiveTab('general');
      return;
    }
    const validSenses = senses.filter((s) => s.definitionAr.trim().length > 0);
    if (validSenses.length === 0) {
      toast.error(
        isAr ? 'يجب إضافة تعريف عربي واحد على الأقل.' : 'At least one Arabic definition is required.'
      );
      setActiveTab('senses');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        entryType,
        lemmaText: lemmaText.trim(),
        displayDiacritics: true,
        transliteration: transliteration.trim() || null,
        partOfSpeech: partOfSpeechList.length > 0 ? partOfSpeechList : ['noun'],
        rootText: rootText.trim() || null,
        rootCertainty: rootText.trim() ? rootCertainty : null,
        patternText: patternText.trim() || null,
        pronunciations: pronunciations
          .filter((p) => p.value.trim())
          .map((p) => ({
            system: p.system,
            value: p.value.trim(),
            varietyCode: p.varietyCode.trim() || null,
            regionCode: p.regionCode.trim() || null,
          })),
        forms: forms
          .filter((f) => f.formText.trim())
          .map((f) => ({
            formText: f.formText.trim(),
            formType: f.formType,
            regionCode: f.regionCode.trim() || null,
            registerCode: f.registerCode.trim() || null,
          })),
        senses: validSenses.map((s) => ({
          label: s.label.trim() || null,
          partOfSpeech: partOfSpeechList[0] ?? 'noun',
          definitionAr: s.definitionAr.trim(),
          definitionEn: s.definitionEn.trim() || null,
          usageNote: s.usageNote.trim() || null,
          domains: s.domains.split(',').map((x) => x.trim()).filter(Boolean),
          registers: s.registers.split(',').map((x) => x.trim()).filter(Boolean),
          regions: s.regions.split(',').map((x) => x.trim()).filter(Boolean),
          periods: s.periods.split(',').map((x) => x.trim()).filter(Boolean),
          examples: s.examples
            .filter((ex) => ex.text.trim())
            .map((ex) => ({
              text: ex.text.trim(),
              translation: ex.translation.trim() || null,
              exampleType: ex.exampleType,
            })),
          attestations: s.attestations
            .filter((att) => att.originalText.trim() && att.sourceId)
            .map((att) => ({
              sourceId: att.sourceId,
              originalText: att.originalText.trim(),
              locator: att.locator.trim() || null,
              quotationContext: att.quotationContext.trim() || null,
              attestationType: att.attestationType,
              dateNote: att.dateNote.trim() || null,
            })),
        })),
        etymology: {
          classification: etyClass,
          certaintyCode: etyCertainty,
          explanation: etyExplanation.trim() || null,
          sourceLanguage: etySourceLang.trim() || null,
          sourceForm: etySourceForm.trim() || null,
          competingHypotheses: etyCompeting
            .split('\n')
            .map((l) => l.trim())
            .filter(Boolean),
        },
        relations: outgoingRelations.map((r) => ({
          targetEntryId: r.targetPublicId || r.targetEntryId,
          relationType: r.relationType,
          direction: r.direction,
          confidence: r.confidence,
          note: r.note.trim() || null,
        })),
        sourceIds: selectedSourceIds,
      };

      const url = entryState
        ? `/api/v1/entries/${encodeURIComponent(entryState.publicId)}`
        : '/api/v1/entries';
      const method = entryState ? 'PUT' : 'POST';

      const res = await apiFetch(url, {
        method,
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { entry?: EntryDetailDTO; error?: string };
      if (!res.ok || !data.entry) {
        toast.error(data.error ?? (isAr ? 'تعذّر حفظ المدخل.' : 'Could not save entry.'));
        return;
      }

      setEntryState(data.entry);
      setOutgoingRelations(mapOutgoingRelations(data.entry));
      toast.success(
        isNew
          ? isAr
            ? `تم إنشاء المدخل ${data.entry.publicId} كمسودة.`
            : `Created draft entry ${data.entry.publicId}.`
          : isAr
            ? `تم حفظ التحديثات (الإصدار ${data.entry.versionNo}).`
            : `Saved revision v${data.entry.versionNo}.`
      );
      if (isNew) {
        router.replace(`/admin/entries/${encodeURIComponent(data.entry.publicId)}`);
      }
    } catch {
      toast.error(isAr ? 'تعذّر الاتصال بالخادم.' : 'Could not reach the server.');
    } finally {
      setSaving(false);
    }
  };

  const handleAddRelation = async () => {
    if (!selectedTarget) {
      toast.error(isAr ? 'اختر المدخل الهدف من القائمة.' : 'Select a target entry first.');
      return;
    }
    const alreadyExists = outgoingRelations.some(
      (r) =>
        (r.targetPublicId === selectedTarget.publicId || r.targetEntryId === selectedTarget.publicId) &&
        r.relationType === relType
    );
    if (alreadyExists) {
      toast.error(isAr ? 'هذه العلاقة مضافة بالفعل.' : 'This relation is already added.');
      return;
    }

    if (entryState) {
      setRelBusy(true);
      try {
        const res = await apiFetch('/api/v1/relations', {
          method: 'POST',
          body: JSON.stringify({
            sourceEntryId: entryState.publicId,
            targetEntryId: selectedTarget.publicId,
            relationType: relType,
            direction: 'outgoing',
            confidence: 0.9,
            note: relNote.trim() || undefined,
          }),
        });
        const data = (await res.json()) as { relation?: { id: string }; error?: string };
        if (!res.ok || !data.relation) {
          toast.error(data.error ?? (isAr ? 'تعذّر ربط العلاقة.' : 'Could not create relation.'));
          return;
        }
        const detailRes = await apiFetch(`/api/v1/entries/${encodeURIComponent(entryState.publicId)}`);
        if (detailRes.ok) {
          const detailData = (await detailRes.json()) as { entry: EntryDetailDTO };
          setEntryState(detailData.entry);
          setOutgoingRelations(mapOutgoingRelations(detailData.entry));
        }
        toast.success(isAr ? 'تم ربط العلاقة الدلالية.' : 'Linked semantic relation.');
      } finally {
        setRelBusy(false);
      }
    } else {
      setOutgoingRelations((prev) => [
        ...prev,
        {
          targetEntryId: selectedTarget.publicId,
          targetPublicId: selectedTarget.publicId,
          targetLemma: selectedTarget.lemmaText,
          relationType: relType,
          direction: 'outgoing',
          confidence: 0.9,
          note: relNote.trim(),
        },
      ]);
      toast.success(isAr ? 'أُضيفت العلاقة للمسودة (تُحفظ مع المدخل).' : 'Added to draft relations.');
    }

    setSelectedTarget(null);
    setRelQuery('');
    setRelNote('');
    setRelSuggestions([]);
  };

  const handleRemoveRelation = async (rel: RelationDraft, idx: number) => {
    if (entryState && rel.id) {
      setRelBusy(true);
      try {
        const res = await apiFetch(`/api/v1/relations/${encodeURIComponent(rel.id)}`, {
          method: 'DELETE',
        });
        if (!res.ok) {
          const data = (await res.json()) as { error?: string };
          toast.error(data.error ?? (isAr ? 'تعذّر حذف العلاقة.' : 'Failed to remove relation.'));
          return;
        }
        const detailRes = await apiFetch(`/api/v1/entries/${encodeURIComponent(entryState.publicId)}`);
        if (detailRes.ok) {
          const detailData = (await detailRes.json()) as { entry: EntryDetailDTO };
          setEntryState(detailData.entry);
          setOutgoingRelations(mapOutgoingRelations(detailData.entry));
        }
        toast.success(isAr ? 'حُذفت العلاقة.' : 'Relation removed.');
      } finally {
        setRelBusy(false);
      }
      return;
    }
    setOutgoingRelations((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleTransition = async (toStatus: EditorialStatus) => {
    if (!entryState) return;
    if ((toStatus === 'under_review' || toStatus === 'approved' || toStatus === 'published') && !qaReport.readyForReview) {
      toast.error(
        isAr
          ? `يجب استيفاء المعايير الإلزامية أولاً (${qaReport.requiredPassed}/${qaReport.requiredTotal}).`
          : `Complete required ACL checks first (${qaReport.requiredPassed}/${qaReport.requiredTotal}).`
      );
      return;
    }
    const res = await apiFetch('/api/v1/editorial/transition', {
      method: 'POST',
      body: JSON.stringify({
        entryId: entryState.publicId,
        toStatus,
        reason: transitionReason.trim() || undefined,
      }),
    });
    const data = (await res.json()) as { entry?: EntryDetailDTO; error?: string };
    if (!res.ok || !data.entry) {
      toast.error(data.error ?? (isAr ? 'تعذّر تنفيذ الانتقال.' : 'Status transition failed.'));
      return;
    }
    setEntryState(data.entry);
    setTransitionReason('');
    toast.success(
      isAr
        ? `انتقلت الحالة إلى: ${EDITORIAL_STATUS_LABELS[toStatus]?.ar ?? toStatus}`
        : `Status transitioned to: ${EDITORIAL_STATUS_LABELS[toStatus]?.en ?? toStatus}`
    );
  };

  const handleAiSuggest = async () => {
    if (!lemmaText.trim()) {
      toast.error(isAr ? 'أدخل اللفظ المعجمي أولاً.' : 'Enter a headword first.');
      return;
    }
    setAiLoading(true);
    try {
      const res = await apiFetch('/api/v1/ai/suggest', {
        method: 'POST',
        body: JSON.stringify({
          lemmaText: lemmaText.trim(),
          entryId: entryState?.id ?? null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error ?? (isAr ? 'تعذّر توليد المقترح.' : 'Could not generate suggestion.'));
        return;
      }
      setAiDraft(data);
      toast.success(
        isAr
          ? 'تم توليد مسودة مقترح آلي للمراجعة البشرية.'
          : 'Generated AI draft suggestion for human review.'
      );
    } catch {
      toast.error(isAr ? 'تعذّر الاتصال بخدمة المساعد البحثي.' : 'Could not contact assistant endpoint.');
    } finally {
      setAiLoading(false);
    }
  };

  const handleApplyAiDraft = () => {
    if (!aiDraft) return;
    if (aiDraft.data.suggestedRoot && !rootText.trim()) {
      setRootText(aiDraft.data.suggestedRoot);
    }
    if (aiDraft.data.suggestedPattern && !patternText.trim()) {
      setPatternText(aiDraft.data.suggestedPattern);
    }
    const firstDefAr = aiDraft.data.draftDefinitionsAr[0] ?? '';
    const defEn = aiDraft.data.draftDefinitionEn ?? '';
    setSenses((prev) => {
      if (prev.length === 0) {
        return [
          {
            label: '',
            definitionAr: firstDefAr,
            definitionEn: defEn,
            usageNote: '',
            domains: 'language',
            registers: 'standard',
            regions: '',
            periods: '',
            examples: [],
            attestations: [],
          },
        ];
      }
      const first = prev[0];
      const next = [...prev];
      next[0] = {
        ...first,
        definitionAr: first.definitionAr.trim() ? first.definitionAr : firstDefAr,
        definitionEn: first.definitionEn.trim() ? first.definitionEn : defEn,
      };
      return next;
    });
    toast.success(
      isAr
        ? 'تم تعبئة الحقول الفارغة من المسودة — يرجى المراجعة قبل الحفظ.'
        : 'Populated empty fields from draft — review carefully before saving.'
    );
  };

  const allowedNext = entryState ? ALLOWED_TRANSITIONS[entryState.editorialStatus] ?? [] : [];

  const tierLabel =
    qaReport.tier === 'publication_grade'
      ? isAr ? 'مستوفٍ لمعايير النشر العلمي' : 'Publication Grade'
      : qaReport.tier === 'review_ready'
        ? isAr ? 'جاهز للمراجعة التحريرية' : 'Ready for Review'
        : isAr ? 'ناقص المتطلبات الإلزامية' : 'Incomplete Required Fields';

  return (
    <div className="mx-auto max-w-6xl px-3 py-4 pb-24 sm:px-6 sm:py-6 lg:px-8 sm:pb-10 space-y-4">
      {/* Compact Workbench Header */}
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-border pb-3">
        <div className="space-y-1 min-w-0">
          <Link
            href="/admin"
            className="inline-flex min-h-[34px] items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground w-fit"
          >
            <ArrowRight className="h-3.5 w-3.5 rtl:rotate-0 ltr:rotate-180" />
            <span>{isAr ? 'العودة إلى لوحة التحرير' : 'Back to Editorial Console'}</span>
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-arabic-display text-2xl sm:text-3xl font-bold leading-snug text-foreground">
              {entryState
                ? entryState.lemma.textOriginal
                : isAr
                  ? 'محرر مدخل معجمي جديد'
                  : 'New Lexical Entry'}
            </h1>
            {entryState && (
              <Badge variant="outline" className="font-mono text-[10px] tabular-nums">
                {entryState.publicId} · v{entryState.versionNo}
              </Badge>
            )}
          </div>
          {entryState && (
            <p className="text-xs text-muted-foreground">
              {EDITORIAL_STATUS_LABELS[entryState.editorialStatus]?.[locale]}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 shrink-0">
          {entryState && (
            <>
              <Button asChild variant="outline" size="sm" className="h-9 sm:h-8 text-xs">
                <Link href={`/entry/${encodeURIComponent(entryState.publicId)}`}>
                  <ExternalLink className="h-3.5 w-3.5" />
                  <span>{isAr ? 'عرض' : 'View'}</span>
                </Link>
              </Button>
              <Button asChild variant="outline" size="sm" className="h-9 sm:h-8 text-xs">
                <Link
                  href={`/compare?ids=${encodeURIComponent(
                    `${entryState.publicId},${entryState.publicId === 'ACL-LEX-000012' ? 'ACL-LEX-000001' : 'ACL-LEX-000012'}`
                  )}`}
                >
                  <Columns2 className="h-3.5 w-3.5" />
                  <span>{isAr ? 'مقارنة' : 'Compare'}</span>
                </Link>
              </Button>
              <Button asChild variant="outline" size="sm" className="h-9 sm:h-8 text-xs">
                <a href={`/api/v1/export/json?id=${encodeURIComponent(entryState.publicId)}`}>
                  <Download className="h-3.5 w-3.5" />
                  <span>JSON</span>
                </a>
              </Button>
            </>
          )}
          <Button
            onClick={handleSave}
            disabled={saving}
            size="sm"
            className="hidden sm:inline-flex h-8 text-xs"
          >
            <Save className="h-3.5 w-3.5" />
            <span>
              {saving
                ? isAr ? 'جارٍ الحفظ...' : 'Saving...'
                : isAr ? 'حفظ المسودة' : 'Save Draft'}
            </span>
          </Button>
        </div>
      </header>

      {/* Auditable ACL v1.0 Completeness & QA Bar */}
      <section
        aria-label={isAr ? 'فحص جودة المعيار' : 'ACL Completeness QA'}
        className="rounded-lg border border-border/90 bg-card p-3.5 sm:p-4 space-y-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="space-y-0.5">
            <p className="text-xs font-semibold text-foreground">
              {isAr ? 'مقياس استيفاء معيار ACL v1.0' : 'ACL v1.0 Editorial Completeness'}
              {' · '}
              <span className={qaReport.readyForReview ? 'text-primary' : 'text-bronze'}>
                {tierLabel}
              </span>
            </p>
            <p className="text-[11px] text-muted-foreground">
              {isAr
                ? `الشروط الإلزامية: ${qaReport.requiredPassed} من ${qaReport.requiredTotal} · انقر على أي بند ناقص للانتقال إلى تبويبه.`
                : `Required checks: ${qaReport.requiredPassed} / ${qaReport.requiredTotal} · Click any item to jump to its tab.`}
            </p>
          </div>
          <div className="text-end">
            <span dir="ltr" className="font-mono text-2xl font-bold tabular-nums text-foreground">
              {qaReport.score}%
            </span>
          </div>
        </div>

        <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
          <div
            className={`h-full transition-all duration-300 ${
              qaReport.tier === 'publication_grade'
                ? 'bg-primary'
                : qaReport.tier === 'review_ready'
                  ? 'bg-bronze'
                  : 'bg-muted-foreground/60'
            }`}
            style={{ width: `${qaReport.score}%` }}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-1.5">
          {qaReport.checks.map((chk) => (
            <button
              key={chk.id}
              type="button"
              onClick={() => setActiveTab(chk.tabTarget)}
              title={isAr ? chk.hintAr : chk.hintEn}
              className={`flex items-start gap-2 rounded-md border px-2.5 py-2 text-start text-[11px] transition-colors ${
                chk.passed
                  ? 'border-border/60 bg-muted/20 text-muted-foreground hover:bg-muted/40'
                  : chk.severity === 'required'
                    ? 'border-bronze/50 bg-bronze/5 text-foreground hover:bg-bronze/10'
                    : 'border-border bg-background text-foreground hover:bg-muted/40'
              }`}
            >
              {chk.passed ? (
                <CheckCircle2 className="h-3.5 w-3.5 text-primary shrink-0 mt-0.5" />
              ) : (
                <Circle
                  className={`h-3.5 w-3.5 shrink-0 mt-0.5 ${
                    chk.severity === 'required' ? 'text-bronze' : 'text-muted-foreground/60'
                  }`}
                />
              )}
              <span className="leading-snug">
                {isAr ? chk.labelAr : chk.labelEn}
                {!chk.passed && chk.severity === 'required' && (
                  <span className="text-bronze"> *</span>
                )}
              </span>
            </button>
          ))}
        </div>
      </section>

      <Tabs
        value={activeTab}
        onValueChange={(v) => setActiveTab(v as QaTabTarget | 'workflow' | 'peer_review')}
        className="space-y-3"
      >
        {/* Mobile-first horizontal snap TabsList */}
        <TabsList className="w-full justify-start overflow-x-auto no-scrollbar snap-x snap-mandatory touch-pan-x h-auto p-1 flex-nowrap">
          <TabsTrigger value="general" className="snap-start whitespace-nowrap text-xs min-h-[38px] px-3">
            {isAr ? '1. الأساسية' : '1. Core'}
          </TabsTrigger>
          <TabsTrigger value="morph" className="snap-start whitespace-nowrap text-xs min-h-[38px] px-3">
            {isAr ? '2. الجذر والنطق' : '2. Morph & IPA'}
          </TabsTrigger>
          <TabsTrigger value="senses" className="snap-start whitespace-nowrap text-xs min-h-[38px] px-3">
            {isAr ? `3. المعاني والشواهد (${senses.length})` : `3. Senses & Citations (${senses.length})`}
          </TabsTrigger>
          <TabsTrigger value="forms" className="snap-start whitespace-nowrap text-xs min-h-[38px] px-3">
            {isAr ? `4. الصيغ (${forms.length})` : `4. Forms (${forms.length})`}
          </TabsTrigger>
          <TabsTrigger value="etymology" className="snap-start whitespace-nowrap text-xs min-h-[38px] px-3">
            {isAr ? '5. التأصيل' : '5. Etymology'}
          </TabsTrigger>
          <TabsTrigger value="relations" className="snap-start whitespace-nowrap text-xs min-h-[38px] px-3">
            {isAr
              ? `6. العلاقات (${outgoingRelations.length + incomingRelations.length})`
              : `6. Relations (${outgoingRelations.length + incomingRelations.length})`}
          </TabsTrigger>
          <TabsTrigger value="sources" className="snap-start whitespace-nowrap text-xs min-h-[38px] px-3">
            {isAr ? `7. المصادر (${selectedSourceIds.length})` : `7. Sources (${selectedSourceIds.length})`}
          </TabsTrigger>
          {entryState && (
            <TabsTrigger value="workflow" className="snap-start whitespace-nowrap text-xs min-h-[38px] px-3">
              {isAr ? '8. سير العمل' : '8. Workflow'}
            </TabsTrigger>
          )}
          {entryState && (
            <TabsTrigger value="peer_review" className="snap-start whitespace-nowrap text-xs min-h-[38px] px-3">
              {isAr ? '9. مراجعة الأقران والتحكيم' : '9. Peer Review & Audit'}
            </TabsTrigger>
          )}
        </TabsList>

        {/* Tab 1: Core */}
        <TabsContent value="general" className="rounded-lg border border-border bg-card p-3.5 sm:p-5 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            <div className="space-y-1.5">
              <Label className="text-xs">
                {isAr ? 'اللفظ المعجمي الأصلي (بالتشكيل كما ورد)' : 'Original Headword (Vocalized)'}
              </Label>
              <Input
                value={lemmaText}
                onChange={(e) => setLemmaText(e.target.value)}
                placeholder={isAr ? 'مثال: كِتاب' : 'e.g. كِتاب'}
                className="font-arabic-display text-2xl h-12"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">
                {isAr ? 'النقل الحرفي (اختياري)' : 'Transliteration (optional)'}
              </Label>
              <Input
                dir="ltr"
                value={transliteration}
                onChange={(e) => setTransliteration(e.target.value)}
                placeholder="kitāb"
                className="h-12 font-mono text-sm"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">{isAr ? 'نوع المدخل المعجمي' : 'Entry Type'}</Label>
              <Select value={entryType} onValueChange={(v) => setEntryType(v as EntryType)}>
                <SelectTrigger className="h-10"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {Object.entries(ENTRY_TYPE_LABELS).map(([k, v]) => (
                    <SelectItem key={k} value={k}>{v[locale]}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">
                {isAr ? 'الأقسام الكلامية (يمكن اختيار أكثر من قسم)' : 'Parts of Speech (multi-select)'}
              </Label>
              <div className="flex flex-wrap gap-1.5 rounded-md border border-border p-2 bg-background">
                {Object.entries(POS_LABELS)
                  .filter(([k]) => k !== 'proper_noun')
                  .map(([k, v]) => {
                    const active = partOfSpeechList.includes(k);
                    return (
                      <button
                        key={k}
                        type="button"
                        onClick={() => togglePos(k)}
                        className={`px-2.5 py-1 text-xs rounded-sm border transition-colors ${
                          active
                            ? 'border-primary bg-primary text-primary-foreground font-medium'
                            : 'border-border/80 bg-card text-muted-foreground hover:text-foreground'
                        }`}
                      >
                        {v[locale]}
                      </button>
                    );
                  })}
              </div>
            </div>
          </div>

          <div className="rounded-md border border-border/80 bg-muted/40 p-3 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div>
              <p className="text-[11px] text-muted-foreground">
                {isAr ? 'النص الأصلي (محفوظ بلا تغيير)' : 'Original (preserved untouched)'}
              </p>
              <p className="font-arabic-display text-lg font-bold mt-0.5">{liveKeys.original || '—'}</p>
            </div>
            <div>
              <p className="text-[11px] text-muted-foreground">
                {isAr ? 'مفتاح بحث محافظ (بلا تشكيل)' : 'Conservative key (no diacritics)'}
              </p>
              <p className="text-sm font-medium mt-0.5">{liveKeys.conservative || '—'}</p>
            </div>
            <div>
              <p className="text-[11px] text-muted-foreground">
                {isAr ? 'مفتاح بحث موسّع (تقريبي فقط)' : 'Extended key (fuzzy retrieval)'}
              </p>
              <p className="text-sm font-medium mt-0.5">{liveKeys.extended || '—'}</p>
            </div>
          </div>
        </TabsContent>

        {/* Tab 2: Morphology & Pronunciations */}
        <TabsContent value="morph" className="rounded-lg border border-border bg-card p-3.5 sm:p-5 space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
            <div className="space-y-1.5">
              <Label className="text-xs">
                {isAr ? 'الجذر (اختياري — اتركه فارغاً للدخيل)' : 'Root (optional — leave blank for loanwords)'}
              </Label>
              <Input
                value={rootText}
                onChange={(e) => setRootText(e.target.value)}
                placeholder={isAr ? 'مثال: ك ت ب' : 'e.g. ك ت ب'}
                className="h-10"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">{isAr ? 'درجة يقين الجذر' : 'Root Certainty'}</Label>
              <Select value={rootCertainty} onValueChange={(v) => setRootCertainty(v as CertaintyCode)}>
                <SelectTrigger className="h-10"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {Object.entries(CERTAINTY_LABELS).map(([k, v]) => (
                    <SelectItem key={k} value={k}>{k} · {v[locale]}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">{isAr ? 'الوزن الصرفي' : 'Morphological Pattern'}</Label>
              <Input
                value={patternText}
                onChange={(e) => setPatternText(e.target.value)}
                placeholder={isAr ? 'مثال: فِعال' : 'e.g. فِعال'}
                className="h-10"
              />
            </div>
          </div>

          <div className="border-t border-border/70 pt-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-foreground">
                  {isAr ? 'النطق والتمثيل الصوتي (IPA / الفصيح / اللهجات)' : 'Pronunciations (IPA & Regional Varieties)'}
                </h3>
                <p className="text-[11px] text-muted-foreground">
                  {isAr ? 'أضف نطقاً فصيحاً أو لهجات متعددة لكل مدخل.' : 'Record Classical, MSA, or dialectal pronunciations.'}
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-8 text-xs"
                onClick={() =>
                  setPronunciations((prev) => [
                    ...prev,
                    { system: 'IPA', value: '', varietyCode: '', regionCode: '' },
                  ])
                }
              >
                <Plus className="h-3.5 w-3.5" />
                <span>{isAr ? 'إضافة نطق' : 'Add Pronunciation'}</span>
              </Button>
            </div>

            {pronunciations.map((p, idx) => (
              <div key={idx} className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-end border border-border/70 rounded-md p-3">
                <div className="md:col-span-2 space-y-1">
                  <Label className="text-[11px]">{isAr ? 'النظام' : 'System'}</Label>
                  <Select
                    value={p.system}
                    onValueChange={(v) =>
                      setPronunciations((prev) =>
                        prev.map((x, i) => (i === idx ? { ...x, system: v as PronunciationSystem } : x))
                      )
                    }
                  >
                    <SelectTrigger className="h-9 text-xs"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="IPA">IPA</SelectItem>
                      <SelectItem value="phonetic_arabic">{isAr ? 'تمثيل عربي' : 'Phonetic Arabic'}</SelectItem>
                      <SelectItem value="transliteration">{isAr ? 'نقل حرفي' : 'Transliteration'}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="md:col-span-4 space-y-1">
                  <Label className="text-[11px]">{isAr ? 'التمثيل الصوتي' : 'Value'}</Label>
                  <Input
                    dir="ltr"
                    className="h-9 font-mono text-xs"
                    value={p.value}
                    placeholder="/kiˈtaːb/"
                    onChange={(e) =>
                      setPronunciations((prev) =>
                        prev.map((x, i) => (i === idx ? { ...x, value: e.target.value } : x))
                      )
                    }
                  />
                </div>
                <div className="md:col-span-3 space-y-1">
                  <Label className="text-[11px]">{isAr ? 'التنوع اللغوي' : 'Variety'}</Label>
                  <Input
                    className="h-9 text-xs"
                    value={p.varietyCode}
                    placeholder={isAr ? 'الفصحى المعاصرة' : 'MSA'}
                    onChange={(e) =>
                      setPronunciations((prev) =>
                        prev.map((x, i) => (i === idx ? { ...x, varietyCode: e.target.value } : x))
                      )
                    }
                  />
                </div>
                <div className="md:col-span-2 space-y-1">
                  <Label className="text-[11px]">{isAr ? 'الإقليم (اختياري)' : 'Region'}</Label>
                  <Input
                    className="h-9 text-xs"
                    value={p.regionCode}
                    placeholder="egypt, levant..."
                    onChange={(e) =>
                      setPronunciations((prev) =>
                        prev.map((x, i) => (i === idx ? { ...x, regionCode: e.target.value } : x))
                      )
                    }
                  />
                </div>
                <div className="md:col-span-1 flex justify-end">
                  {pronunciations.length > 1 && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-9 w-9"
                      aria-label={isAr ? 'حذف النطق' : 'Remove pronunciation'}
                      onClick={() => setPronunciations((prev) => prev.filter((_, i) => i !== idx))}
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </TabsContent>

        {/* Tab 3: Senses, Examples, and Attested Corpus Citations */}
        <TabsContent value="senses" className="space-y-4">
          {senses.map((s, idx) => (
            <div key={idx} className="rounded-lg border border-border bg-card p-3.5 sm:p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-border/60 pb-2">
                <h3 className="font-semibold text-sm text-foreground">
                  {isAr ? `المعنى #${idx + 1}` : `Sense #${idx + 1}`}
                </h3>
                {senses.length > 1 && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-9 w-9"
                    aria-label={isAr ? `حذف المعنى ${idx + 1}` : `Remove sense ${idx + 1}`}
                    onClick={() => setSenses((prev) => prev.filter((_, i) => i !== idx))}
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-xs">{isAr ? 'عنوان موجز للمعنى' : 'Short Label'}</Label>
                  <Input
                    className="h-10"
                    value={s.label}
                    onChange={(e) =>
                      setSenses((prev) => prev.map((x, i) => (i === idx ? { ...x, label: e.target.value } : x)))
                    }
                    placeholder={isAr ? 'مثال: الفصاحة والإيضاح' : 'e.g. Eloquence and clarity'}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">
                    {isAr ? 'المجالات (رموز مفصولة بفاصلة)' : 'Domains (comma-separated codes)'}
                  </Label>
                  <Input
                    dir="ltr"
                    className="h-10 font-mono text-xs"
                    placeholder="language, literature, law"
                    value={s.domains}
                    onChange={(e) =>
                      setSenses((prev) => prev.map((x, i) => (i === idx ? { ...x, domains: e.target.value } : x)))
                    }
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">{isAr ? 'المستوى اللغوي (Registers)' : 'Registers'}</Label>
                  <Input
                    dir="ltr"
                    className="h-10 font-mono text-xs"
                    placeholder="classical, standard"
                    value={s.registers}
                    onChange={(e) =>
                      setSenses((prev) => prev.map((x, i) => (i === idx ? { ...x, registers: e.target.value } : x)))
                    }
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">{isAr ? 'النطاق الجغرافي (Regions)' : 'Regions'}</Label>
                  <Input
                    dir="ltr"
                    className="h-10 font-mono text-xs"
                    placeholder="pan_arab, hijaz, egypt"
                    value={s.regions}
                    onChange={(e) =>
                      setSenses((prev) => prev.map((x, i) => (i === idx ? { ...x, regions: e.target.value } : x)))
                    }
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs">{isAr ? 'التعريف العربي (إلزامي)' : 'Arabic Definition (required)'}</Label>
                <Textarea
                  rows={2}
                  value={s.definitionAr}
                  onChange={(e) =>
                    setSenses((prev) => prev.map((x, i) => (i === idx ? { ...x, definitionAr: e.target.value } : x)))
                  }
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs">{isAr ? 'التعريف الإنجليزي (اختياري، منفصل)' : 'English Definition (optional)'}</Label>
                <Textarea
                  rows={2}
                  dir="ltr"
                  className="text-start"
                  value={s.definitionEn}
                  onChange={(e) =>
                    setSenses((prev) => prev.map((x, i) => (i === idx ? { ...x, definitionEn: e.target.value } : x)))
                  }
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs">{isAr ? 'ملاحظة استخدام وتقييد دلالي' : 'Usage Note'}</Label>
                <Input
                  className="h-10"
                  value={s.usageNote}
                  onChange={(e) =>
                    setSenses((prev) => prev.map((x, i) => (i === idx ? { ...x, usageNote: e.target.value } : x)))
                  }
                />
              </div>

              {/* Examples */}
              <div className="border-t border-border/70 pt-3 space-y-2.5">
                <div className="flex items-center justify-between">
                  <Label className="text-xs font-semibold">
                    {isAr ? `أمثلة الاستخدام (${s.examples.length})` : `Examples (${s.examples.length})`}
                  </Label>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-8 text-xs"
                    onClick={() =>
                      setSenses((prev) =>
                        prev.map((x, i) =>
                          i === idx
                            ? {
                                ...x,
                                examples: [
                                  ...x.examples,
                                  { text: '', translation: '', exampleType: 'editorial' },
                                ],
                              }
                            : x
                        )
                      )
                    }
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>{isAr ? 'إضافة مثال' : 'Add Example'}</span>
                  </Button>
                </div>
                {s.examples.map((ex, exIdx) => (
                  <div key={exIdx} className="grid grid-cols-1 md:grid-cols-12 gap-2 items-end rounded-md border border-border/70 p-2.5">
                    <div className="md:col-span-5 space-y-1">
                      <Label className="text-[11px]">{isAr ? 'النص العربي للمثال' : 'Example Text'}</Label>
                      <Input
                        className="h-9"
                        value={ex.text}
                        onChange={(e) =>
                          setSenses((prev) =>
                            prev.map((x, i) =>
                              i === idx
                                ? {
                                    ...x,
                                    examples: x.examples.map((item, j) =>
                                      j === exIdx ? { ...item, text: e.target.value } : item
                                    ),
                                  }
                                : x
                            )
                          )
                        }
                      />
                    </div>
                    <div className="md:col-span-4 space-y-1">
                      <Label className="text-[11px]">{isAr ? 'الترجمة (اختياري)' : 'Translation'}</Label>
                      <Input
                        dir="ltr"
                        className="h-9 text-xs"
                        value={ex.translation}
                        onChange={(e) =>
                          setSenses((prev) =>
                            prev.map((x, i) =>
                              i === idx
                                ? {
                                    ...x,
                                    examples: x.examples.map((item, j) =>
                                      j === exIdx ? { ...item, translation: e.target.value } : item
                                    ),
                                  }
                                : x
                            )
                          )
                        }
                      />
                    </div>
                    <div className="md:col-span-2 space-y-1">
                      <Label className="text-[11px]">{isAr ? 'النوع' : 'Type'}</Label>
                      <Select
                        value={ex.exampleType}
                        onValueChange={(v) =>
                          setSenses((prev) =>
                            prev.map((x, i) =>
                              i === idx
                                ? {
                                    ...x,
                                    examples: x.examples.map((item, j) =>
                                      j === exIdx
                                        ? { ...item, exampleType: v as 'editorial' | 'attested' }
                                        : item
                                    ),
                                  }
                                : x
                            )
                          )
                        }
                      >
                        <SelectTrigger className="h-9 text-xs"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="editorial">{isAr ? 'تحريري' : 'Editorial'}</SelectItem>
                          <SelectItem value="attested">{isAr ? 'موثق' : 'Attested'}</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="md:col-span-1 flex justify-end">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-9 w-9"
                        onClick={() =>
                          setSenses((prev) =>
                            prev.map((x, i) =>
                              i === idx
                                ? { ...x, examples: x.examples.filter((_, j) => j !== exIdx) }
                                : x
                            )
                          )
                        }
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Attested Corpus Citations */}
              <div className="border-t border-border/70 pt-3 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <Label className="text-xs font-semibold flex items-center gap-1.5">
                      <BookOpen className="h-3.5 w-3.5 text-bronze" />
                      <span>
                        {isAr
                          ? `الشواهد النصية الموثقة (${s.attestations.length})`
                          : `Attested Corpus Citations (${s.attestations.length})`}
                      </span>
                    </Label>
                    <p className="text-[11px] text-muted-foreground">
                      {isAr
                        ? 'اربط كل شاهد بمصدر مسجّل وموضع الإحالة وتاريخ التوثيق.'
                        : 'Link each verbatim citation to an authoritative source, locator, and date note.'}
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-8 text-xs"
                    disabled={allSources.length === 0}
                    onClick={() =>
                      setSenses((prev) =>
                        prev.map((x, i) =>
                          i === idx
                            ? {
                                ...x,
                                attestations: [
                                  ...x.attestations,
                                  {
                                    sourceId: allSources[0]?.id ?? '',
                                    originalText: '',
                                    locator: '',
                                    quotationContext: '',
                                    attestationType: 'textual',
                                    dateNote: '',
                                  },
                                ],
                              }
                            : x
                        )
                      )
                    }
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>{isAr ? 'إضافة شاهد موثق' : 'Add Attestation'}</span>
                  </Button>
                </div>

                {s.attestations.map((att, attIdx) => (
                  <div key={attIdx} className="rounded-md border border-border bg-muted/20 p-3 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[11px] text-muted-foreground">
                        {isAr ? `شاهد #${attIdx + 1}` : `Citation #${attIdx + 1}`}
                      </span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7"
                        aria-label={isAr ? 'حذف الشاهد' : 'Remove attestation'}
                        onClick={() =>
                          setSenses((prev) =>
                            prev.map((x, i) =>
                              i === idx
                                ? {
                                    ...x,
                                    attestations: x.attestations.filter((_, j) => j !== attIdx),
                                  }
                                : x
                            )
                          )
                        }
                      >
                        <Trash2 className="h-3.5 w-3.5 text-destructive" />
                      </Button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                      <div className="space-y-1 md:col-span-2">
                        <Label className="text-[11px]">{isAr ? 'المصدر المرجعي' : 'Reference Source'}</Label>
                        <Select
                          value={att.sourceId}
                          onValueChange={(v) =>
                            setSenses((prev) =>
                              prev.map((x, i) =>
                                i === idx
                                  ? {
                                      ...x,
                                      attestations: x.attestations.map((item, j) =>
                                        j === attIdx ? { ...item, sourceId: v } : item
                                      ),
                                    }
                                  : x
                              )
                            )
                          }
                        >
                          <SelectTrigger className="h-9 text-xs"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            {allSources.map((src) => (
                              <SelectItem key={src.id} value={src.id}>
                                {src.publicId} · {src.title}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-1">
                        <Label className="text-[11px]">{isAr ? 'نوع الشاهد' : 'Attestation Type'}</Label>
                        <Select
                          value={att.attestationType}
                          onValueChange={(v) =>
                            setSenses((prev) =>
                              prev.map((x, i) =>
                                i === idx
                                  ? {
                                      ...x,
                                      attestations: x.attestations.map((item, j) =>
                                        j === attIdx
                                          ? {
                                              ...item,
                                              attestationType: v as AttestationDraft['attestationType'],
                                            }
                                          : item
                                      ),
                                    }
                                  : x
                              )
                            )
                          }
                        >
                          <SelectTrigger className="h-9 text-xs"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="textual">{isAr ? 'نصي تراثي / أدبي' : 'Textual'}</SelectItem>
                            <SelectItem value="lexicographic">{isAr ? 'معجمي' : 'Lexicographic'}</SelectItem>
                            <SelectItem value="corpus">{isAr ? 'مدوني' : 'Corpus'}</SelectItem>
                            <SelectItem value="spoken">{isAr ? 'شفاهي مسجل' : 'Spoken'}</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <Label className="text-[11px]">{isAr ? 'النص المقتبس حرفياً (إلزامي للشاهد)' : 'Verbatim Citation Text'}</Label>
                      <Textarea
                        rows={2}
                        placeholder={isAr ? 'أورد الشاهد كما ورد في المصدر مع التشكيل...' : 'Verbatim quotation from the source...'}
                        value={att.originalText}
                        onChange={(e) =>
                          setSenses((prev) =>
                            prev.map((x, i) =>
                              i === idx
                                ? {
                                    ...x,
                                    attestations: x.attestations.map((item, j) =>
                                      j === attIdx ? { ...item, originalText: e.target.value } : item
                                    ),
                                  }
                                : x
                            )
                          )
                        }
                      />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                      <div className="space-y-1">
                        <Label className="text-[11px]">{isAr ? 'موضع الإحالة (الجزء/الصفحة)' : 'Locator (vol/page)'}</Label>
                        <Input
                          className="h-9 text-xs"
                          placeholder={isAr ? 'ج١ ص١٤٥ / باب الباء' : 'Vol. 1, p. 145'}
                          value={att.locator}
                          onChange={(e) =>
                            setSenses((prev) =>
                              prev.map((x, i) =>
                                i === idx
                                  ? {
                                      ...x,
                                      attestations: x.attestations.map((item, j) =>
                                        j === attIdx ? { ...item, locator: e.target.value } : item
                                      ),
                                    }
                                  : x
                              )
                            )
                          }
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-[11px]">{isAr ? 'سياق الشاهد' : 'Quotation Context'}</Label>
                        <Input
                          className="h-9 text-xs"
                          placeholder={isAr ? 'مثال: في وصف الفصاحة...' : 'Context or speaker note'}
                          value={att.quotationContext}
                          onChange={(e) =>
                            setSenses((prev) =>
                              prev.map((x, i) =>
                                i === idx
                                  ? {
                                      ...x,
                                      attestations: x.attestations.map((item, j) =>
                                        j === attIdx ? { ...item, quotationContext: e.target.value } : item
                                      ),
                                    }
                                  : x
                              )
                            )
                          }
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-[11px]">{isAr ? 'التاريخ / العصر' : 'Date Note'}</Label>
                        <Input
                          className="h-9 text-xs"
                          placeholder={isAr ? 'القرن ٣ هـ / ٢٥٥هـ' : '9th c. CE / 255 AH'}
                          value={att.dateNote}
                          onChange={(e) =>
                            setSenses((prev) =>
                              prev.map((x, i) =>
                                i === idx
                                  ? {
                                      ...x,
                                      attestations: x.attestations.map((item, j) =>
                                        j === attIdx ? { ...item, dateNote: e.target.value } : item
                                      ),
                                    }
                                  : x
                              )
                            )
                          }
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}

          <Button
            type="button"
            variant="outline"
            className="w-full sm:w-auto h-10"
            onClick={() =>
              setSenses((prev) => [
                ...prev,
                {
                  label: '',
                  definitionAr: '',
                  definitionEn: '',
                  usageNote: '',
                  domains: '',
                  registers: 'standard',
                  regions: '',
                  periods: '',
                  examples: [],
                  attestations: [],
                },
              ])
            }
          >
            <Plus className="h-4 w-4" />
            <span>{isAr ? 'إضافة معنى مستقل آخر' : 'Add Another Sense'}</span>
          </Button>
        </TabsContent>

        {/* Tab 4: Forms */}
        <TabsContent value="forms" className="rounded-lg border border-border bg-card p-3.5 sm:p-5 space-y-3">
          {forms.length === 0 && (
            <p className="text-xs text-muted-foreground">
              {isAr ? 'لم تُضف صيغ تصريفية أو لهجية بعد.' : 'No inflected or dialectal forms added yet.'}
            </p>
          )}
          {forms.map((f, idx) => (
            <div key={idx} className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-end border-b border-border/60 pb-3">
              <div className="md:col-span-3 space-y-1">
                <Label className="text-xs">{isAr ? 'الصيغة' : 'Form Text'}</Label>
                <Input
                  className="h-10 font-arabic-display text-lg"
                  value={f.formText}
                  onChange={(e) =>
                    setForms((prev) => prev.map((x, i) => (i === idx ? { ...x, formText: e.target.value } : x)))
                  }
                />
              </div>
              <div className="md:col-span-3 space-y-1">
                <Label className="text-xs">{isAr ? 'النوع' : 'Type'}</Label>
                <Select
                  value={f.formType}
                  onValueChange={(v) =>
                    setForms((prev) => prev.map((x, i) => (i === idx ? { ...x, formType: v as FormType } : x)))
                  }
                >
                  <SelectTrigger className="h-10"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {Object.entries(FORM_TYPE_LABELS).map(([k, v]) => (
                      <SelectItem key={k} value={k}>{v[locale]}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="md:col-span-3 space-y-1">
                <Label className="text-xs">{isAr ? 'المنطقة / اللهجة' : 'Region / Dialect'}</Label>
                <Input
                  className="h-10"
                  placeholder="egypt, hijaz..."
                  value={f.regionCode}
                  onChange={(e) =>
                    setForms((prev) => prev.map((x, i) => (i === idx ? { ...x, regionCode: e.target.value } : x)))
                  }
                />
              </div>
              <div className="md:col-span-2 space-y-1">
                <Label className="text-xs">{isAr ? 'المستوى' : 'Register'}</Label>
                <Input
                  className="h-10"
                  placeholder="standard"
                  value={f.registerCode}
                  onChange={(e) =>
                    setForms((prev) => prev.map((x, i) => (i === idx ? { ...x, registerCode: e.target.value } : x)))
                  }
                />
              </div>
              <div className="md:col-span-1 flex justify-end">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="h-10 w-10"
                  aria-label={isAr ? 'حذف الصيغة' : 'Remove form'}
                  onClick={() => setForms((prev) => prev.filter((_, i) => i !== idx))}
                >
                  <Trash2 className="h-4 w-4 text-destructive" />
                </Button>
              </div>
            </div>
          ))}
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="w-full sm:w-auto h-10 sm:h-9"
            onClick={() =>
              setForms((prev) => [...prev, { formText: '', formType: 'inflected', regionCode: '', registerCode: '' }])
            }
          >
            <Plus className="h-3.5 w-3.5" />
            <span>{isAr ? 'إضافة صيغة' : 'Add Form'}</span>
          </Button>
        </TabsContent>

        {/* Tab 5: Etymology */}
        <TabsContent value="etymology" className="rounded-lg border border-border bg-card p-3.5 sm:p-5 space-y-3.5">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3.5">
            <div className="space-y-1.5">
              <Label className="text-xs">{isAr ? 'تصنيف التأصيل' : 'Etymology Classification'}</Label>
              <Select value={etyClass} onValueChange={(v) => setEtyClass(v as EtymologyClassification)}>
                <SelectTrigger className="h-10"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {Object.entries(ETYMOLOGY_LABELS).map(([k, v]) => (
                    <SelectItem key={k} value={k}>{v[locale]}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">{isAr ? 'درجة اليقين (E1–E5)' : 'Certainty Scale (E1–E5)'}</Label>
              <Select value={etyCertainty} onValueChange={(v) => setEtyCertainty(v as CertaintyCode)}>
                <SelectTrigger className="h-10"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {Object.entries(CERTAINTY_LABELS).map(([k, v]) => (
                    <SelectItem key={k} value={k}>{k} · {v[locale]}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">
                {isAr ? 'لغة الأصل (للمعرّب أو السامي)' : 'Source Language'}
              </Label>
              <Input
                className="h-10"
                value={etySourceLang}
                onChange={(e) => setEtySourceLang(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">{isAr ? 'الصيغة الأصلية المقترَضة' : 'Source Form'}</Label>
              <Input
                dir="ltr"
                className="h-10 font-mono text-xs"
                value={etySourceForm}
                onChange={(e) => setEtySourceForm(e.target.value)}
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs">{isAr ? 'شرح التأصيل والتطور التاريخي' : 'Historical Explanation'}</Label>
            <Textarea
              rows={3}
              value={etyExplanation}
              onChange={(e) => setEtyExplanation(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs">
              {isAr ? 'الفرضيات المتقابلة (فرضية في كل سطر — E4)' : 'Competing Hypotheses (one per line — E4)'}
            </Label>
            <Textarea
              rows={3}
              value={etyCompeting}
              onChange={(e) => setEtyCompeting(e.target.value)}
            />
          </div>
        </TabsContent>

        {/* Tab 6: Semantic Relations Workbench */}
        <TabsContent value="relations" className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-5 rounded-lg border border-border bg-card p-3.5 sm:p-5 space-y-3 h-fit">
            <h3 className="font-arabic-display text-lg font-bold flex items-center gap-2">
              <Link2 className="h-4 w-4 text-primary" />
              <span>{isAr ? 'ربط علاقة دلالية جديدة' : 'Link Semantic Relation'}</span>
            </h3>
            <p className="text-xs text-muted-foreground leading-relaxed">
              {isAr
                ? 'ابحث عن مدخل معجمي آخر لربطه بالترادف أو التضاد أو الاشتقاق أو الإحالة المرجعية.'
                : 'Search another lexicon entry to establish synonym, antonym, hypernym, or derivational links.'}
            </p>

            <div className="space-y-1.5">
              <Label className="text-xs">{isAr ? 'البحث عن المدخل الهدف' : 'Search Target Entry'}</Label>
              <div className="relative">
                <Search className="h-3.5 w-3.5 text-muted-foreground absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <Input
                  value={relQuery}
                  onChange={(e) => {
                    const val = e.target.value;
                    setRelQuery(val);
                    setSelectedTarget(null);
                    if (!val.trim()) setRelSuggestions([]);
                  }}
                  placeholder={isAr ? 'اكتب كلمة أو معرّف ACL-LEX...' : 'Type headword or ACL-LEX ID...'}
                  className="h-10 ps-8"
                />
              </div>
              {selectedTarget && (
                <p className="text-xs text-primary font-medium">
                  {isAr ? 'الهدف المحدد: ' : 'Selected: '}
                  <span className="font-arabic-display font-bold">{selectedTarget.lemmaText}</span>{' '}
                  <span dir="ltr" className="font-mono text-[11px] text-muted-foreground">
                    ({selectedTarget.publicId})
                  </span>
                </p>
              )}
              {!selectedTarget && relSuggestions.length > 0 && (
                <div className="rounded-md border border-border bg-background divide-y divide-border/70 max-h-48 overflow-y-auto">
                  {relSuggestions.map((s) => (
                    <button
                      key={s.publicId}
                      type="button"
                      onClick={() => {
                        setSelectedTarget({ publicId: s.publicId, lemmaText: s.lemmaText });
                        setRelQuery(s.lemmaText);
                        setRelSuggestions([]);
                      }}
                      className="w-full px-3 py-2 text-start hover:bg-muted/50 flex items-center justify-between gap-2 text-xs"
                    >
                      <span className="font-arabic-display text-base font-bold text-foreground">
                        {s.lemmaText}
                      </span>
                      <span dir="ltr" className="font-mono text-[10px] text-muted-foreground">
                        {s.publicId}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs">{isAr ? 'نوع العلاقة الدلالية' : 'Relation Type'}</Label>
              <Select value={relType} onValueChange={(v) => setRelType(v as RelationType)}>
                <SelectTrigger className="h-10"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {Object.entries(RELATION_LABELS).map(([k, v]) => (
                    <SelectItem key={k} value={k}>{v[locale]}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs">{isAr ? 'ملاحظة دلالية (اختياري)' : 'Relation Note (optional)'}</Label>
              <Input
                className="h-10 text-xs"
                value={relNote}
                onChange={(e) => setRelNote(e.target.value)}
                placeholder={isAr ? 'مثال: تقارب دلالي في الخطاب البلاغي' : 'Semantic nuance note'}
              />
            </div>

            <Button
              type="button"
              onClick={handleAddRelation}
              disabled={!selectedTarget || relBusy}
              className="w-full h-10 text-xs"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>{isAr ? 'إضافة العلاقة الدلالية' : 'Add Semantic Relation'}</span>
            </Button>
          </div>

          <div className="lg:col-span-7 rounded-lg border border-border bg-card p-3.5 sm:p-5 space-y-4">
            <div className="space-y-2.5">
              <h3 className="font-arabic-display text-lg font-bold">
                {isAr
                  ? `العلاقات الصادرة عن هذا المدخل (${outgoingRelations.length})`
                  : `Outgoing Relations (${outgoingRelations.length})`}
              </h3>
              {outgoingRelations.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  {isAr
                    ? 'لم تُربط علاقات صادرة بعد. ابحث عن مدخل في الجانب المقابل لربطه.'
                    : 'No outgoing relations linked yet.'}
                </p>
              ) : (
                <ul className="divide-y divide-border rounded-md border border-border">
                  {outgoingRelations.map((r, i) => (
                    <li key={r.id ?? `${r.targetPublicId}-${i}`} className="p-3 flex items-center justify-between gap-2 text-xs">
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-medium text-primary">
                            {RELATION_LABELS[r.relationType]?.[locale] ?? r.relationType}
                          </span>
                          <span aria-hidden="true">→</span>
                          <span className="font-arabic-display text-base font-bold text-foreground">
                            {r.targetLemma}
                          </span>
                          <span dir="ltr" className="font-mono text-[10px] text-muted-foreground">
                            {r.targetPublicId}
                          </span>
                        </div>
                        {r.note && <p className="text-[11px] text-muted-foreground">{r.note}</p>}
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        disabled={relBusy}
                        className="h-8 w-8 shrink-0"
                        aria-label={isAr ? 'حذف العلاقة' : 'Delete relation'}
                        onClick={() => handleRemoveRelation(r, i)}
                      >
                        <Trash2 className="h-3.5 w-3.5 text-destructive" />
                      </Button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {incomingRelations.length > 0 && (
              <div className="border-t border-border/70 pt-3 space-y-2">
                <h4 className="text-xs font-semibold text-muted-foreground">
                  {isAr
                    ? `روابط واردة من مداخل أخرى (${incomingRelations.length})`
                    : `Incoming Backlinks (${incomingRelations.length})`}
                </h4>
                <ul className="divide-y divide-border/70 rounded-md border border-border/70 bg-muted/20">
                  {incomingRelations.map((r) => (
                    <li key={r.id} className="p-2.5 flex items-center justify-between gap-2 text-xs">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-arabic-display text-base font-bold text-foreground">
                          {r.sourceLemma ?? r.sourceEntryPublicId}
                        </span>
                        <span className="text-muted-foreground">
                          ({RELATION_LABELS[r.relationType]?.[locale] ?? r.relationType})
                        </span>
                      </div>
                      {r.sourceEntryPublicId && (
                        <Link
                          href={`/admin/entries/${encodeURIComponent(r.sourceEntryPublicId)}`}
                          className="font-mono text-[11px] text-primary hover:underline"
                        >
                          {r.sourceEntryPublicId}
                        </Link>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </TabsContent>

        {/* Tab 7: Sources & AI Draft */}
        <TabsContent value="sources" className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="rounded-lg border border-border bg-card p-3.5 sm:p-5 space-y-2.5">
            <h3 className="font-arabic-display text-lg font-bold">
              {isAr ? 'ربط المصادر المرجعية' : 'Attach Reference Sources'}
            </h3>
            <div className="divide-y divide-border/60 rounded-md border border-border max-h-[420px] overflow-y-auto">
              {allSources.map((src) => {
                const checked = selectedSourceIds.includes(src.publicId);
                return (
                  <label
                    key={src.id}
                    className="flex items-start gap-2.5 text-xs cursor-pointer p-3 hover:bg-muted/50 min-h-[44px]"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        setSelectedSourceIds((prev) =>
                          checked ? prev.filter((x) => x !== src.publicId) : [...prev, src.publicId]
                        )
                      }
                      className="mt-0.5 h-4 w-4 shrink-0"
                    />
                    <span className="min-w-0">
                      <span dir="ltr" className="font-mono text-[10px] text-muted-foreground me-1.5">
                        {src.publicId}
                      </span>
                      <span className="font-medium text-foreground">{src.title}</span>
                    </span>
                  </label>
                );
              })}
            </div>
          </div>

          <div className="rounded-lg border border-border bg-card p-3.5 sm:p-5 space-y-3 h-fit">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-arabic-display text-lg font-bold">
                {isAr ? 'المساعد البحثي الآلي (مسودة فقط)' : 'Draft Research Assistant'}
              </h3>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-9 text-xs"
                onClick={handleAiSuggest}
                disabled={aiLoading}
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>
                  {aiLoading
                    ? isAr ? 'جارٍ التوليد...' : 'Generating...'
                    : isAr ? 'اقترح مسودة تحليل' : 'Suggest Draft'}
                </span>
              </Button>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              {isAr
                ? 'وفق قاعدة ACL-EDITORIAL-001 §17: تُوسم جميع المقترحات الآلية صراحةً ولا تُنشر تلقائياً ولا تختلق شواهد تاريخية.'
                : 'Per ACL-EDITORIAL-001 §17: automated suggestions are labeled strictly as drafts, never auto-published, and never fabricate historical attestations.'}
            </p>
            {aiDraft && (
              <div className="rounded-md border border-border bg-muted/40 p-3 space-y-2 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p dir="ltr" className="font-mono text-[10px] text-bronze">
                    DRAFT · {aiDraft.model} · Human verification required
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-7 text-[11px]"
                    onClick={handleApplyAiDraft}
                  >
                    {isAr ? 'تعبئة الحقول الفارغة من المسودة' : 'Fill Empty Fields'}
                  </Button>
                </div>
                {aiDraft.data.suggestedRoot && (
                  <p>
                    {isAr ? 'الجذر المقترح: ' : 'Suggested root: '}
                    <strong>{aiDraft.data.suggestedRoot}</strong>
                  </p>
                )}
                {aiDraft.data.suggestedPattern && (
                  <p>
                    {isAr ? 'الوزن المقترح: ' : 'Suggested pattern: '}
                    <strong>{aiDraft.data.suggestedPattern}</strong>
                  </p>
                )}
                {aiDraft.data.draftDefinitionsAr.map((d, i) => (
                  <p key={i}>• {d}</p>
                ))}
                {aiDraft.data.draftDefinitionEn && (
                  <p dir="ltr" className="text-muted-foreground text-start">
                    • {aiDraft.data.draftDefinitionEn}
                  </p>
                )}
                <p className="text-muted-foreground pt-1 border-t border-border/60">
                  {aiDraft.data.scientificCaveatAr}
                </p>
              </div>
            )}
          </div>
        </TabsContent>

        {/* Tab 8: Workflow */}
        {entryState && (
          <TabsContent value="workflow" className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="rounded-lg border border-border bg-card p-3.5 sm:p-5 space-y-3">
              <h3 className="font-arabic-display text-lg font-bold">
                {isAr ? 'الانتقال في دورة التحرير' : 'Editorial Status Transition'}
              </h3>
              <p className="text-xs text-muted-foreground leading-relaxed">
                {isAr ? 'الحالة الحالية: ' : 'Current status: '}
                <strong className="text-foreground">
                  {EDITORIAL_STATUS_LABELS[entryState.editorialStatus]?.[locale]}
                </strong>
                .{' '}
                {isAr
                  ? 'يمنع النظام اعتماد المحرر لمدخله بنفسه أو النشر دون استيفاء الشروط الإلزامية.'
                  : 'Editors cannot approve their own entry or publish without passing required checks.'}
              </p>
              <div className="space-y-1.5">
                <Label className="text-xs">
                  {isAr ? 'ملاحظة / سبب القرار (إلزامي عند الرفض)' : 'Decision Note (required on reject)'}
                </Label>
                <Input
                  className="h-10"
                  value={transitionReason}
                  onChange={(e) => setTransitionReason(e.target.value)}
                  placeholder={
                    isAr
                      ? 'مثال: اكتملت المراجعة اللغوية والمصادر.'
                      : 'e.g. Linguistic review and sources verified.'
                  }
                />
              </div>
              <div className="flex flex-wrap gap-2">
                {allowedNext.map((next) => (
                  <Button
                    key={next}
                    type="button"
                    variant={
                      next === 'rejected' || next === 'deprecated'
                        ? 'destructive'
                        : next === 'published'
                          ? 'default'
                          : 'outline'
                    }
                    size="sm"
                    className="h-9 text-xs"
                    onClick={() => handleTransition(next)}
                  >
                    {EDITORIAL_STATUS_LABELS[next]?.[locale] ?? next}
                  </Button>
                ))}
              </div>
            </div>

            <div className="rounded-lg border border-border bg-card p-3.5 sm:p-5 space-y-2.5">
              <h3 className="font-arabic-display text-lg font-bold">
                {isAr
                  ? `سجل الإصدارات (${entryState.revisions.length})`
                  : `Immutable Revisions (${entryState.revisions.length})`}
              </h3>
              <ul className="divide-y divide-border text-xs">
                {entryState.revisions.map((rv) => (
                  <li key={rv.id} className="py-2 flex items-center justify-between gap-2">
                    <div className="min-w-0 truncate">
                      <span dir="ltr" className="font-mono font-semibold me-2 tabular-nums">
                        v{rv.versionNo}
                      </span>
                      <span>
                        {EDITORIAL_STATUS_LABELS[rv.editorialStatus as EditorialStatus]?.[locale] ??
                          rv.editorialStatus}
                      </span>
                      {rv.actorName && (
                        <span className="text-muted-foreground"> · {rv.actorName}</span>
                      )}
                    </div>
                    <span dir="ltr" className="font-mono text-muted-foreground tabular-nums shrink-0">
                      {rv.createdAt.slice(0, 10)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </TabsContent>
        )}
        {entryState && (
          <TabsContent value="peer_review" className="rounded-lg border border-border bg-card p-3.5 sm:p-5 space-y-4">
            <PeerReviewPanel entryPublicId={entryState.publicId} entryLemma={entryState.lemma.textOriginal} />
          </TabsContent>
        )}
      </Tabs>

      {/* Sticky mobile save bar */}
      <div className="sm:hidden fixed inset-x-0 bottom-[64px] z-30 border-t border-border bg-background/95 backdrop-blur-md px-3 py-2 flex items-center gap-2">
        <Button onClick={handleSave} disabled={saving} className="w-full h-11 text-sm font-medium">
          <Save className="h-4 w-4" />
          <span>
            {saving
              ? isAr ? 'جارٍ الحفظ...' : 'Saving...'
              : isAr ? 'حفظ المسودة' : 'Save Draft'}
          </span>
        </Button>
      </div>
    </div>
  );
}

export function EntryEditorClient({
  initialEntry,
  allSources,
}: {
  initialEntry: EntryDetailDTO | null;
  allSources: SourceDTO[];
}) {
  return (
    <AuthGate>
      <EntryEditorInner initialEntry={initialEntry} allSources={allSources} />
    </AuthGate>
  );
}
