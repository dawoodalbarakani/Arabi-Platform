'use client';

import React from 'react';
import Link from 'next/link';
import {
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Cloud,
  Columns2,
  HardDrive,
  LogIn,
  Trash2,
  X,
} from 'lucide-react';
import { useApp } from '@/components/providers/app-providers';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';

interface SavedEntriesSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function SavedEntriesSheet({ open, onOpenChange }: SavedEntriesSheetProps) {
  const {
    locale,
    dir,
    user,
    savedEntries,
    savedSynced,
    toggleSavedEntry,
    clearSavedEntries,
  } = useApp();
  const Chevron = dir === 'rtl' ? ChevronLeft : ChevronRight;

  const compareIds = savedEntries
    .slice(0, 3)
    .map((item) => item.publicId)
    .join(',');

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side={dir === 'rtl' ? 'right' : 'left'}
        closeLabel={locale === 'ar' ? 'إغلاق المحفوظات' : 'Close saved entries'}
        className="gap-3"
      >
        <SheetHeader>
          <SheetTitle className="flex items-center gap-2 font-arabic-display text-lg font-bold">
            <Bookmark className="h-4 w-4 text-bronze shrink-0 fill-bronze/20" />
            <span>{locale === 'ar' ? 'المداخل المحفوظة' : 'Saved Entries'}</span>
          </SheetTitle>
          <SheetDescription className="text-xs leading-relaxed">
            {user
              ? locale === 'ar'
                ? 'مُزامَنة تلقائياً مع حسابك عبر الأجهزة.'
                : 'Automatically synced across devices with your account.'
              : locale === 'ar'
                ? 'محفوظة محلياً الآن. سجّل الدخول لمزامنتها عبر أجهزتك.'
                : 'Stored locally now. Sign in to sync across your devices.'}
          </SheetDescription>
          <div className="flex items-center justify-between gap-2 pt-1">
            <Badge
              variant={savedSynced ? 'secondary' : 'outline'}
              className="gap-1 text-[10px] font-medium px-2 py-0.5"
            >
              {user ? (
                <Cloud className="h-3 w-3" />
              ) : (
                <HardDrive className="h-3 w-3" />
              )}
              <span>
                {user
                  ? savedSynced
                    ? locale === 'ar'
                      ? `مُزامَن · ${user.displayName}`
                      : `Synced · ${user.displayName}`
                    : locale === 'ar'
                      ? 'جارٍ المزامنة...'
                      : 'Syncing...'
                  : locale === 'ar'
                    ? 'تخزين محلي'
                    : 'Local storage'}
              </span>
            </Badge>
            {!user && (
              <Link
                href="/admin"
                onClick={() => onOpenChange(false)}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-primary hover:underline"
              >
                <LogIn className="h-3 w-3" />
                <span>{locale === 'ar' ? 'تسجيل الدخول' : 'Sign in'}</span>
              </Link>
            )}
          </div>
        </SheetHeader>

        {savedEntries.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center px-4 py-10 space-y-2">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-muted text-muted-foreground">
              <Bookmark className="h-5 w-5" />
            </div>
            <p className="text-sm font-medium text-foreground">
              {locale === 'ar' ? 'لا توجد مداخل محفوظة بعد' : 'No saved entries yet'}
            </p>
            <p className="text-xs text-muted-foreground max-w-[230px] leading-relaxed">
              {locale === 'ar'
                ? 'اضغط على أيقونة الحفظ في أي بطاقة مدخل للوصول إليها بسرعة أو مقارنتها هنا.'
                : 'Tap the bookmark icon on any lexicon card to pin or compare it here.'}
            </p>
          </div>
        ) : (
          <ul className="flex-1 overflow-y-auto -mx-2 px-2 space-y-1.5 touch-pan-y">
            {savedEntries.map((item) => (
              <li
                key={item.publicId}
                className="flex items-center gap-2 rounded-lg border border-border bg-background/80 px-2.5 py-1.5 transition-colors active:bg-muted/50"
              >
                <Link
                  href={`/entry/${encodeURIComponent(item.publicId)}`}
                  onClick={() => onOpenChange(false)}
                  className="flex min-h-[42px] flex-1 min-w-0 items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="font-arabic-display text-base font-bold leading-[1.4] text-foreground truncate">
                      {item.lemmaText}
                    </p>
                    <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground truncate">
                      <span dir="ltr" className="font-mono tabular-nums">
                        {item.publicId}
                      </span>
                      {item.root && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-arabic-display text-xs text-foreground/80">
                            {item.root}
                          </span>
                        </>
                      )}
                    </p>
                  </div>
                  <Chevron className="h-4 w-4 text-muted-foreground shrink-0" />
                </Link>
                <button
                  type="button"
                  onClick={() =>
                    toggleSavedEntry({
                      publicId: item.publicId,
                      lemmaText: item.lemmaText,
                      root: item.root,
                    })
                  }
                  aria-label={
                    locale === 'ar'
                      ? `إزالة ${item.lemmaText}`
                      : `Remove ${item.lemmaText}`
                  }
                  className="inline-flex h-9 w-9 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-destructive active:scale-90 shrink-0"
                >
                  <X className="h-4 w-4" />
                </button>
              </li>
            ))}
          </ul>
        )}

        {savedEntries.length > 0 && (
          <SheetFooter className="gap-2 sm:flex-col">
            {savedEntries.length >= 2 && (
              <Button asChild variant="default" size="sm" className="w-full h-10">
                <Link
                  href={`/compare?ids=${encodeURIComponent(compareIds)}`}
                  onClick={() => onOpenChange(false)}
                >
                  <Columns2 className="h-4 w-4" />
                  <span>
                    {locale === 'ar'
                      ? `مقارنة المحفوظات (${Math.min(savedEntries.length, 3)})`
                      : `Compare saved (${Math.min(savedEntries.length, 3)})`}
                  </span>
                </Link>
              </Button>
            )}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={clearSavedEntries}
              className="w-full h-9"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>
                {locale === 'ar'
                  ? `مسح القائمة (${savedEntries.length})`
                  : `Clear all (${savedEntries.length})`}
              </span>
            </Button>
          </SheetFooter>
        )}
      </SheetContent>
    </Sheet>
  );
}
