'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Bookmark,
  BookOpen,
  Code2,
  Columns2,
  Compass,
  FlaskConical,
  Globe,
  Info,
  Layers,
  Library,
  MapPin,
  Moon,
  Search,
  ShieldCheck,
  Sun,
} from 'lucide-react';
import { useApp } from '@/components/providers/app-providers';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog';
import { Kbd } from '@/components/ui/kbd';
import { cn } from '@/lib/utils';

interface EntrySuggestion {
  publicId: string;
  lemmaText: string;
  searchKey: string;
  roots: string[];
  primaryDefinitionAr: string | null;
}

interface RootRow {
  rootText: string;
  searchKey: string;
  entryCount: number;
  glossAr?: string | null;
  glossEn?: string | null;
  sampleLemmas?: string[];
}

interface DetectedMorph {
  isExplicitRoot: boolean;
  explicitRootCompact: string | null;
  candidateRoots: string[];
  detectedPrefixes: string[];
  detectedSuffixes: string[];
}

interface CommandItem {
  id: string;
  group: 'entries' | 'roots' | 'saved' | 'pages' | 'actions';
  label: string;
  sublabel?: string;
  meta?: string;
  metaRoot?: string;
  href?: string;
  icon: React.ComponentType<{ className?: string }>;
  onSelect?: () => void;
  arabicDisplay?: boolean;
}

