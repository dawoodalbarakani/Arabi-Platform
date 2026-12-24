'use client';

import React from 'react';
import Link from 'next/link';
import { Columns2, ExternalLink } from 'lucide-react';
import { useApp } from '@/components/providers/app-providers';
import { CERTAINTY_LABELS } from '@/lib/acl/constants';

export function AboutClient() {
  const { locale } = useApp();

  const principles =
    locale === 'ar'
      ? [
          {
            title: 'التوثيق قبل الاعتماد',
            body: 'يُظهر كل ادعاء لغوي أو تأصيلي درجته من اليقين ومصادره القابلة للتحقق.',
          },
          {
            title: 'فصل طبقات النص العربي',
            body: 'يُحفظ النص الأصلي كما ورد دون تعديل، ويُنشأ مفتاح بحث محافظ ومفتاح بحث موسّع مستقلّان للبحث فقط.',
          },
          {
            title: 'عدم إجبار الكلمات على جذر عربي',
            body: 'تبقى الجذور كياناً مستقلاً اختيارياً حتى لا تُشوَّه الألفاظ المعرّبة والدخيلة واللهجية.',
          },
          {
            title: 'فصل اللهجات عن الفصحى',
            body: 'لا تُعامل اللهجات باعتبارها أخطاءً لغوية، بل تُوسم جغرافياً واجتماعياً وتُوثَّق مستقلةً.',
          },
          {
            title: 'استقلالية المراجعة والاعتماد',
            body: 'لا يجوز للمحرر اعتماد مدخل أنشأه بنفسه؛ ولا يُنشر مدخل بلا معنى واحد على الأقل.',
          },
          {
            title: 'ضوابط الذكاء الاصطناعي',
            body: 'تُوسم المقترحات الآلية صراحةً وتبقى مسودات تتطلب تحققاً بشرياً ومصادر مستقلة قبل النشر.',
          },
        ]
      : [
          {
            title: 'Documentation before approval',
            body: 'Every linguistic or etymological claim displays its explicit certainty scale (E1–E5) and verifiable source references.',
          },
          {
            title: '3-layer Arabic text separation',
            body: 'Original vocalized text is preserved untouched; conservative and extended search keys are generated strictly for retrieval.',
          },
          {
            title: 'No forced consonantal roots',
            body: 'Roots remain optional independent entities so loanwords, arabized items, and dialectal particles are never distorted.',
          },
          {
            title: 'Dialects treated as distinct varieties',
            body: 'Regional varieties are never treated as errors; each usage retains geographic, social, and field-source tagging.',
          },
          {
            title: 'Independent editorial review',
            body: 'An editor cannot approve their own entry; no record may be published without at least one documented sense.',
          },
          {
            title: 'AI assistance guardrails',
            body: 'Automated suggestions are explicitly marked as drafts requiring human verification and independent citations before publication.',
          },
        ];

  return (
    <div className="mx-auto max-w-5xl px-3 py-5 sm:px-6 sm:py-8 lg:px-8 space-y-6">
      <header className="space-y-2 border-b border-border pb-4">
        <p className="font-mono text-[11px] font-medium text-bronze">
          {locale === 'ar'
            ? 'الوثيقة التأسيسية · ACL-FOUNDATION-001'
            : 'FOUNDATIONAL CHARTER · ACL-FOUNDATION-001'}
        </p>
        <h1 className="font-arabic-display text-3xl sm:text-4xl font-bold leading-snug text-foreground">
          {locale === 'ar'
            ? 'عن مشروع المعجم العربي الشامل'
            : 'About the Arabic Comprehensive Lexicon'}
        </h1>
        <p className="text-sm leading-relaxed text-muted-foreground max-w-3xl">
          {locale === 'ar'
            ? 'منصة رقمية علمية تهدف إلى بناء مورد معجمي عربي موثّق، قابل للبحث والتحليل والتبادل، يخدم الجمهور العام والباحثين والمحررين المتخصصين.'
            : 'A scientific digital platform building a documented, searchable, interoperable Arabic lexical resource serving students, researchers, and lexicographic editors.'}
        </p>
      </header>

      <section className="space-y-3">
        <h2 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          {locale === 'ar'
            ? 'المبادئ العلمية غير القابلة للتفاوض'
            : 'Non-Negotiable Scientific Principles'}
        </h2>
        <ol className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {principles.map((p, idx) => (
            <li
              key={idx}
              className="acl-entry-slip rounded-lg border border-border bg-card p-4 space-y-1 shadow-xs"
            >
              <div className="flex items-center gap-2">
                <span className="font-mono text-[11px] font-semibold text-bronze tabular-nums">
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <h3 className="text-sm font-semibold text-foreground">{p.title}</h3>
              </div>
              <p className="text-xs leading-relaxed text-muted-foreground">{p.body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            {locale === 'ar'
              ? 'مقياس الأدلة واليقين (E1 – E5)'
              : 'Evidence & Certainty Scale (E1 – E5)'}
          </h2>
          <Link
            href="/compare?ids=ACL-LEX-000012,ACL-LEX-000001"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:underline"
          >
            <Columns2 className="h-3.5 w-3.5" />
            <span>
              {locale === 'ar' ? 'معاينة مثال تحكيم E4' : 'Inspect E4 comparison example'}
            </span>
          </Link>
        </div>
        <div className="divide-y divide-border rounded-lg border border-border bg-card overflow-hidden">
          {Object.entries(CERTAINTY_LABELS).map(([code, meta]) => (
            <div
              key={code}
              className="p-3 sm:px-4 grid grid-cols-1 sm:grid-cols-[56px_140px_1fr] items-baseline gap-1 sm:gap-4"
            >
              <span className="font-mono text-xs font-bold text-bronze tabular-nums">
                {code}
              </span>
              <span className="text-xs font-semibold text-foreground">
                {meta[locale]}
              </span>
              <span className="text-xs text-muted-foreground leading-relaxed">
                {locale === 'ar' ? meta.descriptionAr : meta.descriptionEn}
              </span>
            </div>
          ))}
        </div>
      </section>

      <footer className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-border pt-4 text-xs text-muted-foreground">
        <p className="flex flex-wrap items-center gap-1.5">
          <span>{locale === 'ar' ? 'المرجع البنيوي:' : 'Structural reference:'}</span>
          <a
            href="https://github.com/dawoodalbarakani/arabic-comprehensive-lexicon"
            target="_blank"
            rel="noopener noreferrer"
            dir="ltr"
            className="inline-flex items-center gap-1 font-mono text-primary hover:underline"
          >
            <span>dawoodalbarakani/arabic-comprehensive-lexicon</span>
            <ExternalLink className="h-3 w-3" />
          </a>
        </p>
        <div className="flex items-center gap-3">
          <Link href="/api-docs" className="text-primary hover:underline font-medium">
            {locale === 'ar' ? 'وثائق واجهة البرمجة' : 'API Documentation'}
          </Link>
          <span aria-hidden="true">·</span>
          <Link href="/research" className="text-primary hover:underline font-medium">
            {locale === 'ar' ? 'بوابة الباحثين' : 'Research Portal'}
          </Link>
        </div>
      </footer>
    </div>
  );
}
