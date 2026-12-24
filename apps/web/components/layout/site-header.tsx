'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Bookmark,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Code2,
  Columns2,
  Compass,
  FlaskConical,
  Globe,
  Info,
  Layers,
  Library,
  MapPin,
  Menu,
  Moon,
  Quote,
  Search,
  ShieldCheck,
  Sun,
} from 'lucide-react';
import { useApp } from '@/components/providers/app-providers';
import { Button } from '@/components/ui/button';
import { Kbd } from '@/components/ui/kbd';
import { Separator } from '@/components/ui/separator';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { CommandPalette } from './command-palette';
import { SavedEntriesSheet } from './saved-entries-sheet';
import { cn } from '@/lib/utils';

export function SiteHeader() {
  const { t, locale, dir, setLocale, theme, toggleTheme, savedEntries, setCommandOpen } = useApp();
  const pathname = usePathname();
  const [openForPath, setOpenForPath] = useState<string | null>(null);
  const [savedOpen, setSavedOpen] = useState(false);

  const drawerOpen = openForPath === pathname;
  const setDrawerOpen = (open: boolean) => setOpenForPath(open ? pathname : null);
  const Chevron = dir === 'rtl' ? ChevronLeft : ChevronRight;

  const primaryLinks = [
    { href: '/search', label: t.nav.search, icon: Search },
    { href: '/roots', label: t.nav.roots, icon: Layers },
    { href: '/dialects', label: t.nav.dialects, icon: MapPin },
    { href: '/research', label: t.nav.research, icon: FlaskConical },
    { href: '/sources', label: t.nav.sources, icon: Library },
  ];

  const secondaryLinks = [
    { href: '/concordance', label: locale === 'ar' ? 'محرك الشواهد' : 'Concordance', icon: Quote },
    { href: '/compare?ids=ACL-LEX-000012,ACL-LEX-000001', label: locale === 'ar' ? 'مقارنة المداخل' : 'Compare', icon: Columns2 },
    { href: '/domains', label: t.nav.domains, icon: Compass },
    { href: '/about', label: t.nav.about, icon: Info },
    { href: '/api-docs', label: t.nav.apiDocs, icon: Code2 },
  ];

  return (
    <>
      <header className="sticky top-0 z-40 w-full border-b border-border/85 bg-card/85 backdrop-blur-md supports-[backdrop-filter]:bg-card/75">
        <div className="mx-auto flex h-14 sm:h-16 max-w-7xl items-center justify-between gap-3 sm:gap-8 px-4 sm:px-6 lg:px-8">
          {/* Zone 1: Single-element brand wordmark */}
          <Link
            href="/"
            aria-label={t.brand}
            className="font-arabic-display text-lg sm:text-xl font-bold text-foreground whitespace-nowrap min-w-0 truncate focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm active:opacity-80"
          >
            {locale === 'en' ? (
              <>
                <span className="sm:hidden">ACL Lexicon</span>
                <span className="hidden sm:inline">{t.brand}</span>
              </>
            ) : (
              t.brand
            )}
          </Link>

          {/* Zone 2: 5 clean single-line navigation links (Desktop) */}
          <nav
            aria-label={locale === 'ar' ? 'التنقل الرئيسي' : 'Primary navigation'}
            className="hidden md:flex items-center gap-7 text-sm font-medium text-muted-foreground"
          >
            {primaryLinks.map((item) => {
              const active =
                pathname === item.href ||
                (item.href !== '/' && pathname.startsWith(item.href));
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    'whitespace-nowrap shrink-0 py-2 transition-colors hover:text-foreground border-b-[1.5px]',
                    active
                      ? 'border-primary text-foreground font-semibold'
                      : 'border-transparent'
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* Zone 3: Quick Cmd+K trigger + Editorial action (Desktop) & mobile icons */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setCommandOpen(true)}
              className="hidden md:inline-flex h-9 gap-2.5 px-3 text-xs text-muted-foreground hover:text-foreground hover:border-foreground/25 bg-background/70"
              aria-label={locale === 'ar' ? 'بحث سريع وقفز للجذور' : 'Quick search and root jump'}
            >
              <Search className="h-3.5 w-3.5" />
              <Kbd dir="ltr" className="font-mono text-[10px] border-0 bg-muted/80 px-1.5 py-0.5 text-muted-foreground">
                ⌘K
              </Kbd>
            </Button>
            <Button asChild size="sm" className="hidden md:inline-flex h-9 px-4 font-medium">
              <Link href="/admin">{t.nav.admin}</Link>
            </Button>

            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => setSavedOpen(true)}
              className="relative md:hidden h-10 w-10"
              aria-label={
                locale === 'ar'
                  ? `المداخل المحفوظة (${savedEntries.length})`
                  : `Saved entries (${savedEntries.length})`
              }
            >
              <Bookmark
                className={cn(
                  'h-4.5 w-4.5',
                  savedEntries.length > 0 && 'text-bronze fill-bronze/20'
                )}
              />
              {savedEntries.length > 0 && (
                <span className="absolute top-1 end-1 min-w-[16px] h-4 rounded-full bg-bronze px-1 text-[10px] font-mono font-semibold leading-4 text-bronze-foreground tabular-nums text-center">
                  {savedEntries.length > 9 ? '9+' : savedEntries.length}
                </span>
              )}
            </Button>

            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => setCommandOpen(true)}
              className="md:hidden h-10 w-10"
              aria-label={locale === 'ar' ? 'بحث سريع وقفز للجذور' : 'Quick search'}
            >
              <Search className="h-4.5 w-4.5" />
            </Button>

            <Sheet open={drawerOpen} onOpenChange={setDrawerOpen}>
              <SheetTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  className="md:hidden h-10 w-10"
                  aria-label={locale === 'ar' ? 'فتح القائمة' : 'Open menu'}
                >
                  <Menu className="h-4.5 w-4.5" />
                </Button>
              </SheetTrigger>
              <SheetContent
                side={dir === 'rtl' ? 'right' : 'left'}
                closeLabel={locale === 'ar' ? 'إغلاق القائمة' : 'Close menu'}
                className="gap-4"
              >
                <SheetHeader>
                  <SheetTitle className="font-arabic-display text-xl font-bold flex items-center gap-2">
                    <BookOpen className="h-5 w-5 text-primary shrink-0" />
                    <span>{t.brand}</span>
                  </SheetTitle>
                  <SheetDescription className="font-mono text-[11px]">
                    {locale === 'ar'
                      ? 'ACL-ENTRY v1.0 · ACL-DATA v1.0'
                      : 'ACL-ENTRY v1.0 · ACL-DATA v1.0'}
                  </SheetDescription>
                </SheetHeader>

                <nav
                  aria-label={locale === 'ar' ? 'قائمة الهاتف' : 'Mobile navigation'}
                  className="flex flex-col gap-1 overflow-y-auto -mx-2 px-2 touch-pan-y"
                >
                  <p className="px-3 pb-1 text-[11px] font-semibold text-muted-foreground">
                    {locale === 'ar' ? 'استكشاف المعجم' : 'Explore Lexicon'}
                  </p>
                  {primaryLinks.map((item) => {
                    const Icon = item.icon;
                    const active = pathname.startsWith(item.href);
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setDrawerOpen(false)}
                        className={cn(
                          'flex min-h-[46px] items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all active:scale-[0.985]',
                          active
                            ? 'bg-primary/10 text-primary font-semibold'
                            : 'text-foreground hover:bg-muted active:bg-muted'
                        )}
                      >
                        <span className="flex items-center gap-3 min-w-0">
                          <Icon className="h-4.5 w-4.5 shrink-0" />
                          <span className="truncate">{item.label}</span>
                        </span>
                        <Chevron
                          aria-hidden="true"
                          className={cn(
                            'h-4 w-4 shrink-0',
                            active ? 'text-primary' : 'text-muted-foreground/60'
                          )}
                        />
                      </Link>
                    );
                  })}

                  <button
                    type="button"
                    onClick={() => {
                      setDrawerOpen(false);
                      setSavedOpen(true);
                    }}
                    className="flex min-h-[46px] items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-foreground hover:bg-muted active:bg-muted active:scale-[0.985] transition-all text-start"
                  >
                    <span className="flex items-center gap-3 min-w-0">
                      <Bookmark
                        className={cn(
                          'h-4.5 w-4.5 shrink-0',
                          savedEntries.length > 0 && 'text-bronze fill-bronze/20'
                        )}
                      />
                      <span className="truncate">
                        {locale === 'ar' ? 'المداخل المحفوظة' : 'Saved Entries'}
                      </span>
                    </span>
                    <span className="flex items-center gap-1.5 shrink-0">
                      {savedEntries.length > 0 && (
                        <span className="font-mono text-xs font-semibold text-bronze tabular-nums">
                          {savedEntries.length}
                        </span>
                      )}
                      <Chevron aria-hidden="true" className="h-4 w-4 text-muted-foreground/60" />
                    </span>
                  </button>

                  <Separator className="my-2.5" />

                  <p className="px-3 pb-1 text-[11px] font-semibold text-muted-foreground">
                    {locale === 'ar' ? 'مراجع المنصة' : 'Platform References'}
                  </p>
                  {secondaryLinks.map((item) => {
                    const Icon = item.icon;
                    const active = pathname.startsWith(item.href);
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setDrawerOpen(false)}
                        className={cn(
                          'flex min-h-[46px] items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all active:scale-[0.985]',
                          active
                            ? 'bg-primary/10 text-primary font-semibold'
                            : 'text-muted-foreground hover:bg-muted hover:text-foreground active:bg-muted'
                        )}
                      >
                        <span className="flex items-center gap-3 min-w-0">
                          <Icon className="h-4.5 w-4.5 shrink-0" />
                          <span className="truncate">{item.label}</span>
                        </span>
                        <Chevron
                          aria-hidden="true"
                          className="h-4 w-4 shrink-0 text-muted-foreground/50"
                        />
                      </Link>
                    );
                  })}
                </nav>

                <div className="mt-auto space-y-3 pt-4 border-t border-border">
                  <div className="grid grid-cols-2 gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="default"
                      onClick={() => setLocale(locale === 'ar' ? 'en' : 'ar')}
                      className="w-full text-xs"
                    >
                      <Globe className="h-4 w-4 shrink-0" />
                      <span>{locale === 'ar' ? 'English' : 'العربية'}</span>
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="default"
                      onClick={toggleTheme}
                      className="w-full text-xs"
                    >
                      {theme === 'light' ? (
                        <Moon className="h-4 w-4 shrink-0" />
                      ) : (
                        <Sun className="h-4 w-4 shrink-0" />
                      )}
                      <span>{theme === 'light' ? t.common.dark : t.common.light}</span>
                    </Button>
                  </div>
                  <Button asChild size="lg" className="w-full">
                    <Link href="/admin" onClick={() => setDrawerOpen(false)}>
                      <ShieldCheck className="h-4 w-4 shrink-0" />
                      <span>{t.nav.admin}</span>
                    </Link>
                  </Button>
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </header>

      <SavedEntriesSheet open={savedOpen} onOpenChange={setSavedOpen} />
      <CommandPalette />
    </>
  );
}
