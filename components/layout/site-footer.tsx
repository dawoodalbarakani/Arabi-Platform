'use client';

import React from 'react';
import Link from 'next/link';
import { Globe, Moon, Sun } from 'lucide-react';
import { useApp } from '@/components/providers/app-providers';
import { Button } from '@/components/ui/button';

export function SiteFooter() {
  const { locale, setLocale, theme, toggleTheme, t } = useApp();

  return (
    <footer className="mt-20 bg-card/65 border-t border-border/85">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-4">
          <div className="md:col-span-2 space-y-3">
            <div className="space-y-1">
              <p dir="ltr" className="font-mono text-[11px] font-medium text-bronze w-fit">
                ACL-ENTRY v1.0 · ACL-DATA v1.0
              </p>
              <p className="font-arabic-display text-lg font-bold text-foreground">
                {t.brand}
              </p>
            </div>
            <p className="max-w-md text-xs leading-relaxed text-muted-foreground">
              {locale === 'ar'
                ? 'مشروع معجمي رقمي علمي مبني على مواصفات Arabic Comprehensive Lexicon (ACL v1.0). يفصل النص الأصلي عن مفاتيح البحث ويوثق الأدلة ودرجات اليقين.'
                : 'A scholarly digital lexicographic platform implementing the Arabic Comprehensive Lexicon (ACL v1.0) specification with strict separation of original text, search keys, evidence, and certainty.'}
            </p>
          </div>

          <div className="space-y-2.5 text-xs">
            <p className="font-semibold text-foreground">
              {locale === 'ar' ? 'استكشاف المعجم' : 'Explore'}
            </p>
            <ul className="space-y-2 text-muted-foreground">
              <li><Link href="/search" className="hover:text-foreground transition-colors">{t.nav.search}</Link></li>
              <li><Link href="/concordance" className="hover:text-foreground transition-colors">{locale === 'ar' ? 'محرك الشواهد التراثية' : 'Corpus Concordance'}</Link></li>
              <li><Link href="/roots" className="hover:text-foreground transition-colors">{t.nav.roots}</Link></li>
              <li><Link href="/domains" className="hover:text-foreground transition-colors">{t.nav.domains}</Link></li>
              <li><Link href="/dialects" className="hover:text-foreground transition-colors">{t.nav.dialects}</Link></li>
              <li><Link href="/sources" className="hover:text-foreground transition-colors">{t.nav.sources}</Link></li>
            </ul>
          </div>

          <div className="space-y-2.5 text-xs">
            <p className="font-semibold text-foreground">
              {locale === 'ar' ? 'المنصة والتفضيلات' : 'Platform & Preferences'}
            </p>
            <ul className="space-y-2 text-muted-foreground">
              <li><Link href="/research" className="hover:text-foreground transition-colors">{t.nav.research}</Link></li>
              <li><Link href="/about" className="hover:text-foreground transition-colors">{t.nav.about}</Link></li>
              <li><Link href="/api-docs" className="hover:text-foreground transition-colors">{t.nav.apiDocs}</Link></li>
              <li><Link href="/admin" className="hover:text-foreground transition-colors">{t.nav.admin}</Link></li>
            </ul>
            <div className="flex flex-wrap items-center gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setLocale(locale === 'ar' ? 'en' : 'ar')}
                aria-label={locale === 'ar' ? 'Switch to English LTR' : 'التبديل إلى العربية RTL'}
              >
                <Globe className="h-3.5 w-3.5" />
                <span>{locale === 'ar' ? 'English (LTR)' : 'العربية (RTL)'}</span>
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={toggleTheme}
                aria-label={theme === 'light' ? 'تفعيل الوضع الداكن' : 'تفعيل الوضع الفاتح'}
              >
                {theme === 'light' ? <Moon className="h-3.5 w-3.5" /> : <Sun className="h-3.5 w-3.5" />}
                <span>{theme === 'light' ? t.common.dark : t.common.light}</span>
              </Button>
            </div>
          </div>
        </div>

        <div className="mt-10 border-t border-border/80 pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-muted-foreground">
          <span>
            {locale === 'ar'
              ? 'المعجم العربي الشامل · مواصفة ACL-ENTRY v1.0 & ACL-DATA v1.0'
              : 'Arabic Comprehensive Lexicon · ACL-ENTRY v1.0 & ACL-DATA v1.0'}
          </span>
          <a
            href="https://github.com/dawoodalbarakani/arabic-comprehensive-lexicon"
            target="_blank"
            rel="noopener noreferrer"
            dir="ltr"
            className="font-mono text-[11px] hover:text-foreground underline underline-offset-4 transition-colors"
          >
            github.com/dawoodalbarakani/arabic-comprehensive-lexicon
          </a>
        </div>
      </div>
    </footer>
  );
}
