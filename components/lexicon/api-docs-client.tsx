'use client';

import React, { useMemo, useState } from 'react';
import { Check, Copy, Search } from 'lucide-react';
import { toast } from 'sonner';
import { useApp } from '@/components/providers/app-providers';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

interface EndpointSpec {
  method: string;
  path: string;
  authAr: string;
  authEn: string;
  descAr: string;
  descEn: string;
}

const ENDPOINTS: EndpointSpec[] = [
  {
    method: 'GET',
    path: '/api/v1/health',
    authAr: 'عام',
    authEn: 'Public',
    descAr: 'حالة الخدمة وقاعدة البيانات SQLite/FTS5 وإصدار المخطط.',
    descEn: 'Service health, SQLite/FTS5 readiness, and schema version.',
  },
  {
    method: 'GET',
    path: '/api/v1/stats',
    authAr: 'عام',
    authEn: 'Public',
    descAr: 'إحصاءات المداخل والمعاني والجذور والمصادر وآخر الأحداث التحريرية.',
    descEn: 'KPI totals for entries, senses, roots, sources, and recent editorial events.',
  },
  {
    method: 'GET',
    path: '/api/v1/search?q=&mode=&root=&domain=&region=',
    authAr: 'عام',
    authEn: 'Public',
    descAr: 'بحث عربي متعدد الأنماط (محافظ، موسّع، حرفي، بالجذر، في التعريف).',
    descEn: 'Multi-mode Arabic search (conservative, extended, exact, root, definition).',
  },
  {
    method: 'GET',
    path: '/api/v1/search/suggestions?q=',
    authAr: 'عام',
    authEn: 'Public',
    descAr: 'اقتراحات بحث فورية مع إرجاع نمط المطابقة.',
    descEn: 'Instant autosuggest results returning the matched retrieval layer.',
  },
  {
    method: 'GET',
    path: '/api/v1/saved',
    authAr: 'مسجّل',
    authEn: 'Authenticated',
    descAr: 'جلب قائمة المداخل المحفوظة والمُزامَنة مع حساب المستخدم.',
    descEn: 'Fetch account-synced saved lexical entries for the signed-in user.',
  },
  {
    method: 'POST',
    path: '/api/v1/saved',
    authAr: 'مسجّل',
    authEn: 'Authenticated',
    descAr: 'حفظ مدخل واحد أو دمج قائمة محلية في حساب المستخدم.',
    descEn: 'Upsert a single saved entry or batch-merge local bookmarks on sign-in.',
  },
  {
    method: 'DELETE',
    path: '/api/v1/saved?id=',
    authAr: 'مسجّل',
    authEn: 'Authenticated',
    descAr: 'إزالة مدخل محدد أو مسح كامل قائمة المحفوظات للحساب.',
    descEn: 'Remove a specific saved entry or clear all saved items for the user.',
  },
  {
    method: 'GET',
    path: '/api/v1/entries',
    authAr: 'عام',
    authEn: 'Public',
    descAr: 'قائمة المداخل مع التصفية والترقيم.',
    descEn: 'Paginated entry listing with linguistic and status filters.',
  },
  {
    method: 'POST',
    path: '/api/v1/entries',
    authAr: 'entries:write',
    authEn: 'entries:write',
    descAr: 'إنشاء مدخل معجمي جديد كمسودة مع الصيغ والمعاني والجذر والتأصيل.',
    descEn: 'Create a new draft lexical entry with forms, senses, root, and etymology.',
  },
  {
    method: 'GET',
    path: '/api/v1/entries/{id}',
    authAr: 'عام',
    authEn: 'Public',
    descAr: 'جلب كامل تفاصيل المدخل بما في ذلك السجل التحريري والإصدارات.',
    descEn: 'Fetch full entry payload including editorial history and immutable revisions.',
  },
  {
    method: 'PUT',
    path: '/api/v1/entries/{id}',
    authAr: 'entries:write',
    authEn: 'entries:write',
    descAr: 'تحديث مدخل مع إنشاء لقطة إصدار غير قابلة للتعديل.',
    descEn: 'Update an entry and record an immutable revision snapshot.',
  },
  {
    method: 'DELETE',
    path: '/api/v1/entries/{id}',
    authAr: 'entries:deprecate',
    authEn: 'entries:deprecate',
    descAr: 'إيقاف (Deprecate) المدخل المنشور دون حذف تاريخي متسلسل.',
    descEn: 'Deprecate a published entry without destructive cascading deletion.',
  },
  {
    method: 'POST',
    path: '/api/v1/editorial/transition',
    authAr: 'RBAC',
    authEn: 'RBAC',
    descAr: 'تنفيذ انتقال في دورة التحرير (11 حالة) مع فرض قواعد الاعتماد المستقل ووجود معنى.',
    descEn: 'Transition editorial workflow across 11 states enforcing independent approval.',
  },
  {
    method: 'GET',
    path: '/api/v1/roots',
    authAr: 'عام',
    authEn: 'Public',
    descAr: 'قائمة الجذور الصرفية وعدد المداخل المرتبطة بها.',
    descEn: 'List consonantal roots and linked entry counts.',
  },
  {
    method: 'GET',
    path: '/api/v1/sources',
    authAr: 'عام',
    authEn: 'Public',
    descAr: 'سجل المصادر الببليوغرافية وحقوق الاستخدام.',
    descEn: 'Bibliographic sources registry and rights metadata.',
  },
  {
    method: 'POST',
    path: '/api/v1/sources',
    authAr: 'sources:write',
    authEn: 'sources:write',
    descAr: 'تسجيل مصدر جديد في قاعدة البيانات.',
    descEn: 'Register a new bibliographic source record.',
  },
  {
    method: 'GET',
    path: '/api/v1/relations',
    authAr: 'عام',
    authEn: 'Public',
    descAr: 'قائمة العلاقات الدلالية والمعجمية الموجهة.',
    descEn: 'Directed semantic and lexical relations list.',
  },
  {
    method: 'POST',
    path: '/api/v1/relations',
    authAr: 'entries:write',
    authEn: 'entries:write',
    descAr: 'إنشاء علاقة دلالية بين مدخلين مع درجة الثقة.',
    descEn: 'Create a directed relation between two entries with confidence.',
  },
  {
    method: 'POST',
    path: '/api/v1/import/validate',
    authAr: 'عام',
    authEn: 'Public',
    descAr: 'التحقق من ملف JSON مقابل مخطط schemas/acl-entry.schema.json (Ajv 2020-12).',
    descEn: 'Validate JSON payloads against schemas/acl-entry.schema.json (Ajv 2020-12).',
  },
  {
    method: 'POST',
    path: '/api/v1/import/json',
    authAr: 'import:run',
    authEn: 'import:run',
    descAr: 'استيراد دفعة مداخل ACL-ENTRY v1.0 بعد اجتياز التحقق البنيوي.',
    descEn: 'Import a batch of ACL-ENTRY v1.0 records after schema validation.',
  },
  {
    method: 'GET',
    path: '/api/v1/export/json?id=',
    authAr: 'عام',
    authEn: 'Public',
    descAr: 'تصدير مدخل واحد أو كامل القاعدة بصيغة ACL-ENTRY v1.0 JSON.',
    descEn: 'Export one entry or the entire lexicon in ACL-ENTRY v1.0 JSON format.',
  },
  {
    method: 'GET',
    path: '/api/v1/export/csv',
    authAr: 'عام',
    authEn: 'Public',
    descAr: 'تصدير جدول UTF-8 BOM CSV متوافق مع برامج الجداول العربية.',
    descEn: 'Export UTF-8 BOM CSV compatible with Arabic spreadsheet software.',
  },
  {
    method: 'POST',
    path: '/api/v1/ai/suggest',
    authAr: 'ai:assist',
    authEn: 'ai:assist',
    descAr: 'توليد مسودة مقترح آلي اختياري (يُحفظ كمسودة is_ai_generated دون شواهد مختلقة).',
    descEn: 'Generate optional AI draft suggestions marked is_ai_generated with no fabricated attestations.',
  },
];

