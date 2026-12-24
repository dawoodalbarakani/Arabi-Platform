'use client';

import React, { useMemo, useState } from 'react';
import { Check, Copy, Download, FileCode2, Quote } from 'lucide-react';
import { toast } from 'sonner';
import { useApp } from '@/components/providers/app-providers';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  buildEntryCitations,
  getCitationFilename,
  type CitationFormat,
} from '@/lib/acl/citations';
import type { EntryDetailDTO } from '@/lib/acl/types';

interface CitationSheetProps {
  entry: EntryDetailDTO;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const FORMAT_EXT_LABEL: Record<CitationFormat, string> = {
  bibtex: '.bib',
  apa: '.txt',
  chicago: '.txt',
  ris: '.ris',
};

const FORMAT_MIME: Record<CitationFormat, string> = {
  bibtex: 'application/x-bibtex;charset=utf-8',
  apa: 'text/plain;charset=utf-8',
  chicago: 'text/plain;charset=utf-8',
  ris: 'application/x-research-info-systems;charset=utf-8',
};

export function CitationSheet({ entry, open, onOpenChange }: CitationSheetProps) {
  const { locale, dir } = useApp();
  const [format, setFormat] = useState<CitationFormat>('bibtex');
  const [copiedFormat, setCopiedFormat] = useState<CitationFormat | null>(null);

  const bundle = useMemo(() => {
    const baseUrl =
      typeof window !== 'undefined'
        ? window.location.origin
        : 'https://arabic-comprehensive-lexicon.org';
    return buildEntryCitations(entry, { baseUrl });
  }, [entry]);

  const copyTextForFormat = async (targetFormat: CitationFormat) => {
    try {
      await navigator.clipboard.writeText(bundle[targetFormat]);
      setCopiedFormat(targetFormat);
      setFormat(targetFormat);
      toast.success(
        locale === 'ar'
          ? `تم نسخ الإحالة بصيغة ${targetFormat.toUpperCase()}`
          : `Copied ${targetFormat.toUpperCase()} citation`
      );
      setTimeout(() => setCopiedFormat(null), 1800);
    } catch {
      toast.error(
        locale === 'ar' ? 'تعذّر النسخ إلى الحافظة' : 'Could not copy to clipboard'
      );
    }
  };

  const handleDownload = (targetFormat: CitationFormat) => {
    const filename = getCitationFilename(entry, targetFormat);
    const blob = new Blob([bundle[targetFormat] + '\n'], {
      type: FORMAT_MIME[targetFormat],
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = filename;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
    toast.success(
      locale === 'ar' ? `تم تنزيل ${filename}` : `Downloaded ${filename}`
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        dir={dir}
        closeLabel={locale === 'ar' ? 'إغلاق نافذة الإحالة' : 'Close citation dialog'}
        className="max-w-xl gap-3.5 p-4 sm:p-5"
      >
        <DialogHeader className="pe-8">
          <DialogTitle className="flex items-center gap-2 font-arabic-display text-lg font-bold">
            <Quote className="h-4 w-4 text-primary shrink-0" />
            <span>
              {locale === 'ar'
                ? 'تصدير الإحالة الأكاديمية المرجعية'
                : 'Academic Citation Exporter'}
            </span>
          </DialogTitle>
          <DialogDescription className="text-xs leading-relaxed">
            <span className="font-arabic-display font-bold text-foreground">
              {entry.lemma.textOriginal}
            </span>
            <span className="mx-1.5" aria-hidden="true">
              ·
            </span>
            <span dir="ltr" className="font-mono tabular-nums">
              {entry.publicId} (v{entry.versionNo})
            </span>
          </DialogDescription>
        </DialogHeader>

        {/* One-Click BibTeX & APA Quick Copy Actions */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <Button
            type="button"
            variant="default"
            size="sm"
            onClick={() => copyTextForFormat('bibtex')}
            className="h-10 gap-2 text-xs font-semibold justify-center"
          >
            {copiedFormat === 'bibtex' ? (
              <Check className="h-4 w-4" />
            ) : (
              <Copy className="h-4 w-4" />
            )}
            <span>
              {copiedFormat === 'bibtex'
                ? locale === 'ar'
                  ? 'نُسخ BibTeX!'
                  : 'BibTeX Copied!'
                : locale === 'ar'
                  ? 'نسخ BibTeX بنقرة واحدة'
                  : 'One-Click Copy BibTeX'}
            </span>
          </Button>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => copyTextForFormat('apa')}
            className="h-10 gap-2 text-xs font-semibold justify-center border border-bronze/35"
          >
            {copiedFormat === 'apa' ? (
              <Check className="h-4 w-4" />
            ) : (
              <Copy className="h-4 w-4" />
            )}
            <span>
              {copiedFormat === 'apa'
                ? locale === 'ar'
                  ? 'نُسخ APA 7!'
                  : 'APA 7 Copied!'
                : locale === 'ar'
                  ? 'نسخ APA 7 بنقرة واحدة'
                  : 'One-Click Copy APA'}
            </span>
          </Button>
        </div>

        <Tabs
          value={format}
          onValueChange={(value) => setFormat(value as CitationFormat)}
          className="space-y-2.5"
        >
          <TabsList className="grid w-full grid-cols-4 h-9">
            <TabsTrigger value="bibtex" className="text-xs font-mono">
              BibTeX
            </TabsTrigger>
            <TabsTrigger value="apa" className="text-xs font-mono">
              APA 7
            </TabsTrigger>
            <TabsTrigger value="chicago" className="text-xs font-mono">
              Chicago 17
            </TabsTrigger>
            <TabsTrigger value="ris" className="text-xs font-mono">
              RIS
            </TabsTrigger>
          </TabsList>

          {(['bibtex', 'apa', 'chicago', 'ris'] as const).map((tabKey) => (
            <TabsContent key={tabKey} value={tabKey} className="mt-0">
              <pre
                dir="ltr"
                className="overflow-x-auto rounded-lg border border-border bg-muted/40 p-3 font-mono text-[11px] leading-relaxed text-foreground whitespace-pre-wrap break-words max-h-52 text-left"
              >
                {bundle[tabKey]}
              </pre>
            </TabsContent>
          ))}
        </Tabs>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-2.5 border-t border-border">
          <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
            <FileCode2 className="h-3.5 w-3.5 shrink-0 text-bronze" />
            <span className="font-mono" dir="ltr">
              {bundle.citeKey}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => handleDownload(format)}
              className="flex-1 sm:flex-none h-9 text-xs"
            >
              <Download className="h-3.5 w-3.5" />
              <span dir="ltr">{FORMAT_EXT_LABEL[format]}</span>
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => copyTextForFormat(format)}
              className="flex-1 sm:flex-none h-9 text-xs"
            >
              {copiedFormat === format ? (
                <Check className="h-3.5 w-3.5" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
              <span>{locale === 'ar' ? 'نسخ الحالي' : 'Copy Active'}</span>
            </Button>
            <Button asChild variant="outline" size="sm" className="h-9 text-xs">
              <a href={`/api/v1/export/json?id=${encodeURIComponent(entry.publicId)}`}>
                JSON
              </a>
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