export function CommandPalette() {
  const {
    commandOpen,
    setCommandOpen,
    locale,
    dir,
    t,
    theme,
    toggleTheme,
    setLocale,
    savedEntries,
  } = useApp();
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);

  const [query, setQuery] = useState('');
  const [entries, setEntries] = useState<EntrySuggestion[]>([]);
  const [morphRoots, setMorphRoots] = useState<RootRow[]>([]);
  const [detectedMorph, setDetectedMorph] = useState<DetectedMorph | null>(null);
  const [roots, setRoots] = useState<RootRow[]>([]);
  const [loadingEntries, setLoadingEntries] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(0);

  // Fetch top catalog roots once when palette opens for the first time
  useEffect(() => {
    if (!commandOpen || roots.length > 0) return;
    let active = true;
    fetch('/api/v1/roots')
      .then((res) => (res.ok ? res.json() : { roots: [] }))
      .then((data: { roots?: RootRow[] }) => {
        if (active && Array.isArray(data.roots)) setRoots(data.roots);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [commandOpen, roots.length]);

  // Debounced live lexical + morphological root search
  useEffect(() => {
    if (!commandOpen) return;
    const trimmed = query.trim();
    if (!trimmed) {
      queueMicrotask(() => {
        setEntries([]);
        setMorphRoots([]);
        setDetectedMorph(null);
        setLoadingEntries(false);
      });
      return;
    }

    let active = true;
    const timer = setTimeout(() => {
      setLoadingEntries(true);
      fetch(`/api/v1/search/suggestions?q=${encodeURIComponent(trimmed)}`)
        .then((res) => (res.ok ? res.json() : { suggestions: [], roots: [], detectedMorph: null }))
        .then((data: { suggestions?: EntrySuggestion[]; roots?: RootRow[]; detectedMorph?: DetectedMorph | null }) => {
          if (!active) return;
          setEntries(Array.isArray(data.suggestions) ? data.suggestions : []);
          setMorphRoots(Array.isArray(data.roots) ? data.roots : []);
          setDetectedMorph(data.detectedMorph ?? null);
        })
        .catch(() => {
          if (!active) return;
          setEntries([]);
          setMorphRoots([]);
          setDetectedMorph(null);
        })
        .finally(() => {
          if (active) setLoadingEntries(false);
        });
    }, 150);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [query, commandOpen]);

  const trimmed = query.trim();
  const normalizedQuery = trimmed.toLowerCase();

  const items = useMemo<CommandItem[]>(() => {
    const list: CommandItem[] = [];

    if (entries.length > 0) {
      for (const item of entries) {
        list.push({
          id: `entry:${item.publicId}`,
          group: 'entries',
          label: item.lemmaText,
          sublabel: item.primaryDefinitionAr ?? undefined,
          meta: item.publicId,
          metaRoot: item.roots[0] ?? undefined,
          href: `/entry/${encodeURIComponent(item.publicId)}`,
          icon: BookOpen,
          arabicDisplay: true,
        });
      }
    }

    const matchedRoots = trimmed
      ? morphRoots.length > 0
        ? morphRoots
        : roots
            .filter(
              (r) =>
                r.rootText.includes(trimmed) ||
                r.searchKey.includes(trimmed) ||
                r.rootText.replace(/\s+/g, '').includes(trimmed.replace(/\s+/g, ''))
            )
            .slice(0, 6)
      : roots.slice(0, 5);

    for (const r of matchedRoots) {
      const gloss = locale === 'ar' ? r.glossAr : r.glossEn ?? r.glossAr;
      const countText =
        locale === 'ar'
          ? `${r.entryCount} مدخل مرتبط`
          : `${r.entryCount} linked ${r.entryCount === 1 ? 'entry' : 'entries'}`;
      list.push({
        id: `root:${r.rootText}`,
        group: 'roots',
        label: r.rootText,
        sublabel: [countText, gloss].filter(Boolean).join(' · '),
        meta: r.sampleLemmas?.slice(0, 2).join(' · ') || undefined,
        href: `/root/${encodeURIComponent(r.rootText)}`,
        icon: Layers,
        arabicDisplay: true,
      });
    }

    if (!trimmed && savedEntries.length > 0) {
      for (const s of savedEntries.slice(0, 4)) {
        list.push({
          id: `saved:${s.publicId}`,
          group: 'saved',
          label: s.lemmaText,
          meta: s.publicId,
          href: `/entry/${encodeURIComponent(s.publicId)}`,
          icon: Bookmark,
          arabicDisplay: true,
        });
      }
    }

    const navPages: Array<{
      href: string;
      label: string;
      keywords: string;
      icon: React.ComponentType<{ className?: string }>;
    }> = [
      { href: '/search', label: t.nav.search, keywords: 'search بحث', icon: Search },
      {
        href: '/compare?ids=ACL-LEX-000012,ACL-LEX-000001',
        label: locale === 'ar' ? 'مقارنة المداخل وفرضيات E4' : 'Compare Entries & E4 Hypotheses',
        keywords: 'compare e4 hypothesis مقارنة فرضيات',
        icon: Columns2,
      },
      { href: '/roots', label: t.nav.roots, keywords: 'roots جذور', icon: Layers },
      { href: '/domains', label: t.nav.domains, keywords: 'domains مجالات', icon: Compass },
      { href: '/dialects', label: t.nav.dialects, keywords: 'dialects لهجات', icon: MapPin },
      { href: '/research', label: t.nav.research, keywords: 'research باحثين', icon: FlaskConical },
      { href: '/sources', label: t.nav.sources, keywords: 'sources مصادر', icon: Library },
      { href: '/about', label: t.nav.about, keywords: 'about مشروع', icon: Info },
      { href: '/api-docs', label: t.nav.apiDocs, keywords: 'api docs schema برمجة', icon: Code2 },
      { href: '/admin', label: t.nav.admin, keywords: 'admin editorial تحرير', icon: ShieldCheck },
    ];

    for (const p of navPages) {
      if (
        !normalizedQuery ||
        p.label.toLowerCase().includes(normalizedQuery) ||
        p.keywords.toLowerCase().includes(normalizedQuery)
      ) {
        list.push({
          id: `page:${p.href}`,
          group: 'pages',
          label: p.label,
          meta: p.href.split('?')[0],
          href: p.href,
          icon: p.icon,
        });
      }
    }

    const actionItems: CommandItem[] = [
      {
        id: 'action:locale',
        group: 'actions',
        label: locale === 'ar' ? 'التبديل إلى English (LTR)' : 'Switch to العربية (RTL)',
        icon: Globe,
        onSelect: () => setLocale(locale === 'ar' ? 'en' : 'ar'),
      },
      {
        id: 'action:theme',
        group: 'actions',
        label:
          theme === 'light'
            ? locale === 'ar'
              ? 'تفعيل الوضع الداكن'
              : 'Enable dark mode'
            : locale === 'ar'
              ? 'تفعيل الوضع الفاتح'
              : 'Enable light mode',
        icon: theme === 'light' ? Moon : Sun,
        onSelect: () => toggleTheme(),
      },
    ];

    for (const act of actionItems) {
      if (!normalizedQuery || act.label.toLowerCase().includes(normalizedQuery)) {
        list.push(act);
      }
    }

    return list;
  }, [entries, morphRoots, roots, savedEntries, trimmed, normalizedQuery, locale, t, theme, setLocale, toggleTheme]);

  const activeIdx = Math.min(selectedIndex, Math.max(items.length - 1, 0));

  const executeItem = (item: CommandItem) => {
    setCommandOpen(false);
    setQuery('');
    if (item.onSelect) {
      item.onSelect();
      return;
    }
    if (item.href) {
      router.push(item.href);
    }
  };

  const handleOpenChange = (open: boolean) => {
    setCommandOpen(open);
    if (open) {
      setSelectedIndex(0);
      setTimeout(() => inputRef.current?.focus(), 20);
    } else {
      setQuery('');
      setEntries([]);
      setMorphRoots([]);
      setDetectedMorph(null);
    }
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setSelectedIndex((prev) => (items.length ? (prev + 1) % items.length : 0));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setSelectedIndex((prev) =>
        items.length ? (prev - 1 + items.length) % items.length : 0
      );
    } else if (event.key === 'Enter') {
      event.preventDefault();
      if (items[activeIdx]) {
        executeItem(items[activeIdx]);
      } else if (trimmed) {
        setCommandOpen(false);
        router.push(`/search?q=${encodeURIComponent(trimmed)}`);
        setQuery('');
      }
    }
  };

  const groupLabels: Record<CommandItem['group'], string> = {
    entries: locale === 'ar' ? 'نتائج المداخل' : 'Lexical Entries',
    roots:
      detectedMorph && detectedMorph.candidateRoots.length > 0 && trimmed
        ? locale === 'ar'
          ? 'القفز السريع إلى الجذر الصرفي'
          : 'Morphological Root Quick-Jump'
        : locale === 'ar'
          ? 'القفز إلى جذر'
          : 'Jump to Root',
    saved: locale === 'ar' ? 'المحفوظات' : 'Saved Entries',
    pages: locale === 'ar' ? 'التنقل السريع' : 'Pages & Tools',
    actions: locale === 'ar' ? 'إعدادات سريعة' : 'Preferences',
  };

  const grouped = useMemo(() => {
    const order: CommandItem['group'][] = ['roots', 'entries', 'saved', 'pages', 'actions'];
    // Put entries first if exact matches exist, otherwise roots quick-jump right up top
    const ordered: CommandItem['group'][] =
      entries.length > 0
        ? ['entries', 'roots', 'saved', 'pages', 'actions']
        : order;
    return ordered
      .map((group) => ({
        group,
        items: items.filter((item) => item.group === group),
      }))
      .filter((section) => section.items.length > 0);
  }, [items, entries.length]);

  let flatCursor = -1;

  return (
    <Dialog open={commandOpen} onOpenChange={handleOpenChange}>
      <DialogContent
        hideClose
        closeLabel={locale === 'ar' ? 'إغلاق البحث السريع' : 'Close quick search'}
        className="max-w-xl gap-0 p-0 overflow-hidden sm:top-[18%] sm:translate-y-0"
      >
        <DialogTitle className="sr-only">
          {locale === 'ar' ? 'البحث الصرفي السريع والقفز إلى الجذور' : 'Morphological Search & Root Jump'}
        </DialogTitle>
        <DialogDescription className="sr-only">
          {locale === 'ar'
            ? 'ابحث في المداخل العربية أو المشتقات مثل مكتبة للقفز السريع إلى جذورها.'
            : 'Search Arabic entries, derived words like مكتبة, or jump directly to morphological roots.'}
        </DialogDescription>

        {/* Compact command input header */}
        <div
          dir={dir}
          className="flex items-center gap-2 border-b border-border px-3 py-2.5 bg-background"
        >
          <Search className="h-4 w-4 text-muted-foreground shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            onKeyDown={handleKeyDown}
            placeholder={
              locale === 'ar'
                ? 'ابحث بلفظ أو مشتق مثل «مكتبة» أو جذر «ك ت ب»...'
                : 'Search lemma, derived form (مكتبة), or root (ك ت ب)...'
            }
            className="h-9 flex-1 bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus:outline-none min-w-0"
            autoComplete="off"
          />
          <Kbd dir="ltr" className="hidden sm:inline-flex shrink-0 text-[10px]">
            ESC
          </Kbd>
        </div>

        {/* High-density results list */}
        <div
          dir={dir}
          className="max-h-[60dvh] sm:max-h-[380px] overflow-y-auto p-1.5 space-y-2 touch-pan-y"
        >
          {loadingEntries && grouped.length === 0 ? (
            <div className="px-3 py-8 text-center">
              <p className="text-xs text-muted-foreground">
                {locale === 'ar' ? 'جارٍ التحليل الصرفي والبحث...' : 'Analyzing morphology & searching...'}
              </p>
            </div>
          ) : grouped.length === 0 ? (
            <div className="px-3 py-8 text-center space-y-1">
              <p className="text-xs font-medium text-foreground">
                {locale === 'ar' ? 'لا توجد نتائج مطابقة' : 'No matching commands or entries'}
              </p>
              {trimmed && (
                <button
                  type="button"
                  onClick={() => {
                    setCommandOpen(false);
                    router.push(`/search?q=${encodeURIComponent(trimmed)}`);
                    setQuery('');
                  }}
                  className="text-xs text-primary hover:underline"
                >
                  {locale === 'ar'
                    ? `عرض نتائج البحث الكاملة عن «${trimmed}»`
                    : `Run full lexicon search for "${trimmed}"`}
                </button>
              )}
            </div>
          ) : (
            grouped.map((section) => (
              <div key={section.group} className="space-y-0.5">
                <p className="px-2.5 pt-1 pb-0.5 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                  {groupLabels[section.group]}
                </p>
                {section.items.map((item) => {
                  flatCursor += 1;
                  const idx = flatCursor;
                  const isActive = idx === activeIdx;
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onMouseEnter={() => setSelectedIndex(idx)}
                      onClick={() => executeItem(item)}
                      className={cn(
                        'w-full flex items-center justify-between gap-2.5 rounded-md px-2.5 py-2 text-start transition-colors min-h-[40px]',
                        isActive
                          ? 'bg-primary/10 text-foreground'
                          : 'text-foreground/90 hover:bg-muted/70'
                      )}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <Icon
                          className={cn(
                            'h-3.5 w-3.5 shrink-0',
                            isActive ? 'text-primary' : 'text-muted-foreground'
                          )}
                        />
                        <span className="min-w-0">
                          <span
                            className={cn(
                              'block truncate',
                              item.arabicDisplay
                                ? 'font-arabic-display text-sm font-bold leading-snug'
                                : 'text-xs font-medium'
                            )}
                          >
                            {item.label}
                          </span>
                          {item.sublabel && (
                            <span className="block truncate text-[11px] text-muted-foreground">
                              {item.sublabel}
                            </span>
                          )}
                        </span>
                      </span>
                      {(item.meta || item.metaRoot) && (
                        <span className="flex items-center gap-1.5 text-[10px] text-muted-foreground whitespace-nowrap shrink-0">
                          {item.metaRoot && (
                            <span className="font-arabic-display text-[11px] text-foreground/80">
                              {item.metaRoot}
                            </span>
                          )}
                          {item.metaRoot && item.meta && <span aria-hidden="true">·</span>}
                          {item.meta && (
                            <span dir="ltr" className="font-mono tabular-nums">
                              {item.meta}
                            </span>
                          )}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            ))
          )}
        </div>

        {/* Compact keyboard legend */}
        <div
          dir={dir}
          className="hidden sm:flex items-center justify-between border-t border-border bg-muted/30 px-3 py-1.5 text-[10px] text-muted-foreground"
        >
          <span className="flex items-center gap-2">
            <span>↑↓ {locale === 'ar' ? 'للتنقل' : 'navigate'}</span>
            <span>·</span>
            <span>↵ {locale === 'ar' ? 'للفتح' : 'open'}</span>
          </span>
          <span dir="ltr" className="font-mono">
            ⌘K / Ctrl+K
          </span>
        </div>
      </DialogContent>
    </Dialog>
  );
}
