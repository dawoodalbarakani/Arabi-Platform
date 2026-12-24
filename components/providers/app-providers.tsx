'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'sonner';
import { DirectionProvider } from '@/components/ui/direction';
import { TooltipProvider } from '@/components/ui/tooltip';
import { MESSAGES, type Locale } from '@/lib/i18n/messages';
import type { SessionUser } from '@/lib/acl/types';

type Theme = 'light' | 'dark';

export interface SavedEntryItem {
  publicId: string;
  lemmaText: string;
  root?: string | null;
  savedAt: string;
}

interface AppContextValue {
  locale: Locale;
  dir: 'rtl' | 'ltr';
  setLocale: (l: Locale) => void;
  t: (typeof MESSAGES)['ar'] | (typeof MESSAGES)['en'];
  theme: Theme;
  toggleTheme: () => void;
  user: SessionUser | null;
  authToken: string | null;
  authLoading: boolean;
  setSession: (user: SessionUser | null, token?: string | null) => void;
  logout: () => Promise<void>;
  apiFetch: (url: string, init?: RequestInit) => Promise<Response>;
  savedEntries: SavedEntryItem[];
  savedSynced: boolean;
  isEntrySaved: (publicId: string) => boolean;
  toggleSavedEntry: (item: { publicId: string; lemmaText: string; root?: string | null }) => boolean;
  clearSavedEntries: () => void;
  commandOpen: boolean;
  setCommandOpen: (open: boolean) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

function readLocalSavedEntries(): SavedEntryItem[] {
  try {
    const rawSaved = localStorage.getItem('acl_saved_entries');
    if (!rawSaved) return [];
    const maybe = JSON.parse(rawSaved);
    if (!Array.isArray(maybe)) return [];
    return maybe.filter(
      (x): x is SavedEntryItem =>
        Boolean(x && typeof x.publicId === 'string' && typeof x.lemmaText === 'string')
    );
  } catch {
    return [];
  }
}

function writeLocalSavedEntries(items: SavedEntryItem[]): void {
  try {
    if (items.length === 0) {
      localStorage.removeItem('acl_saved_entries');
    } else {
      localStorage.setItem('acl_saved_entries', JSON.stringify(items));
    }
  } catch {
    // ignore storage errors
  }
}

export function AppProviders({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 15_000,
            refetchOnWindowFocus: false,
          },
        },
      })
  );

  const [locale, setLocaleState] = useState<Locale>('ar');
  const [theme, setTheme] = useState<Theme>('light');
  const [user, setUser] = useState<SessionUser | null>(null);
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [savedEntries, setSavedEntries] = useState<SavedEntryItem[]>([]);
  const [savedSyncedUserId, setSavedSyncedUserId] = useState<string | null>(null);
  const [commandOpen, setCommandOpen] = useState(false);

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next);
    if (typeof document !== 'undefined') {
      document.documentElement.lang = next;
      document.documentElement.dir = next === 'ar' ? 'rtl' : 'ltr';
    }
    try {
      localStorage.setItem('acl_locale', next);
    } catch {
      // ignore storage errors
    }
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next: Theme = prev === 'light' ? 'dark' : 'light';
      if (typeof document !== 'undefined') {
        document.documentElement.classList.toggle('dark', next === 'dark');
      }
      try {
        localStorage.setItem('acl_theme', next);
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }, []);

  useEffect(() => {
    let savedLocale: string | null = null;
    let savedTheme: string | null = null;
    try {
      savedLocale = localStorage.getItem('acl_locale');
      savedTheme = localStorage.getItem('acl_theme');
    } catch {
      return;
    }
    if (savedLocale === 'en' || savedLocale === 'ar') {
      document.documentElement.lang = savedLocale;
      document.documentElement.dir = savedLocale === 'ar' ? 'rtl' : 'ltr';
    }
    if (savedTheme === 'dark' || savedTheme === 'light') {
      document.documentElement.classList.toggle('dark', savedTheme === 'dark');
    }
    const parsedSaved = readLocalSavedEntries();
    queueMicrotask(() => {
      if (savedLocale === 'en' || savedLocale === 'ar') setLocaleState(savedLocale);
      if (savedTheme === 'dark' || savedTheme === 'light') setTheme(savedTheme);
      if (parsedSaved.length > 0) setSavedEntries(parsedSaved);
    });
  }, []);

  // Global Cmd/Ctrl+K shortcut for quick search & root jump palette
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setCommandOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    let active = true;
    fetch('/api/v1/auth/me', { credentials: 'include' })
      .then(async (res) => {
        if (!active) return;
        if (res.ok) {
          const data = (await res.json()) as { user: SessionUser | null };
          setUser(data.user ?? null);
        } else {
          setUser(null);
        }
      })
      .catch(() => {
        if (active) setUser(null);
      })
      .finally(() => {
        if (active) setAuthLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const setSession = useCallback((nextUser: SessionUser | null, token?: string | null) => {
    setUser(nextUser);
    if (!nextUser) setSavedSyncedUserId(null);
    if (token !== undefined) {
      setAuthToken(token);
    }
  }, []);

  const apiFetch = useCallback(
    async (url: string, init: RequestInit = {}) => {
      const headers = new Headers(init.headers);
      if (authToken && !headers.has('Authorization')) {
        headers.set('Authorization', `Bearer ${authToken}`);
      }
      if (init.body && typeof init.body === 'string' && !headers.has('Content-Type')) {
        headers.set('Content-Type', 'application/json');
      }
      return fetch(url, {
        ...init,
        headers,
        credentials: 'include',
      });
    },
    [authToken]
  );

  // Sync saved entries with account whenever user signs in
  const activeUserId = user?.id ?? null;
  useEffect(() => {
    if (!activeUserId) return;
    let active = true;
    const localItems = readLocalSavedEntries();
    const sync = async () => {
      try {
        const res = localItems.length > 0
          ? await apiFetch('/api/v1/saved', {
              method: 'POST',
              body: JSON.stringify({ items: localItems }),
            })
          : await apiFetch('/api/v1/saved');
        if (!active || !res.ok) return;
        const data = (await res.json()) as { items?: SavedEntryItem[] };
        if (Array.isArray(data.items)) {
          setSavedEntries(data.items);
          writeLocalSavedEntries(data.items);
          setSavedSyncedUserId(activeUserId);
        }
      } catch {
        // Keep local saved entries if network request fails
      }
    };
    void sync();
    return () => {
      active = false;
    };
  }, [activeUserId, apiFetch]);

  const logout = useCallback(async () => {
    try {
      await apiFetch('/api/v1/auth/logout', { method: 'POST' });
    } catch {
      // ignore network error
    }
    setUser(null);
    setAuthToken(null);
    setSavedSyncedUserId(null);
  }, [apiFetch]);

  const isEntrySaved = useCallback(
    (publicId: string) => savedEntries.some((item) => item.publicId === publicId),
    [savedEntries]
  );

  const toggleSavedEntry = useCallback(
    (item: { publicId: string; lemmaText: string; root?: string | null }) => {
      const exists = savedEntries.some((x) => x.publicId === item.publicId);
      const added = !exists;
      const savedAt = new Date().toISOString();
      const next: SavedEntryItem[] = exists
        ? savedEntries.filter((x) => x.publicId !== item.publicId)
        : [
            {
              publicId: item.publicId,
              lemmaText: item.lemmaText,
              root: item.root ?? null,
              savedAt,
            },
            ...savedEntries,
          ].slice(0, 100);
      setSavedEntries(next);
      writeLocalSavedEntries(next);

      if (user) {
        if (exists) {
          void apiFetch(`/api/v1/saved?id=${encodeURIComponent(item.publicId)}`, {
            method: 'DELETE',
          }).catch(() => {});
        } else {
          void apiFetch('/api/v1/saved', {
            method: 'POST',
            body: JSON.stringify({
              publicId: item.publicId,
              lemmaText: item.lemmaText,
              root: item.root ?? null,
              savedAt,
            }),
          }).catch(() => {});
        }
      }
      return added;
    },
    [savedEntries, user, apiFetch]
  );

  const clearSavedEntries = useCallback(() => {
    setSavedEntries([]);
    writeLocalSavedEntries([]);
    if (user) {
      void apiFetch('/api/v1/saved', { method: 'DELETE' }).catch(() => {});
    }
  }, [user, apiFetch]);

  const savedSynced = Boolean(activeUserId && savedSyncedUserId === activeUserId);

  const value: AppContextValue = {
    locale,
    dir: locale === 'ar' ? 'rtl' : 'ltr',
    setLocale,
    t: MESSAGES[locale],
    theme,
    toggleTheme,
    user,
    authToken,
    authLoading,
    setSession,
    logout,
    apiFetch,
    savedEntries,
    savedSynced,
    isEntrySaved,
    toggleSavedEntry,
    clearSavedEntries,
    commandOpen,
    setCommandOpen,
  };

  return (
    <QueryClientProvider client={queryClient}>
      <AppContext.Provider value={value}>
        <DirectionProvider dir={locale === 'ar' ? 'rtl' : 'ltr'}>
          <TooltipProvider delayDuration={250}>
            {children}
          </TooltipProvider>
        </DirectionProvider>
        <Toaster
          position={locale === 'ar' ? 'bottom-left' : 'bottom-right'}
          mobileOffset={{ bottom: 76, left: 16, right: 16 }}
          richColors
          dir={locale === 'ar' ? 'rtl' : 'ltr'}
        />
      </AppContext.Provider>
    </QueryClientProvider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used inside AppProviders');
  }
  return ctx;
}