export function ApiDocsClient({ schemaJson }: { schemaJson: string }) {
  const { locale } = useApp();
  const [filter, setFilter] = useState('');
  const [copiedSchema, setCopiedSchema] = useState(false);

  const filtered = useMemo(() => {
    const q = filter.trim().toLowerCase();
    if (!q) return ENDPOINTS;
    return ENDPOINTS.filter(
      (ep) =>
        ep.path.toLowerCase().includes(q) ||
        ep.method.toLowerCase().includes(q) ||
        ep.descAr.toLowerCase().includes(q) ||
        ep.descEn.toLowerCase().includes(q)
    );
  }, [filter]);

  const handleCopySchema = async () => {
    try {
      await navigator.clipboard.writeText(schemaJson);
      setCopiedSchema(true);
      toast.success(
        locale === 'ar' ? 'تم نسخ مخطط JSON Schema' : 'JSON Schema copied'
      );
      setTimeout(() => setCopiedSchema(false), 1800);
    } catch {
      toast.error(locale === 'ar' ? 'تعذّر النسخ' : 'Could not copy');
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-3 py-5 sm:px-6 sm:py-6 lg:px-8 space-y-5">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-border pb-3">
        <div className="space-y-1">
          <p className="font-mono text-[11px] text-bronze">
            REST API v1 · ACL-ENTRY v1.0 JSON Schema
          </p>
          <h1 className="font-arabic-display text-2xl sm:text-3xl font-bold leading-snug text-foreground">
            {locale === 'ar'
              ? 'توثيق واجهة البرمجة والمخطط المعياري'
              : 'API Reference & Canonical Schema'}
          </h1>
          <p className="text-xs text-muted-foreground max-w-2xl">
            {locale === 'ar'
              ? 'جميع نقاط النهاية مصممة بعقود مستقلة عن إطار العمل الخلفي لتمكين تشغيل محوّل PostgreSQL أو FastAPI بنفس المواصفة.'
              : 'All endpoints expose backend-agnostic contracts enabling interchangeable PostgreSQL, FastAPI, or NestJS adapters.'}
          </p>
        </div>
        <div className="relative w-full sm:w-56 shrink-0">
          <Search className="absolute start-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
          <Input
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder={locale === 'ar' ? 'تصفية المسارات...' : 'Filter endpoints...'}
            className="h-8 ps-8 text-xs"
          />
        </div>
      </header>

      {/* Mobile stacked endpoint cards */}
      <div className="md:hidden space-y-2">
        {filtered.map((ep) => (
          <article
            key={`${ep.method}-${ep.path}`}
            className="rounded-lg border border-border bg-card p-3 space-y-1.5"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[11px] font-bold text-primary">
                {ep.method}
              </span>
              <span className="font-mono text-[10px] text-bronze">
                {locale === 'ar' ? ep.authAr : ep.authEn}
              </span>
            </div>
            <p dir="ltr" className="font-mono text-xs text-foreground break-all text-start">
              {ep.path}
            </p>
            <p className="text-xs text-muted-foreground leading-relaxed">
              {locale === 'ar' ? ep.descAr : ep.descEn}
            </p>
          </article>
        ))}
      </div>

      {/* Desktop compact reference table */}
      <div className="hidden md:block overflow-x-auto rounded-lg border border-border bg-card">
        <table className="w-full text-xs">
          <thead className="border-b border-border bg-muted/50 text-[11px] uppercase tracking-wide text-muted-foreground">
            <tr>
              <th className="px-3 py-2 text-start">{locale === 'ar' ? 'الطريقة' : 'Method'}</th>
              <th className="px-3 py-2 text-start">{locale === 'ar' ? 'المسار' : 'Endpoint'}</th>
              <th className="px-3 py-2 text-start">{locale === 'ar' ? 'الصلاحية' : 'Auth'}</th>
              <th className="px-3 py-2 text-start">{locale === 'ar' ? 'الوصف' : 'Description'}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/70">
            {filtered.map((ep) => (
              <tr key={`${ep.method}-${ep.path}`} className="hover:bg-muted/25 transition-colors">
                <td className="px-3 py-2 font-mono text-[11px] font-semibold text-primary whitespace-nowrap">
                  {ep.method}
                </td>
                <td dir="ltr" className="px-3 py-2 font-mono text-[11px] text-foreground text-start whitespace-nowrap">
                  {ep.path}
                </td>
                <td className="px-3 py-2 font-mono text-[11px] text-bronze whitespace-nowrap">
                  {locale === 'ar' ? ep.authAr : ep.authEn}
                </td>
                <td className="px-3 py-2 text-xs text-muted-foreground">
                  {locale === 'ar' ? ep.descAr : ep.descEn}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <section className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-foreground">
            {locale === 'ar'
              ? 'مخطط JSON Schema المعتمد (schemas/acl-entry.schema.json)'
              : 'Canonical JSON Schema (schemas/acl-entry.schema.json)'}
          </h2>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleCopySchema}
            className="h-8 text-xs"
          >
            {copiedSchema ? (
              <Check className="h-3.5 w-3.5 text-primary" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
            <span>{locale === 'ar' ? 'نسخ المخطط' : 'Copy Schema'}</span>
          </Button>
        </div>
        <pre
          dir="ltr"
          className="max-h-96 overflow-auto rounded-lg border border-border bg-card p-3 font-mono text-[11px] leading-relaxed text-foreground text-start"
        >
          {schemaJson}
        </pre>
      </section>
    </div>
  );
}
