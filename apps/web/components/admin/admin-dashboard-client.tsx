'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CheckCircle2,
  Download,
  FilePlus2,
  LogOut,
  Scale,
  ShieldAlert,
  Upload,
  UserPlus,
} from 'lucide-react';
import { toast } from 'sonner';
import { useApp } from '@/components/providers/app-providers';
import { AuthGate } from './auth-gate';
import { Button } from '@/components/ui/button';
import { Input, Textarea } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  CERTAINTY_LABELS,
  EDITORIAL_STATUS_LABELS,
  RIGHTS_STATUS_LABELS,
  ROLE_LABELS,
  SOURCE_TYPE_LABELS,
} from '@/lib/acl/constants';
import type {
  EditorialEventDTO,
  EntrySummaryDTO,
  RightsStatus,
  SourceDTO,
  SourceType,
  UserRole,
} from '@/lib/acl/types';
import type { DashboardStats } from '@/lib/services/lexicon-service';

const SAMPLE_ACL_JSON = JSON.stringify(
  {
    id: 'ACL-LEX-000101',
    schemaVersion: '1.0',
    entryType: 'word',
    lemma: {
      text: 'قَلَم',
      normalizedSearchKey: 'قلم',
      language: 'ar',
      script: 'Arab',
      displayDiacritics: true,
    },
    forms: [
      {
        id: 'ACL-FRM-000101',
        text: 'أَقْلام',
        formType: 'inflected',
        features: { number: 'plural' },
      },
    ],
    partOfSpeech: ['noun'],
    morphology: [
      {
        analysisType: 'root_pattern',
        root: 'ق ل م',
        pattern: 'فَعَل',
        confidence: 0.96,
      },
    ],
    senses: [
      {
        id: 'ACL-SNS-000101',
        label: 'أداة الكتابة',
        definition: {
          ar: 'أداة يُكتب بها أو يُرسم بها على الورق أو نحوه.',
          en: 'An instrument used for writing or drawing.',
        },
        domains: ['education'],
        status: 'draft',
      },
    ],
    etymologies: [
      {
        classification: 'disputed',
        certainty: 'E4',
        explanation: 'توجد فرضية اشتقاق سامي مشترك وأخرى تقترح الاقتراض القديم.',
      },
    ],
    editorial: {
      status: 'draft',
      history: [
        {
          status: 'draft',
          at: '2026-12-24T00:00:00Z',
          actor: 'acl-import',
          reason: 'نموذج استيراد تجريبي متوافق مع المخطط.',
        },
      ],
    },
    metadata: {
      createdAt: '2026-12-24T00:00:00Z',
      updatedAt: '2026-12-24T00:00:00Z',
      language: 'ar',
      revision: 1,
    },
  },
  null,
  2
);

