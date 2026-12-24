'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type SortingState,
} from '@tanstack/react-table';
import { ArrowLeft, ArrowRight, ArrowUpDown, ArrowUpLeft, ArrowUpRight, Columns2, Download } from 'lucide-react';
import { useApp } from '@/components/providers/app-providers';
import { BulkExportModal } from '@/components/research/bulk-export-modal';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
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
  CERTAINTY_LABELS,
  EDITORIAL_STATUS_LABELS,
  POS_LABELS,
  RELATION_LABELS,
} from '@/lib/acl/constants';
import type { EntryDetailDTO, EntrySummaryDTO, RelationDirection, RelationType } from '@/lib/acl/types';

interface RelationRow {
  id: string;
  relationType: RelationType;
  direction: RelationDirection;
  confidence: number | null;
  note: string | null;
  sourcePublicId: string | null;
  sourceLemma: string | null;
  targetPublicId: string | null;
  targetLemma: string | null;
}

export function ResearchPortalClient({
  entries,
  details,
  relations,
}: {
  entries: EntrySummaryDTO[];
  details: EntryDetailDTO[];
  relations: RelationRow[];
}) {
  const { locale, dir } = useApp();
  const [globalFilter, setGlobalFilter] = useState('');
  const [sorting, setSorting] = useState<SortingState>([]);
  const [certaintyFilter, setCertaintyFilter] = useState<string>('all');
  const [exportOpen, setExportOpen] = useState(false);
  const [exportSession, setExportSession] = useState(0);

  const RelationArrow = dir === 'rtl' ? ArrowLeft : ArrowRight;
  const CardArrow = dir === 'rtl' ? ArrowUpLeft : ArrowUpRight;

  const filteredEntries = useMemo(() => {
    const q = globalFilter.trim().toLowerCase();
    return entries.filter((e) => {
      if (certaintyFilter !== 'all' && e.certaintyCode !== certaintyFilter) return false;
      if (!q) return true;
      return (
        e.publicId.toLowerCase().includes(q) ||
        e.lemmaText.toLowerCase().includes(q) ||
        (e.searchKey ?? '').toLowerCase().includes(q) ||
        e.roots.some((r) => r.toLowerCase().includes(q))
      );
    });
  }, [entries, certaintyFilter, globalFilter]);

  const columns = useMemo<ColumnDef<EntrySummaryDTO>[]>(
    () => [
      {
        accessorKey: 'publicId',
        header: locale === 'ar' ? 'المعرّف' : 'ID',
        cell: ({ row }) => (
          <Link
            href={`/entry/${encodeURIComponent(row.original.publicId)}`}
            className="font-mono text-xs text-primary hover:underline tabular-nums whitespace-nowrap"
          >
            {row.original.publicId}
          </Link>
        ),
      },
      {
        accessorKey: 'lemmaText',
        header: locale === 'ar' ? 'اللفظ' : 'Lemma',
        cell: ({ row }) => (
          <span className="font-arabic-display text-lg font-bold leading-[1.55] text-foreground inline-block py-0.5">
            {row.original.lemmaText}
          </span>
        ),
      },
      {
        id: 'root',
        accessorFn: (r) => r.roots[0] ?? '—',
        header: locale === 'ar' ? 'الجذر' : 'Root',
        cell: ({ row }) =>
          row.original.roots[0] ? (
            <Link
              href={`/root/${encodeURIComponent(row.original.roots[0])}`}
              className="text-foreground hover:text-primary font-medium"
            >
              {row.original.roots[0]}
            </Link>
          ) : (
            <span className="text-muted-foreground text-xs">
              {locale === 'ar' ? 'دون جذر' : 'None'}
            </span>
          ),
      },
      {
        id: 'pos',
        accessorFn: (r) => r.partOfSpeech.map((p) => POS_LABELS[p]?.[locale] ?? p).join(' / '),
        header: locale === 'ar' ? 'القسم' : 'POS',
        cell: ({ getValue }) => <span className="text-xs text-muted-foreground">{String(getValue())}</span>,
      },
      {
        accessorKey: 'certaintyCode',
        header: locale === 'ar' ? 'اليقين' : 'Certainty',
        cell: ({ row }) => {
          const code = row.original.certaintyCode;
          if (!code) return <span className="text-muted-foreground">—</span>;
          return (
            <span className="font-mono text-xs font-semibold text-bronze tabular-nums whitespace-nowrap">
              {code} · {CERTAINTY_LABELS[code]?.[locale]}
            </span>
          );
        },
      },
      {
        accessorKey: 'senseCount',
        header: locale === 'ar' ? 'المعاني' : 'Senses',
        cell: ({ row }) => <span className="font-mono text-xs tabular-nums">{row.original.senseCount}</span>,
      },
      {
        accessorKey: 'formCount',
        header: locale === 'ar' ? 'الصيغ' : 'Forms',
        cell: ({ row }) => <span className="font-mono text-xs tabular-nums">{row.original.formCount}</span>,
      },
      {
        accessorKey: 'editorialStatus',
        header: locale === 'ar' ? 'الحالة' : 'Status',
        cell: ({ row }) => (
          <span className="text-xs text-foreground whitespace-nowrap">
            {EDITORIAL_STATUS_LABELS[row.original.editorialStatus]?.[locale] ?? row.original.editorialStatus}
          </span>
        ),
      },
    ],
    [locale]
  );

  const table = useReactTable({
    data: filteredEntries,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
  });

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8 space-y-8 sm:space-y-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-border/80 pb-6">
        <div className="space-y-1.5 sm:space-y-2">
          <p className="text-xs font-medium text-bronze">
            {locale === 'ar' ? 'بوابة الباحثين والتحليل المعجمي' : 'Lexicographic Research Portal'}
          </p>
          <h1 className="font-arabic-display text-3xl sm:text-4xl font-bold leading-[1.45] text-foreground">
            {locale === 'ar' ? 'فحص الأدلة والعلاقات والتصدير البحثي' : 'Evidence Matrix & Relation Explorer'}
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button asChild variant="outline" size="sm" className="h-9">
            <Link href="/compare?ids=ACL-LEX-000012,ACL-LEX-000001">
              <Columns2 className="h-3.5 w-3.5" />
              <span>{locale === 'ar' ? 'مقارنة المداخل / E4' : 'Compare / E4'}</span>
            </Link>
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={() => {
              setExportSession((k) => k + 1);
              setExportOpen(true);
            }}
            className="h-9 font-semibold"
          >
            <Download className="h-3.5 w-3.5" />
            <span>
              {locale === 'ar'
                ? 'تصدير البيانات (JSON / CSV)'
                : 'Bulk Export (JSON / CSV)'}
            </span>
          </Button>
        </div>
      </div>

      <Tabs defaultValue="matrix">
        <TabsList>
          <TabsTrigger value="matrix">
            {locale === 'ar' ? `مصفوفة المداخل والأدلة (${filteredEntries.length})` : `Entry Matrix (${filteredEntries.length})`}
          </TabsTrigger>
          <TabsTrigger value="relations">
            {locale === 'ar' ? `شبكة العلاقات الدلالية (${relations.length})` : `Semantic Relations (${relations.length})`}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="matrix" className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <Input
              value={globalFilter}
              onChange={(e) => setGlobalFilter(e.target.value)}
              placeholder={locale === 'ar' ? 'تصفية فورية للجدول...' : 'Filter entries...'}
              className="sm:max-w-sm"
            />
            <div className="flex items-center gap-1 p-1 rounded-lg border border-border/60 bg-muted overflow-x-auto no-scrollbar max-w-full w-fit">
              {['all', 'E1', 'E2', 'E3', 'E4', 'E5'].map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCertaintyFilter(c)}
                  className={`min-h-[34px] px-3 py-1 text-xs rounded-md font-medium whitespace-nowrap shrink-0 transition-all ${certaintyFilter === c ? 'bg-card text-foreground shadow-xs' : 'text-muted-foreground hover:text-foreground'}`}
                >
                  {c === 'all' ? (locale === 'ar' ? 'الكل' : 'All') : c}
                </button>
              ))}
            </div>
          </div>

          {/* Mobile Stacked Cards */}
          <div className="md:hidden space-y-2.5">
            {filteredEntries.length === 0 ? (
              <div className="rounded-xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">
                {locale === 'ar' ? 'لا توجد نتائج مطابقة.' : 'No matching rows.'}
              </div>
            ) : (
              filteredEntries.map((entry) => (
                <Link
                  key={entry.id}
                  href={`/entry/${encodeURIComponent(entry.publicId)}`}
                  className="block rounded-xl border border-border bg-card p-4 shadow-xs transition-all active:scale-[0.985] active:bg-muted/35 space-y-2"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-mono text-[11px] text-muted-foreground tabular-nums">
                        {entry.publicId}
                      </p>
                      <p className="font-arabic-display text-2xl font-bold leading-[1.45] text-foreground">
                        {entry.lemmaText}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {entry.certaintyCode && (
                        <span className="font-mono text-xs font-semibold text-bronze tabular-nums">
                          {entry.certaintyCode}
                        </span>
                      )}
                      <CardArrow aria-hidden="true" className="h-4 w-4 text-muted-foreground" />
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground pt-2 border-t border-border/60">
                    <span>
                      {entry.roots[0] ? entry.roots[0] : locale === 'ar' ? 'دون جذر' : 'No root'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">
                      {locale === 'ar'
                        ? entry.senseCount === 1
                          ? 'معنى واحد'
                          : entry.senseCount === 2
                            ? 'معنيان'
                            : `${entry.senseCount} معانٍ`
                        : `${entry.senseCount} ${entry.senseCount === 1 ? 'sense' : 'senses'}`}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">
                      {locale === 'ar'
                        ? entry.formCount === 1
                          ? 'صيغة واحدة'
                          : entry.formCount === 2
                            ? 'صيغتان'
                            : `${entry.formCount} صيغ`
                        : `${entry.formCount} ${entry.formCount === 1 ? 'form' : 'forms'}`}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="text-foreground font-medium">
                      {EDITORIAL_STATUS_LABELS[entry.editorialStatus]?.[locale] ?? entry.editorialStatus}
                    </span>
                  </div>
                </Link>
              ))
            )}
          </div>

          {/* Desktop TanStack Table */}
          <div className="hidden md:block rounded-xl border border-border bg-card shadow-xs overflow-hidden">
            <Table>
              <TableHeader>
                {table.getHeaderGroups().map((hg) => (
                  <TableRow key={hg.id}>
                    {hg.headers.map((header) => (
                      <TableHead key={header.id}>
                        <button
                          type="button"
                          onClick={header.column.getToggleSortingHandler()}
                          className="inline-flex items-center gap-1 hover:text-foreground"
                        >
                          {flexRender(header.column.columnDef.header, header.getContext())}
                          <ArrowUpDown className="h-3 w-3 opacity-50" />
                        </button>
                      </TableHead>
                    ))}
                  </TableRow>
                ))}
              </TableHeader>
              <TableBody>
                {table.getRowModel().rows.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={columns.length} className="text-center py-8 text-muted-foreground">
                      {locale === 'ar' ? 'لا توجد نتائج مطابقة.' : 'No matching rows.'}
                    </TableCell>
                  </TableRow>
                ) : (
                  table.getRowModel().rows.map((row) => (
                    <TableRow key={row.id}>
                      {row.getVisibleCells().map((cell) => (
                        <TableCell key={cell.id}>
                          {flexRender(cell.column.columnDef.cell, cell.getContext())}
                        </TableCell>
                      ))}
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </TabsContent>

        <TabsContent value="relations">
          {/* Mobile Relation Cards */}
          <div className="md:hidden space-y-2.5">
            {relations.map((r) => (
              <div
                key={r.id}
                className="rounded-xl border border-border bg-card p-3.5 shadow-xs space-y-2"
              >
                <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
                  {r.sourcePublicId ? (
                    <Link
                      href={`/entry/${encodeURIComponent(r.sourcePublicId)}`}
                      className="inline-flex min-h-[44px] min-w-0 items-center justify-start rounded-lg px-2 font-arabic-display text-lg font-bold text-primary hover:bg-muted/50 active:bg-muted active:scale-[0.97] transition-all truncate"
                    >
                      {r.sourceLemma}
                    </Link>
                  ) : (
                    <span className="px-2 text-muted-foreground">—</span>
                  )}
                  <div className="flex flex-col items-center gap-0.5 text-[10px] text-muted-foreground px-1">
                    <span className="whitespace-nowrap">
                      {RELATION_LABELS[r.relationType]?.[locale] ?? r.relationType}
                    </span>
                    <RelationArrow aria-hidden="true" className="h-3.5 w-3.5 text-bronze" />
                  </div>
                  {r.targetPublicId ? (
                    <Link
                      href={`/entry/${encodeURIComponent(r.targetPublicId)}`}
                      className="inline-flex min-h-[44px] min-w-0 items-center justify-end rounded-lg px-2 font-arabic-display text-lg font-bold text-primary hover:bg-muted/50 active:bg-muted active:scale-[0.97] transition-all truncate"
                    >
                      {r.targetLemma}
                    </Link>
                  ) : (
                    <span className="px-2 text-end text-muted-foreground">—</span>
                  )}
                </div>
                {r.note && (
                  <p className="text-xs text-muted-foreground pt-2 border-t border-border/60">
                    {r.note}
                  </p>
                )}
              </div>
            ))}
          </div>

          {/* Desktop Relation Table */}
          <div className="hidden md:block rounded-xl border border-border bg-card shadow-xs overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{locale === 'ar' ? 'المدخل المصدر' : 'Source Entry'}</TableHead>
                  <TableHead>{locale === 'ar' ? 'نوع العلاقة' : 'Relation Type'}</TableHead>
                  <TableHead>{locale === 'ar' ? 'المدخل الهدف' : 'Target Entry'}</TableHead>
                  <TableHead>{locale === 'ar' ? 'الاتجاه' : 'Direction'}</TableHead>
                  <TableHead>{locale === 'ar' ? 'ملاحظة' : 'Note'}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {relations.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell>
                      {r.sourcePublicId ? (
                        <Link href={`/entry/${encodeURIComponent(r.sourcePublicId)}`} className="font-arabic-display text-lg font-bold text-primary hover:underline">
                          {r.sourceLemma}
                        </Link>
                      ) : '—'}
                    </TableCell>
                    <TableCell className="text-xs font-medium text-foreground">
                      {RELATION_LABELS[r.relationType]?.[locale] ?? r.relationType}
                    </TableCell>
                    <TableCell>
                      {r.targetPublicId ? (
                        <Link href={`/entry/${encodeURIComponent(r.targetPublicId)}`} className="font-arabic-display text-lg font-bold text-primary hover:underline">
                          {r.targetLemma}
                        </Link>
                      ) : '—'}
                    </TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground">{r.direction}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">{r.note ?? '—'}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </TabsContent>
      </Tabs>

      <BulkExportModal
        key={exportSession}
        open={exportOpen}
        onOpenChange={setExportOpen}
        entries={entries}
        details={details}
        relations={relations}
        initialQuery={globalFilter}
        initialCertainty={certaintyFilter}
      />
    </div>
  );
}
