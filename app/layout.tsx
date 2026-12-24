import type { Metadata } from 'next';
import { IBM_Plex_Mono, IBM_Plex_Sans_Arabic } from 'next/font/google';
import './globals.css';
import { AppProviders } from '@/components/providers/app-providers';
import { SiteHeader } from '@/components/layout/site-header';
import { SiteFooter } from '@/components/layout/site-footer';
import { MobileBottomNav } from '@/components/layout/mobile-bottom-nav';

const ibmPlexSansArabic = IBM_Plex_Sans_Arabic({
  subsets: ['arabic', 'latin'],
  weight: ['300', '400', '500', '600', '700'],
  variable: '--font-ibm-plex-sans-arabic',
  display: 'swap',
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-ibm-plex-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'المعجم العربي الشامل | Arabic Comprehensive Lexicon (ACL)',
  description:
    'منصة معجمية عربية رقمية علمية موثقة تدعم البحث الصرفي والدلالي وإدارة الشواهد والمصادر والحوكمة التحريرية وفق معيار ACL v1.0.',
  openGraph: {
    title: 'المعجم العربي الشامل | Arabic Comprehensive Lexicon',
    description:
      'منصة معجمية عربية رقمية علمية موثقة تدعم البحث الصرفي والدلالي وإدارة الشواهد والمصادر والحوكمة التحريرية.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'المعجم العربي الشامل | ACL',
    description:
      'منصة معجمية عربية رقمية علمية موثقة وفق مواصفات المعجم العربي الشامل.',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="ar"
      dir="rtl"
      data-scroll-behavior="smooth"
      suppressHydrationWarning
      className={`${ibmPlexSansArabic.variable} ${ibmPlexMono.variable}`}
    >
      <body
        suppressHydrationWarning
        className="min-h-screen flex flex-col bg-background text-foreground font-sans"
      >
        <AppProviders>
          <SiteHeader />
          <main className="flex-1">{children}</main>
          <div className="pb-16 md:pb-0">
            <SiteFooter />
          </div>
          <MobileBottomNav />
        </AppProviders>
      </body>
    </html>
  );
}
