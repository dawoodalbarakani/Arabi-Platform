'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowUpLeft, ArrowUpRight, Bookmark, Check, Copy, Volume2 } from 'lucide-react';
import { toast } from 'sonner';
import { useApp } from '@/components/providers/app-providers';
import { PronunciationModal } from '@/components/lexicon/pronunciation-modal';
import {
  CERTAINTY_LABELS,
  EDITORIAL_STATUS_LABELS,
  POS_LABELS,
} from '@/lib/acl/constants';
import type { EntrySummaryDTO } from '@/lib/acl/types';
import { cn } from '@/lib/utils';

export function EntryRowCard({ entry }: { entry: EntrySummaryDTO }) {
  const { locale, dir, isEntrySaved, toggleSavedEntry } = useApp();
  const [copied, setCopied] = useState(false);
  const [pronunciationOpen, setPronunciationOpen] = useState(false);

  const saved = isEntrySaved(entry.publicId);
  const statusLabel = EDITORIAL_STATUS_LABELS[entry.editorialStatus]?.[locale] ?? entry.editorialStatus;
  const posLabel = entry.partOfSpeech
    .map((p) => POS_LABELS[p]?.[locale] ?? p)
    .join(' / ');
  const certaintyLabel = entry.certaintyCode
    ? `${entry.certaintyCode} ${CERTAINTY_LABELS[entry.certaintyCode][locale]}`
    : null;
  const def =
    locale === 'ar'
      ? entry.primaryDefinitionAr ?? entry.primaryDefinitionEn
      : entry.primaryDefinitionEn ?? entry.primaryDefinitionAr;

  const DirArrow = dir === 'rtl' ? ArrowUpLeft : ArrowUpRight;

  const handleCopyId = async (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(entry.publicId);
      setCopied(true);
      toast.success(
        locale === 'ar'
          ? `تم نسخ المعرّف ${entry.publicId}`
          : `Copied ${entry.publicId}`
      );
      setTimeout(() => setCopied(false), 1600);
    } catch {
      toast.error(
        locale === 'ar' ? 'تعذّر نسخ المعرّف.' : 'Could not copy ID.'
      );
    }
  };

  const handleToggleSave = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    const added = toggleSavedEntry({
      publicId: entry.publicId,
      lemmaText: entry.lemmaText,
      root: entry.roots[0] ?? null,
    });
    toast.success(
      added
        ? locale === 'ar'
          ? `حُفظ «${entry.lemmaText}» في قائمتك`
          : `Saved "${entry.lemmaText}"`
        : locale === 'ar'
          ? `أُزيل «${entry.lemmaText}» من المحفوظات`
          : `Removed "${entry.lemmaText}" from saved`
    );
  };

  return (
    <article
      className={cn(
        'acl-entry-slip acl-archival-frame group relative flex flex-col justify-between h-full rounded-xl bg-card p-5 sm:p-6 transition-colors duration-150 select-none',
        'hover:border-primary/40 hover:bg-card',
        'active:bg-muted/25',
        'has-[a:focus-visible]:ring-2 has-[a:focus-visible]:ring-ring has-[a:focus-visible]:ring-offset-2 has-[a:focus-visible]:ring-offset-background'
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 space-y-1 flex-1">
          <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-muted-foreground">
            <span dir="ltr" className="font-mono text-[11px] font-medium tabular-nums shrink-0 text-foreground/80">
              {entry.publicId}
            </span>
            {posLabel && (
              <>
                <span aria-hidden="true">·</span>
                <span className="truncate max-w-[140px]" title={posLabel}>
                  {posLabel}
                </span>
              </>
            )}
            {certaintyLabel && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono text-[11px] text-bronze font-medium whitespace-nowrap shrink-0">
                  {certaintyLabel}
                </span>
              </>
            )}
            {entry.isDemo && (
              <>
                <span aria-hidden="true">·</span>
                <span className="whitespace-nowrap shrink-0">
                  {locale === 'ar' ? 'نموذج توضيحي' : 'Demo'}
                </span>
              </>
            )}
          </div>

          <h3 className="font-arabic-display text-2xl font-bold leading-[1.55] pt-1 text-foreground group-hover:text-primary transition-colors">
            <Link
              href={`/entry/${encodeURIComponent(entry.publicId)}`}
              className="focus:outline-none after:absolute after:inset-0 after:rounded-xl"
            >
              {entry.lemmaText}
            </Link>
          </h3>
        </div>

        {/* Touch-safe secondary card actions (sit above stretched link) */}
        <div className="relative z-10 flex items-center gap-0.5 shrink-0 -me-1.5 -mt-1">
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setPronunciationOpen(true);
            }}
            aria-label={
              locale === 'ar'
                ? `دليل النطق لمدخل ${entry.lemmaText}`
                : `Pronunciation guide for ${entry.lemmaText}`
            }
            className="inline-flex h-10 w-10 sm:h-8 sm:w-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:text-bronze hover:bg-bronze/10 active:scale-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Volume2 className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={handleToggleSave}
            aria-pressed={saved}
            aria-label={
              saved
                ? locale === 'ar'
                  ? `إزالة ${entry.lemmaText} من المحفوظات`
                  : `Remove ${entry.lemmaText} from saved`
                : locale === 'ar'
                  ? `حفظ ${entry.lemmaText}`
                  : `Save ${entry.lemmaText}`
            }
            className={cn(
              'inline-flex h-10 w-10 sm:h-8 sm:w-8 items-center justify-center rounded-lg transition-colors active:scale-90',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
              saved
                ? 'text-bronze bg-bronze/10 hover:bg-bronze/15'
                : 'text-muted-foreground hover:text-foreground hover:bg-muted'
            )}
          >
            <Bookmark className={cn('h-4 w-4', saved && 'fill-current')} />
          </button>

          <button
            type="button"
            onClick={handleCopyId}
            aria-label={
              locale === 'ar'
                ? `نسخ المعرّف ${entry.publicId}`
                : `Copy ID ${entry.publicId}`
            }
            className="inline-flex h-10 w-10 sm:h-8 sm:w-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:text-foreground hover:bg-muted active:scale-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {copied ? (
              <Check className="h-3.5 w-3.5 text-primary" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
          </button>
        </div>
      </div>

      {def && (
        <p dir="auto" className="mt-2.5 text-sm leading-relaxed text-muted-foreground line-clamp-2 text-start">
          {def}
        </p>
      )}

      <div className="mt-4 pt-3 border-t border-border/70 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 min-w-0">
          {entry.roots.length > 0 ? (
            <span>
              {locale === 'ar' ? 'الجذر: ' : 'Root: '}
              <span className="font-medium text-foreground">{entry.roots[0]}</span>
            </span>
          ) : (
            <span>{locale === 'ar' ? 'دون جذر عربي' : 'No Arabic root'}</span>
          )}
          {entry.primaryPattern && (
            <>
              <span aria-hidden="true">·</span>
              <span>{entry.primaryPattern}</span>
            </>
          )}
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
        </div>

        <span className="inline-flex items-center gap-1 font-medium text-foreground/80 shrink-0">
          <span>{statusLabel}</span>
          <DirArrow
            aria-hidden="true"
            className="h-3.5 w-3.5 text-muted-foreground group-hover:text-primary transition-transform group-hover:-translate-y-0.5 rtl:group-hover:-translate-x-0.5 ltr:group-hover:translate-x-0.5"
          />
        </span>
      </div>
      {pronunciationOpen && (
        <PronunciationModal
          open={pronunciationOpen}
          onOpenChange={setPronunciationOpen}
          lemmaText={entry.lemmaText}
          publicId={entry.publicId}
          root={entry.roots[0] ?? null}
        />
      )}
    </article>
  );
}
