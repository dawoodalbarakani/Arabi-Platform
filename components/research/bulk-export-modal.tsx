'use client';

import React, { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Database,
  Download,
  FileJson,
  FileSpreadsheet,
} from 'lucide-react';
import { useApp } from '@/components/providers/app-providers';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import {
  BULK_CSV_COLUMNS,
  buildBulkCsvString,
  buildBulkJsonString,
  DEFAULT_CSV_COLUMNS,
  filterExportEntries,
  formatByteSize,
  type BulkExportFormat,
  type CsvColumnId,
  type JsonStructureMode,
} from '@/lib/acl/bulk-export';
import type { EntryDetailDTO, EntrySummaryDTO } from '@/lib/acl/types';
import { cn } from '@/lib/utils';

interface BulkExportModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  entries: EntrySummaryDTO[];
  details: EntryDetailDTO[];
  relations: unknown[];
  initialQuery?: string;
  initialCertainty?: string;
}

export function BulkExportModal({
  open,
  onOpenChange,
  entries,
  details,
  relations,
  initialQuery = '',
  initialCertainty = 'all',
}: BulkExportModalProps) {
  const { locale, dir } = useApp();
  const [format, setFormat] = useState<BulkExportFormat>('json');
  const [query, setQuery] = useState(initialQuery);
  const [certainty, setCertainty] = useState(initialCertainty);
  const [includeUnpublished, setIncludeUnpublished] = useState(true);

  // JSON options
  const [jsonMode, setJsonMode] = useState<JsonStructureMode>('full_acl');
  const [prettyJson, setPrettyJson] = useState(true);
  const [includeRelations, setIncludeRelations] = useState(true);

  // CSV options
  const [selectedColumns, setSelectedColumns] = useState<CsvColumnId[]>(DEFAULT_CSV_COLUMNS);
  const [includeBom, setIncludeBom] = useState(true);

  const [copied, setCopied] = useState(false);

  const detailsMap = useMemo(() => {
    const map = new Map<string, EntryDetailDTO>();
    for (const d of details) {
      map.set(d.id, d);
    }
    return map;
  }, [details]);

  const filteredSummaries = useMemo(
    () =>
      filterExportEntries(entries, {
        query,
        certainty,
        includeUnpublished,
      }),
    [entries, query, certainty, includeUnpublished]
  );

  const filteredDetails = useMemo(
    () =>
      filteredSummaries
        .map((s) => detailsMap.get(s.id))
        .filter((d): d is EntryDetailDTO => Boolean(d)),
    [filteredSummaries, detailsMap]
  );

  const outputText = useMemo(() => {
    if (format === 'csv') {
      return buildBulkCsvString(filteredSummaries, selectedColumns, {
        includeBom,
      });
    }
    return buildBulkJsonString({
      details: filteredDetails,
      summaries: filteredSummaries,
      relations,
      mode: jsonMode,
      pretty: prettyJson,
      includeRelations,
    });
  }, [
    format,
    filteredSummaries,
    filteredDetails,
    selectedColumns,
    includeBom,
    relations,
    jsonMode,
    prettyJson,
    includeRelations,
  ]);

  const byteSize = useMemo(() => {
    if (typeof TextEncoder !== 'undefined') {
      return new TextEncoder().encode(outputText).length;
    }
    return outputText.length;
  }, [outputText]);

  const previewText = useMemo(() => {
    const clean = outputText.replace(/^\uFEFF/, '');
    const lines = clean.split('\n');
    const head = lines.slice(0, 14).join('\n');
    return lines.length > 14 ? `${head}\n… (${lines.length - 14} more lines)` : head;
  }, [outputText]);

  const downloadHref = useMemo(() => {
    const params = new URLSearchParams();
    if (query.trim()) params.set('q', query.trim());
    if (certainty !== 'all') params.set('certainty', certainty);
    if (!includeUnpublished) params.set('includeUnpublished', '0');

    if (format === 'csv') {
      params.set('columns', selectedColumns.join(','));
      return `/api/v1/export/csv?${params.toString()}`;
    }

    params.set('mode', jsonMode);
    if (!prettyJson) params.set('pretty', '0');
    if (includeRelations) params.set('includeRelations', '1');
    return `/api/v1/export/json?${params.toString()}`;
  }, [
    format,
    query,
    certainty,
    includeUnpublished,
    selectedColumns,
    jsonMode,
    prettyJson,
    includeRelations,
  ]);

  const downloadFilename =
    format === 'csv'
      ? 'acl-lexicon-export.csv'
      : jsonMode === 'ndjson'
        ? 'acl-lexicon-export.ndjson'
        : 'acl-lexicon-export.json';

  const toggleCsvCol = (colId: CsvColumnId) => {
    setSelectedColumns((prev) => {
      if (prev.includes(colId)) {
        return prev.length > 1 ? prev.filter((c) => c !== colId) : prev;
      }
      return [...prev, colId];
    });
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(outputText);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors in constrained browsers
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        dir={dir}
        data-testid="bulk-export-modal"
        closeLabel={locale === 'ar' ? 'إغلاق نافذة التصدير' : 'Close export dialog'}
        className="max-w-3xl max-h-[90vh] overflow-y-auto overflow-x-hidden p-4 sm:p-6 gap-4"
      >
        <div className="min-w-0 flex flex-col gap-4">
        <DialogHeader className="pe-8 text-start">
          <div className="flex items-center gap-2 text-[11px] font-mono text-bronze">
            <Database className="h-3.5 w-3.5" />
            <span>
              {locale === 'ar'
                ? 'تصدير البيانات البحثية · ACL-DATA v1.0'
                : 'BULK RESEARCH EXPORT · ACL-DATA v1.0'}
            </span>
          </div>
          <DialogTitle className="font-arabic-display text-xl sm:text-2xl font-bold">
            {locale === 'ar'
              ? 'تصدير مجموعة بيانات المعجم (JSON / CSV)'
              : 'Bulk Lexicon Data Exporter (JSON & CSV)'}
          </DialogTitle>
          <DialogDescription className="text-xs">
            {locale === 'ar'
              ? 'خصّص نطاق المداخل ودرجات اليقين والحقول المطلوبة ثم عاين البنية قبل التنزيل أو النسخ.'
              : 'Filter entries by certainty or query, choose JSON schema or CSV columns, inspect live output, and download.'}
          </DialogDescription>
        </DialogHeader>

        {/* Format Switcher */}
        <div
          role="tablist"
          aria-label={locale === 'ar' ? 'صيغة التصدير' : 'Export format'}
          className="grid grid-cols-2 gap-2 rounded-lg border border-border bg-muted/45 p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={format === 'json'}
            onClick={() => setFormat('json')}
            className={cn(
              'min-h-[40px] inline-flex items-center justify-center gap-2 rounded-md px-3 text-xs font-semibold transition-colors',
              format === 'json'
                ? 'bg-card text-foreground shadow-xs'
                : 'text-muted-foreground hover:text-foreground'
            )}
          >
            <FileJson className="h-4 w-4 text-primary shrink-0" />
            <span>{locale === 'ar' ? 'ملف JSON / NDJSON' : 'ACL JSON / NDJSON'}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={format === 'csv'}
            onClick={() => setFormat('csv')}
            className={cn(
              'min-h-[40px] inline-flex items-center justify-center gap-2 rounded-md px-3 text-xs font-semibold transition-colors',
              format === 'csv'
                ? 'bg-card text-foreground shadow-xs'
                : 'text-muted-foreground hover:text-foreground'
            )}
          >
            <FileSpreadsheet className="h-4 w-4 text-bronze shrink-0" />
            <span>{locale === 'ar' ? 'جدول CSV (UTF-8)' : 'CSV Spreadsheet (UTF-8)'}</span>
          </button>
        </div>

        {/* Scope & Filter Controls */}
        <div className="rounded-lg border border-border bg-muted/20 p-3.5 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="bulk-export-query" className="text-xs font-semibold">
                {locale === 'ar' ? 'تصفية المداخل (لفظ / جذر / معرّف)' : 'Filter Scope (lemma, root, ID)'}
              </Label>
              <Input
                id="bulk-export-query"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={locale === 'ar' ? 'اتركه فارغاً لتصدير الكل...' : 'Leave blank to export all...'}
                className="h-9 text-xs"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">
                {locale === 'ar' ? 'تصفية درجة اليقين (E1–E5)' : 'Certainty Filter (E1–E5)'}
              </Label>
              <div className="flex items-center gap-1 overflow-x-auto no-scrollbar rounded-md border border-border bg-card p-0.5">
                {['all', 'E1', 'E2', 'E3', 'E4', 'E5'].map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setCertainty(c)}
                    className={cn(
                      'min-h-[32px] flex-1 rounded px-2 text-xs font-medium transition-colors whitespace-nowrap',
                      certainty === c
                        ? 'bg-primary text-primary-foreground font-semibold'
                        : 'text-muted-foreground hover:text-foreground'
                    )}
                  >
                    {c === 'all' ? (locale === 'ar' ? 'الكل' : 'All') : c}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 pt-1 border-t border-border/60">
            <Label htmlFor="bulk-include-drafts" className="text-xs text-foreground cursor-pointer">
              {locale === 'ar'
                ? 'تضمين المسودات والمداخل قيد التحكيم والمراجعة'
                : 'Include draft, review, and E4 arbitration entries'}
            </Label>
            <Switch
              id="bulk-include-drafts"
              checked={includeUnpublished}
              onCheckedChange={setIncludeUnpublished}
            />
          </div>
        </div>

        {/* Format-Specific Configuration */}
        {format === 'json' ? (
          <div className="rounded-lg border border-border bg-card p-3.5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-foreground">
                {locale === 'ar' ? 'بنية ملف JSON' : 'JSON Schema Mode'}
              </span>
              <div className="flex flex-wrap items-center gap-1 rounded-md border border-border bg-muted/40 p-0.5">
                {(
                  [
                    ['full_acl', locale === 'ar' ? 'مواصفة ACL الكاملة' : 'Full ACL v1.0'],
                    ['compact', locale === 'ar' ? 'ملخص مضغوط' : 'Compact Summary'],
                    ['ndjson', 'NDJSON'],
                  ] as const
                ).map(([modeId, modeLabel]) => (
                  <button
                    key={modeId}
                    type="button"
                    onClick={() => setJsonMode(modeId)}
                    className={cn(
                      'min-h-[32px] rounded px-2.5 text-xs font-medium transition-colors whitespace-nowrap',
                      jsonMode === modeId
                        ? 'bg-card text-foreground shadow-xs font-semibold'
                        : 'text-muted-foreground hover:text-foreground'
                    )}
                  >
                    {modeLabel}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-border/60">
              <div className="flex items-center justify-between gap-2">
                <Label htmlFor="bulk-json-pretty" className="text-xs cursor-pointer">
                  {locale === 'ar' ? 'تنسيق مقروء (Pretty Print)' : 'Pretty-print (2-space indent)'}
                </Label>
                <Switch
                  id="bulk-json-pretty"
                  disabled={jsonMode === 'ndjson'}
                  checked={prettyJson && jsonMode !== 'ndjson'}
                  onCheckedChange={setPrettyJson}
                />
              </div>
              <div className="flex items-center justify-between gap-2">
                <Label htmlFor="bulk-json-relations" className="text-xs cursor-pointer">
                  {locale === 'ar' ? 'إرفاق شبكة العلاقات الدلالية' : 'Bundle semantic relations graph'}
                </Label>
                <Switch
                  id="bulk-json-relations"
                  disabled={jsonMode === 'ndjson'}
                  checked={includeRelations && jsonMode !== 'ndjson'}
                  onCheckedChange={setIncludeRelations}
                />
              </div>
            </div>
          </div>
        ) : (
          <div className="rounded-lg border border-border bg-card p-3.5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-foreground">
                {locale === 'ar'
                  ? `الأعمدة المصدّرة (${selectedColumns.length} / ${BULK_CSV_COLUMNS.length})`
                  : `Exported Columns (${selectedColumns.length} / ${BULK_CSV_COLUMNS.length})`}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedColumns(BULK_CSV_COLUMNS.map((c) => c.id))}
                  className="text-[11px] font-medium text-primary hover:underline"
                >
                  {locale === 'ar' ? 'تحديد الكل' : 'Select All'}
                </button>
                <span aria-hidden="true" className="text-muted-foreground">·</span>
                <button
                  type="button"
                  onClick={() => setSelectedColumns(DEFAULT_CSV_COLUMNS)}
                  className="text-[11px] font-medium text-muted-foreground hover:text-foreground hover:underline"
                >
                  {locale === 'ar' ? 'الأساسية' : 'Default Core'}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
              {BULK_CSV_COLUMNS.map((col) => {
                const checked = selectedColumns.includes(col.id);
                const cid = `bulk-col-${col.id}`;
                return (
                  <label
                    key={col.id}
                    htmlFor={cid}
                    className="flex items-center gap-2 rounded-md border border-border/70 bg-muted/20 px-2.5 py-1.5 text-[11px] cursor-pointer hover:border-primary/40"
                  >
                    <Checkbox
                      id={cid}
                      checked={checked}
                      onCheckedChange={() => toggleCsvCol(col.id)}
                    />
                    <span className="truncate text-foreground">
                      {locale === 'ar' ? col.labelAr : col.labelEn}
                    </span>
                  </label>
                );
              })}
            </div>

            <div className="flex items-center justify-between gap-2 pt-2 border-t border-border/60">
              <Label htmlFor="bulk-csv-bom" className="text-xs cursor-pointer">
                {locale === 'ar'
                  ? 'إضافة علامة UTF-8 BOM لضمان عرض العربية في Excel'
                  : 'Include UTF-8 BOM for Microsoft Excel Arabic support'}
              </Label>
              <Switch
                id="bulk-csv-bom"
                checked={includeBom}
                onCheckedChange={setIncludeBom}
              />
            </div>
          </div>
        )}

        {/* Live Output Metrics & Preview */}
        <div className="min-w-0 space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground font-mono tabular-nums">
            <span data-testid="bulk-export-count">
              {locale === 'ar'
                ? `السجلات المطابقة: ${filteredSummaries.length}`
                : `Matching records: ${filteredSummaries.length}`}
            </span>
            <span data-testid="bulk-export-size">
              {locale === 'ar'
                ? `الحجم المقدّر: ${formatByteSize(byteSize)}`
                : `Estimated size: ${formatByteSize(byteSize)}`}
            </span>
          </div>
          <pre
            dir="ltr"
            data-testid="bulk-export-preview"
            className="max-h-44 w-full max-w-full overflow-auto rounded-lg border border-border bg-muted/35 p-3 font-mono text-[11px] leading-relaxed text-foreground text-left"
          >
            {previewText}
          </pre>
        </div>

        <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-2 pt-1">
          <Button
            type="button"
            variant="outline"
            onClick={handleCopy}
            disabled={filteredSummaries.length === 0}
            className="min-h-[40px] text-xs"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
            <span>
              {copied
                ? locale === 'ar'
                  ? 'تم نسخ المخرج الكامل'
                  : 'Copied Full Output'
                : locale === 'ar'
                  ? 'نسخ المخرج إلى الحافظة'
                  : 'Copy Output'}
            </span>
          </Button>

          <Button
            asChild
            disabled={filteredSummaries.length === 0}
            className="min-h-[40px] text-xs font-semibold"
          >
            <a href={downloadHref} download={downloadFilename}>
              <Download className="h-3.5 w-3.5" />
              <span>
                {format === 'csv'
                  ? locale === 'ar'
                    ? `تنزيل ملف CSV (${filteredSummaries.length} سجل)`
                    : `Download CSV (${filteredSummaries.length} rows)`
                  : jsonMode === 'ndjson'
                    ? locale === 'ar'
                      ? `تنزيل ملف NDJSON (${filteredSummaries.length})`
                      : `Download NDJSON (${filteredSummaries.length})`
                    : locale === 'ar'
                      ? `تنزيل ملف JSON (${filteredSummaries.length} مدخل)`
                      : `Download JSON (${filteredSummaries.length} entries)`}
              </span>
            </a>
          </Button>
        </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