function AdminDashboardInner() {
  const { user, logout, apiFetch, locale } = useApp();
  const qc = useQueryClient();

  const [statusFilter, setStatusFilter] = useState('all');
  const [importText, setImportText] = useState(SAMPLE_ACL_JSON);
  const [validationReport, setValidationReport] = useState<{
    valid: boolean;
    total: number;
    validCount: number;
    reports: Array<{ index: number; id?: string; valid: boolean; errors: Array<{ path: string; message: string }> }>;
  } | null>(null);

  // Source form state
  const [srcTitle, setSrcTitle] = useState('');
  const [srcCreator, setSrcCreator] = useState('');
  const [srcType, setSrcType] = useState<SourceType>('book');
  const [srcRights, setSrcRights] = useState<RightsStatus>('public_domain');
  const [srcCitation, setSrcCitation] = useState('');

  // New user form state
  const [uEmail, setUEmail] = useState('');
  const [uName, setUName] = useState('');
  const [uPassword, setUPassword] = useState('');
  const [uRole, setURole] = useState<UserRole>('reviewer');

  const statsQ = useQuery<DashboardStats>({
    queryKey: ['admin-stats'],
    queryFn: async () => (await apiFetch('/api/v1/stats')).json(),
  });

  const entriesQ = useQuery<{ items: EntrySummaryDTO[]; total: number }>({
    queryKey: ['admin-entries', statusFilter],
    queryFn: async () =>
      (
        await apiFetch(
          `/api/v1/entries?pageSize=100&includeUnpublished=true${statusFilter !== 'all' && statusFilter !== 'review_queue' ? `&status=${statusFilter}` : ''}`
        )
      ).json(),
  });

  const sourcesQ = useQuery<{ sources: Array<SourceDTO & { entryCount: number; attestationCount: number }> }>({
    queryKey: ['admin-sources'],
    queryFn: async () => (await apiFetch('/api/v1/sources')).json(),
  });

  const auditQ = useQuery<{
    events: EditorialEventDTO[];
    aiSuggestions: Array<{
      id: string;
      promptSummary: string;
      model: string;
      status: string;
      executionMs: number;
      createdAt: string;
    }>;
  }>({
    queryKey: ['admin-audit'],
    queryFn: async () => (await apiFetch('/api/v1/audit?limit=50')).json(),
  });

  const usersQ = useQuery<{
    users: Array<{
      id: string;
      email: string;
      displayName: string;
      role: UserRole;
      organization: string | null;
      createdAt: string;
    }>;
  }>({
    queryKey: ['admin-users'],
    queryFn: async () => {
      const res = await apiFetch('/api/v1/auth/users');
      if (!res.ok) return { users: [] };
      return res.json();
    },
  });

  const handleValidate = async () => {
    try {
      const parsed = JSON.parse(importText);
      const res = await apiFetch('/api/v1/import/validate', {
        method: 'POST',
        body: JSON.stringify(parsed),
      });
      const data = await res.json();
      setValidationReport(data);
      if (data.valid) toast.success('الملف متوافق مع مخطط ACL-ENTRY v1.0.');
      else toast.error('تم رصد أخطاء بنيوية في الملف.');
    } catch {
      toast.error('صيغة JSON غير صالحة.');
    }
  };

  const handleImport = async () => {
    try {
      const parsed = JSON.parse(importText);
      const res = await apiFetch('/api/v1/import/json', {
        method: 'POST',
        body: JSON.stringify(parsed),
      });
      const data = (await res.json()) as {
        imported?: number;
        failed?: number;
        error?: string;
      };
      if (!res.ok) {
        toast.error(data.error ?? 'فشل الاستيراد.');
        return;
      }
      toast.success(`تم استيراد ${data.imported ?? 0} مدخل (فشل: ${data.failed ?? 0}).`);
      qc.invalidateQueries({ queryKey: ['admin-entries'] });
      qc.invalidateQueries({ queryKey: ['admin-stats'] });
      qc.invalidateQueries({ queryKey: ['admin-audit'] });
    } catch {
      toast.error('صيغة JSON غير صالحة.');
    }
  };

  const handleCreateSource = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await apiFetch('/api/v1/sources', {
      method: 'POST',
      body: JSON.stringify({
        title: srcTitle,
        creator: srcCreator || null,
        sourceType: srcType,
        rightsStatus: srcRights,
        citation: srcCitation || null,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      toast.error(data.error ?? 'تعذّر إضافة المصدر.');
      return;
    }
    toast.success(`تم تسجيل المصدر ${data.source.publicId}.`);
    setSrcTitle('');
    setSrcCreator('');
    setSrcCitation('');
    qc.invalidateQueries({ queryKey: ['admin-sources'] });
    qc.invalidateQueries({ queryKey: ['admin-stats'] });
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await apiFetch('/api/v1/auth/users', {
      method: 'POST',
      body: JSON.stringify({
        email: uEmail,
        displayName: uName,
        password: uPassword,
        role: uRole,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      toast.error(data.error ?? 'تعذّر إنشاء الحساب.');
      return;
    }
    toast.success(`تم إنشاء حساب ${data.user.displayName}.`);
    setUEmail('');
    setUName('');
    setUPassword('');
    qc.invalidateQueries({ queryKey: ['admin-users'] });
  };

  const stats = statsQ.data;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-6">
        <div className="space-y-1">
          <p className="text-xs text-muted-foreground">
            {user?.displayName} · {user ? ROLE_LABELS[user.role]?.[locale] ?? user.role : ''}
          </p>
          <h1 className="font-arabic-display text-3xl font-bold text-foreground">
            {locale === 'ar' ? 'لوحة التحرير والحوكمة المعجمية' : 'Editorial & Governance Console'}
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button asChild variant="outline" size="sm">
            <Link href="/admin/reviews">
              <Scale className="h-4 w-4" />
              <span>{locale === 'ar' ? 'منصة التحكيم ومراجعة الأقران' : 'Peer Review & Arbitration'}</span>
            </Link>
          </Button>
          <Button asChild size="sm">
            <Link href="/admin/entries/new">
              <FilePlus2 className="h-4 w-4" />
              <span>{locale === 'ar' ? 'مدخل معجمي جديد' : 'New Entry'}</span>
            </Link>
          </Button>
          <Button variant="outline" size="sm" onClick={logout}>
            <LogOut className="h-3.5 w-3.5" />
            <span>{locale === 'ar' ? 'خروج' : 'Sign Out'}</span>
          </Button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 border border-border rounded-lg bg-card divide-y md:divide-y-0 md:divide-x rtl:md:divide-x-reverse divide-border">
        {[
          { label: locale === 'ar' ? 'إجمالي المداخل' : 'Entries', val: stats?.totalEntries ?? '—' },
          { label: locale === 'ar' ? 'منشور' : 'Published', val: stats?.publishedEntries ?? '—' },
          { label: locale === 'ar' ? 'مسودات' : 'Drafts', val: stats?.draftEntries ?? '—' },
          { label: locale === 'ar' ? 'قيد المراجعة/التحكيم' : 'In Review', val: stats?.awaitingReview ?? '—' },
          { label: locale === 'ar' ? 'المعاني' : 'Senses', val: stats?.totalSenses ?? '—' },
          { label: locale === 'ar' ? 'المصادر' : 'Sources', val: stats?.totalSources ?? '—' },
        ].map((k) => (
          <div key={k.label} className="p-4">
            <p className="font-mono text-2xl font-semibold tabular-nums text-foreground">
              {k.val}
            </p>
            <p className="text-xs text-muted-foreground mt-0.5">{k.label}</p>
          </div>
        ))}
      </div>

      <Tabs defaultValue="entries">
        <TabsList>
          <TabsTrigger value="entries">{locale === 'ar' ? 'المداخل وسير العمل' : 'Entries & Workflow'}</TabsTrigger>
          <TabsTrigger value="sources">{locale === 'ar' ? 'المصادر والمراجع' : 'Sources'}</TabsTrigger>
          <TabsTrigger value="import">{locale === 'ar' ? 'استيراد / تحقق JSON' : 'Import & Validate'}</TabsTrigger>
          <TabsTrigger value="users">{locale === 'ar' ? 'المستخدمون والأدوار' : 'Users & RBAC'}</TabsTrigger>
          <TabsTrigger value="audit">{locale === 'ar' ? 'سجل التدقيق والذكاء الاصطناعي' : 'Audit & AI Logs'}</TabsTrigger>
        </TabsList>

        {/* Entries Tab */}
        <TabsContent value="entries" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1 p-1 rounded-md bg-muted">
              {['all', 'review_queue', 'draft', 'under_review', 'under_arbitration', 'approved', 'published', 'deprecated'].map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setStatusFilter(s)}
                  className={`px-2.5 py-1 text-xs rounded-sm font-medium transition-colors ${statusFilter === s ? 'bg-card text-foreground shadow-xs' : 'text-muted-foreground hover:text-foreground'}`}
                >
                  {s === 'all'
                    ? locale === 'ar' ? 'الكل' : 'All'
                    : s === 'review_queue'
                      ? locale === 'ar' ? 'قيد المتابعة والجودة' : 'Review Queue'
                      : EDITORIAL_STATUS_LABELS[s as keyof typeof EDITORIAL_STATUS_LABELS]?.[locale] ?? s}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <Button asChild variant="outline" size="sm">
                <a href="/api/v1/export/json">
                  <Download className="h-3.5 w-3.5" />
                  <span>JSON</span>
                </a>
              </Button>
              <Button asChild variant="outline" size="sm">
                <a href="/api/v1/export/csv">
                  <Download className="h-3.5 w-3.5" />
                  <span>CSV</span>
                </a>
              </Button>
            </div>
          </div>

          <div className="rounded-lg border border-border bg-card overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{locale === 'ar' ? 'المعرّف' : 'ID'}</TableHead>
                  <TableHead>{locale === 'ar' ? 'اللفظ' : 'Lemma'}</TableHead>
                  <TableHead>{locale === 'ar' ? 'الجذر' : 'Root'}</TableHead>
                  <TableHead>{locale === 'ar' ? 'المعاني' : 'Senses'}</TableHead>
                  <TableHead>{locale === 'ar' ? 'جودة ACL' : 'ACL QA'}</TableHead>
                  <TableHead>{locale === 'ar' ? 'اليقين' : 'Certainty'}</TableHead>
                  <TableHead>{locale === 'ar' ? 'الحالة' : 'Status'}</TableHead>
                  <TableHead>{locale === 'ar' ? 'إجراء' : 'Action'}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(entriesQ.data?.items ?? [])
                  .filter((item) =>
                    statusFilter !== 'review_queue'
                      ? true
                      : item.editorialStatus !== 'published' || (item.qaScore ?? 100) < 80
                  )
                  .map((item) => (
                  <TableRow key={item.id}>
                    <TableCell className="font-mono text-xs tabular-nums">{item.publicId}</TableCell>
                    <TableCell className="font-arabic-display text-lg font-bold">{item.lemmaText}</TableCell>
                    <TableCell className="text-xs">{item.roots[0] ?? '—'}</TableCell>
                    <TableCell className="font-mono text-xs tabular-nums">{item.senseCount}</TableCell>
                    <TableCell className="text-xs">
                      <span
                        dir="ltr"
                        className={`font-mono font-semibold tabular-nums ${
                          item.qaTier === 'publication_grade'
                            ? 'text-primary'
                            : item.qaTier === 'review_ready'
                              ? 'text-bronze'
                              : 'text-muted-foreground'
                        }`}
                      >
                        {item.qaScore ?? '—'}%
                      </span>
                    </TableCell>
                    <TableCell className="font-mono text-xs text-bronze">
                      {item.certaintyCode ? `${item.certaintyCode} ${CERTAINTY_LABELS[item.certaintyCode].ar}` : '—'}
                    </TableCell>
                    <TableCell className="text-xs">
                      {EDITORIAL_STATUS_LABELS[item.editorialStatus]?.[locale] ?? item.editorialStatus}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Link
                          href={`/admin/entries/${encodeURIComponent(item.publicId)}`}
                          className="text-xs font-medium text-primary hover:underline"
                        >
                          {locale === 'ar' ? 'تحرير' : 'Edit'}
                        </Link>
                        <Link
                          href={`/entry/${encodeURIComponent(item.publicId)}`}
                          className="text-xs text-muted-foreground hover:text-foreground"
                        >
                          {locale === 'ar' ? 'عرض' : 'View'}
                        </Link>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </TabsContent>

        {/* Sources Tab */}
        <TabsContent value="sources" className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-4 rounded-lg border border-border bg-card p-5 space-y-4 h-fit">
            <h2 className="font-arabic-display text-xl font-bold">
              {locale === 'ar' ? 'تسجيل مصدر جديد' : 'Register New Source'}
            </h2>
            <form onSubmit={handleCreateSource} className="space-y-3">
              <div className="space-y-1">
                <Label>{locale === 'ar' ? 'عنوان المصدر' : 'Title'}</Label>
                <Input required value={srcTitle} onChange={(e) => setSrcTitle(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label>{locale === 'ar' ? 'المؤلف / الجهة' : 'Creator / Publisher'}</Label>
                <Input value={srcCreator} onChange={(e) => setSrcCreator(e.target.value)} />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <Label>{locale === 'ar' ? 'النوع' : 'Type'}</Label>
                  <Select value={srcType} onValueChange={(v) => setSrcType(v as SourceType)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {Object.entries(SOURCE_TYPE_LABELS).map(([k, v]) => (
                        <SelectItem key={k} value={k}>{v[locale]}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label>{locale === 'ar' ? 'الحقوق' : 'Rights'}</Label>
                  <Select value={srcRights} onValueChange={(v) => setSrcRights(v as RightsStatus)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {Object.entries(RIGHTS_STATUS_LABELS).map(([k, v]) => (
                        <SelectItem key={k} value={k}>{v[locale]}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-1">
                <Label>{locale === 'ar' ? 'صيغة الاستشهاد الببليوغرافي' : 'Citation'}</Label>
                <Textarea value={srcCitation} onChange={(e) => setSrcCitation(e.target.value)} />
              </div>
              <Button type="submit" className="w-full" size="sm">
                {locale === 'ar' ? 'حفظ المصدر' : 'Save Source'}
              </Button>
            </form>
          </div>
          <div className="lg:col-span-8 rounded-lg border border-border bg-card overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>ID</TableHead>
                  <TableHead>{locale === 'ar' ? 'العنوان' : 'Title'}</TableHead>
                  <TableHead>{locale === 'ar' ? 'النوع' : 'Type'}</TableHead>
                  <TableHead>{locale === 'ar' ? 'الحقوق' : 'Rights'}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(sourcesQ.data?.sources ?? []).map((s) => (
                  <TableRow key={s.id}>
                    <TableCell className="font-mono text-xs">{s.publicId}</TableCell>
                    <TableCell className="text-xs font-medium">{s.title}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">{SOURCE_TYPE_LABELS[s.sourceType]?.[locale]}</TableCell>
                    <TableCell className="text-xs text-bronze">{RIGHTS_STATUS_LABELS[s.rightsStatus]?.[locale]}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </TabsContent>

        {/* Import / Validate Tab */}
        <TabsContent value="import" className="space-y-4">
          <div className="rounded-lg border border-border bg-card p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-arabic-display text-xl font-bold">
                  {locale === 'ar' ? 'استيراد وتحقق مقابل مخطط ACL-ENTRY v1.0' : 'ACL-ENTRY v1.0 Schema Validation & Import'}
                </h2>
                <p className="text-xs text-muted-foreground">
                  {locale === 'ar'
                    ? 'يتم التحقق عبر Ajv Draft 2020-12 مباشرةً من ملف schemas/acl-entry.schema.json.'
                    : 'Validated server-side via Ajv Draft 2020-12 against schemas/acl-entry.schema.json.'}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Button variant="outline" size="sm" onClick={handleValidate}>
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>{locale === 'ar' ? 'تحقق من المخطط' : 'Validate Schema'}</span>
                </Button>
                <Button size="sm" onClick={handleImport}>
                  <Upload className="h-3.5 w-3.5" />
                  <span>{locale === 'ar' ? 'استيراد إلى قاعدة البيانات' : 'Import to DB'}</span>
                </Button>
              </div>
            </div>

            <Textarea
              dir="ltr"
              value={importText}
              onChange={(e) => setImportText(e.target.value)}
              className="min-h-[300px] font-mono text-xs text-start"
            />

            {validationReport && (
              <div className="rounded-md border border-border bg-muted/40 p-4 space-y-2 text-xs">
                <div className="flex items-center gap-2 font-semibold">
                  {validationReport.valid ? (
                    <CheckCircle2 className="h-4 w-4 text-primary" />
                  ) : (
                    <ShieldAlert className="h-4 w-4 text-destructive" />
                  )}
                  <span>
                    {validationReport.valid
                      ? `ناجح: ${validationReport.validCount} / ${validationReport.total} مدخل متوافق مع المخطط.`
                      : `فشل التحقق: ${validationReport.validCount} / ${validationReport.total} صالح.`}
                  </span>
                </div>
                {validationReport.reports
                  .filter((r) => !r.valid)
                  .map((r) => (
                    <div key={r.index} className="text-destructive font-mono" dir="ltr">
                      Entry #{r.index} ({r.id}): {r.errors.map((e) => `${e.path} ${e.message}`).join(' | ')}
                    </div>
                  ))}
              </div>
            )}
          </div>
        </TabsContent>

        {/* Users & RBAC Tab */}
        <TabsContent value="users" className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-4 rounded-lg border border-border bg-card p-5 space-y-4 h-fit">
            <h2 className="font-arabic-display text-xl font-bold flex items-center gap-2">
              <UserPlus className="h-4 w-4" />
              <span>{locale === 'ar' ? 'إضافة محرر / مراجع / محكّم' : 'Add Editorial User'}</span>
            </h2>
            <p className="text-xs text-muted-foreground">
              {locale === 'ar'
                ? 'لتحقيق قاعدة الاعتماد المستقل، أضف حساب مراجع أو محكّم منفصل عن منشئ المدخل.'
                : 'Add a separate reviewer or arbitrator account to enforce independent approval governance.'}
            </p>
            <form onSubmit={handleCreateUser} className="space-y-3">
              <div className="space-y-1">
                <Label>{locale === 'ar' ? 'الاسم الكامل' : 'Display Name'}</Label>
                <Input required value={uName} onChange={(e) => setUName(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label>{locale === 'ar' ? 'البريد الإلكتروني' : 'Email'}</Label>
                <Input type="email" dir="ltr" required value={uEmail} onChange={(e) => setUEmail(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label>{locale === 'ar' ? 'كلمة المرور (8+)' : 'Password (8+)'}</Label>
                <Input type="password" dir="ltr" minLength={8} required value={uPassword} onChange={(e) => setUPassword(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label>{locale === 'ar' ? 'الدور الصلاحي' : 'Role'}</Label>
                <Select value={uRole} onValueChange={(v) => setURole(v as UserRole)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {Object.entries(ROLE_LABELS).map(([k, v]) => (
                      <SelectItem key={k} value={k}>{v[locale]}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Button type="submit" className="w-full" size="sm">
                {locale === 'ar' ? 'إنشاء الحساب' : 'Create Account'}
              </Button>
            </form>
          </div>
          <div className="lg:col-span-8 rounded-lg border border-border bg-card overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{locale === 'ar' ? 'الاسم' : 'Name'}</TableHead>
                  <TableHead>{locale === 'ar' ? 'البريد' : 'Email'}</TableHead>
                  <TableHead>{locale === 'ar' ? 'الدور' : 'Role'}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(usersQ.data?.users ?? []).map((u) => (
                  <TableRow key={u.id}>
                    <TableCell className="text-sm font-medium">{u.displayName}</TableCell>
                    <TableCell dir="ltr" className="font-mono text-xs text-start">{u.email}</TableCell>
                    <TableCell className="text-xs text-bronze">{ROLE_LABELS[u.role]?.[locale] ?? u.role}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </TabsContent>

        {/* Audit & AI Tab */}
        <TabsContent value="audit" className="space-y-6">
          <div className="rounded-lg border border-border bg-card overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{locale === 'ar' ? 'التاريخ' : 'Date'}</TableHead>
                  <TableHead>{locale === 'ar' ? 'المدخل' : 'Entry'}</TableHead>
                  <TableHead>{locale === 'ar' ? 'الانتقال' : 'Transition'}</TableHead>
                  <TableHead>{locale === 'ar' ? 'الفاعل' : 'Actor'}</TableHead>
                  <TableHead>{locale === 'ar' ? 'ملاحظة' : 'Note'}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(auditQ.data?.events ?? []).map((ev) => (
                  <TableRow key={ev.id}>
                    <TableCell className="font-mono text-xs tabular-nums">{ev.eventAt.slice(0, 16).replace('T', ' ')}</TableCell>
                    <TableCell className="font-arabic-display text-base font-bold">{ev.entryLemma}</TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground">
                      {ev.fromStatus ? `${ev.fromStatus} → ${ev.toStatus}` : ev.toStatus ?? ev.eventType}
                    </TableCell>
                    <TableCell className="text-xs">{ev.actorName ?? '—'}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">{ev.note ?? '—'}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          <div className="rounded-lg border border-border bg-card p-5 space-y-3">
            <h3 className="font-arabic-display text-lg font-bold">
              {locale === 'ar' ? 'سجل مقترحات المساعد البحثي الآلي (مسودات فقط)' : 'AI Research Suggestion Provenance Log'}
            </h3>
            {(auditQ.data?.aiSuggestions ?? []).length === 0 ? (
              <p className="text-xs text-muted-foreground">
                {locale === 'ar'
                  ? 'لم تُسجّل مقترحات آلية بعد. لا تُنشر أي مخرجات آلية دون اعتماد بشري.'
                  : 'No AI draft suggestions recorded yet.'}
              </p>
            ) : (
              <div className="divide-y divide-border text-xs">
                {(auditQ.data?.aiSuggestions ?? []).map((ai) => (
                  <div key={ai.id} className="py-2 flex items-center justify-between gap-2">
                    <span>{ai.promptSummary} · <span className="font-mono">{ai.model}</span> · مسودة آلية</span>
                    <span className="font-mono text-muted-foreground tabular-nums">{ai.executionMs}ms</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}

export function AdminDashboardClient() {
  return (
    <AuthGate>
      <AdminDashboardInner />
    </AuthGate>
  );
}
