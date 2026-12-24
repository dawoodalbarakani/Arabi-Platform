'use client';

import React, { useRef, useState } from 'react';
import Image from 'next/image';
import {
  Eye,
  EyeOff,
  Info,
  Maximize2,
  Move,
  RotateCcw,
  Scroll,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useApp } from '@/components/providers/app-providers';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';

interface FolioPin {
  id: number;
  xPercent: number;
  yPercent: number;
  tagAr: string;
  tagEn: string;
  titleAr: string;
  titleEn: string;
  noteAr: string;
  noteEn: string;
}

interface ManuscriptSpecimen {
  id: string;
  imageSrc: string;
  altAr: string;
  altEn: string;
  titleAr: string;
  titleEn: string;
  scriptStyleAr: string;
  scriptStyleEn: string;
  eraAr: string;
  eraEn: string;
  pins: FolioPin[];
}

const MANUSCRIPT_SPECIMENS: ManuscriptSpecimen[] = [
  {
    id: 'abbasid-lexicon',
    imageSrc: '/images/folios/folio-abbasid-lexicon.jpg',
    altAr: 'لوحة مخطوطة نموذجية بأسلوب خط النسخ العباسي لمعجم عربي مع حواشٍ جانبية',
    altEn: 'Illustrative specimen folio styled after an Abbasid-era Naskh Arabic lexicon with marginal glosses',
    titleAr: 'نموذج ورقة معجمية (خط نسخ كلاسيكي)',
    titleEn: 'Lexicon Folio Specimen (Classical Naskh)',
    scriptStyleAr: 'نسخ تحريري بحبر الحديد والعفص مع ترويسة زنجفرية',
    scriptStyleEn: 'Iron-gall Naskh with cinnabar rubrication',
    eraAr: 'طراز بصري مستوحى من القرن 4–6 هـ',
    eraEn: 'Visual model inspired by 10th–12th c. CE',
    pins: [
      {
        id: 1,
        xPercent: 52,
        yPercent: 18,
        tagAr: 'الترويسة الحمراء',
        tagEn: 'Rubrication',
        titleAr: 'ترويسة الباب بالحبر الزنجفري',
        titleEn: 'Cinnabar Rubric Chapter Header',
        noteAr:
          'اعتاد النساخ إبراز فواتح الأبواب ومواد الجذور بالحبر الأحمر (الزنجفر) لتمييز البنية المعجمية وتيسير الرجوع السريع أثناء المطالعة.',
        noteEn:
          'Scribes used red cinnabar ink (rubrication) to signal chapter openings and new root entries, functioning as an analog visual index.',
      },
      {
        id: 2,
        xPercent: 48,
        yPercent: 48,
        tagAr: 'المتن الرئيسي',
        tagEn: 'Main Body',
        titleAr: 'عمود الشرح والتفصيل الصرفي',
        titleEn: 'Central Lexical Text Block',
        noteAr:
          'يُكتب المتن بخط مستوٍ وموزون بحبر الحديد والعفص، مع فواصل مذهّبة أو حمراء تفصل بين الشواهد والمعاني المتتابعة.',
        noteEn:
          'The core commentary runs in balanced iron-gall ink, punctuated by subtle rubric or brass stops separating sequential senses.',
      },
      {
        id: 3,
        xPercent: 19,
        yPercent: 42,
        tagAr: 'الحاشية',
        tagEn: 'Ḥāshiya',
        titleAr: 'حواشي التصحيح والتعقيب الجانبية',
        titleEn: 'Marginal Commentary & Corrections',
        noteAr:
          'تحفظ الهوامش تعليقات المحققين، والمقابلة بين النسخ، وتصحيح السقط الإملائي، وهو ما يناظر في ACL سجلّ الإصدارات والملاحظات التحريرية.',
        noteEn:
          'Margins preserve scholarly glosses, manuscript collation variants, and scribal corrections—the historical ancestor of ACL revision notes.',
      },
      {
        id: 4,
        xPercent: 79,
        yPercent: 68,
        tagAr: 'التعقيبة / الإحالة',
        tagEn: 'Catchword / Note',
        titleAr: 'إشارات الإحالة وضبط الترتيب',
        titleEn: 'Cross-Reference & Foliation Cues',
        noteAr:
          'تساعد الإشارات الجانبية وأدنى الورقة على حفظ تسلسل الكراسات ومنع اختلاط الأوراق عند التجليد وإعادة الترميم.',
        noteEn:
          'Lower-margin cues and annotations preserved quire ordering across folios during binding and archival restoration.',
      },
    ],
  },
  {
    id: 'classical-grammar',
    imageSrc: '/images/folios/folio-classical-grammar.jpg',
    altAr: 'صفحة مزدوجة نموذجية لمخطوطة لغوية عربية كلاسيكية مع فواصل نحاسية حمراء',
    altEn: 'Illustrative two-page spread specimen styled after a classical Arabic philological manuscript',
    titleAr: 'نموذج مزدوجة لغوية (متن وفواصل نحاسية)',
    titleEn: 'Philology Bifolio Specimen (Two-Page Spread)',
    scriptStyleAr: 'تخطيط مزدوج الهوامش مع مداخل حمراء وفواصل دائرية',
    scriptStyleEn: 'Bifolio layout with rubricated margin lemmas',
    eraAr: 'طراز بصري مستوحى من التراث المعجمي الوسيط',
    eraEn: 'Visual model inspired by medieval Arabic lexica',
    pins: [
      {
        id: 1,
        xPercent: 28,
        yPercent: 24,
        tagAr: 'الورقة اليمنى / اليسرى',
        tagEn: 'Folio Harmony',
        titleAr: 'التوازن البصري للمسطرة الكتابية',
        titleEn: 'Ruled Writing Frame Proportion',
        noteAr:
          'تلتزم المخطوطات العتيقة بمسطرة كتابية مضبوطة (misṭara) توحّد الهوامش العليا والسفلى بين الصفحتين المتقابلتين لراحة العين.',
        noteEn:
          'Classical manuscripts followed a dry-ruled frame (misṭara) ensuring balanced margins and generous breathing space across facing pages.',
      },
      {
        id: 2,
        xPercent: 72,
        yPercent: 34,
        tagAr: 'المداخل الملوّنة',
        tagEn: 'Margin Lemmas',
        titleAr: 'تمييز رؤوس المداخل عن الشرح',
        titleEn: 'Rubricated Headword Hierarchy',
        noteAr:
          'فصل رأس المدخل بلون مغاير يسبق بنية البطاقة المعجمية الحديثة (Headword → Pronunciation → Senses → Sources).',
        noteEn:
          'Separating headwords visually from prose glosses anticipates the structured hierarchy of modern digital lexicon cards.',
      },
      {
        id: 3,
        xPercent: 60,
        yPercent: 62,
        tagAr: 'الفواصل الزخرفية',
        tagEn: 'Rosette Stops',
        titleAr: 'فواصل النقطة والزهرة بين المعاني',
        titleEn: 'Ornamental Sense Dividers',
        noteAr:
          'تؤدي الفواصل النحاسية الدائرية وظيفة الترقيم الحديث، فتدلّ القارئ على انتهاء شاهد أو بداية دلالة جديدة.',
        noteEn:
          'Small rosette stops acted as classical punctuation marks denoting the boundary between an attestation and a new sense.',
      },
    ],
  },
];

const MIN_ZOOM = 100;
const MAX_ZOOM = 300;

export function ManuscriptFolioViewer({ lemmaText }: { lemmaText: string }) {
  const { locale, dir } = useApp();
  const [specimenId, setSpecimenId] = useState<string>(MANUSCRIPT_SPECIMENS[0].id);
  const [zoom, setZoom] = useState<number>(100);
  const [offset, setOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [showOverlays, setShowOverlays] = useState<boolean>(true);
  const [activePinId, setActivePinId] = useState<number>(1);
  const [isDragging, setIsDragging] = useState<boolean>(false);

  const dragStartRef = useRef<{ x: number; y: number; originX: number; originY: number } | null>(
    null
  );
  const viewportRef = useRef<HTMLDivElement | null>(null);

  const specimen =
    MANUSCRIPT_SPECIMENS.find((item) => item.id === specimenId) ?? MANUSCRIPT_SPECIMENS[0];
  const activePin =
    specimen.pins.find((p) => p.id === activePinId) ?? specimen.pins[0];

  const clampOffset = (x: number, y: number, currentZoom: number) => {
    const scale = currentZoom / 100;
    const maxShift = Math.max(0, (scale - 1) * 260);
    return {
      x: Math.max(-maxShift, Math.min(maxShift, x)),
      y: Math.max(-maxShift, Math.min(maxShift, y)),
    };
  };

  const applyZoom = (next: number) => {
    const clamped = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, Math.round(next)));
    setZoom(clamped);
    setOffset((prev) => clampOffset(prev.x, prev.y, clamped));
  };

  const handleReset = () => {
    setZoom(100);
    setOffset({ x: 0, y: 0 });
  };

  const handleSwitchSpecimen = (id: string) => {
    setSpecimenId(id);
    setActivePinId(1);
    setZoom(100);
    setOffset({ x: 0, y: 0 });
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (zoom <= 100) return;
    if ((e.target as HTMLElement).closest('button')) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDragging(true);
    dragStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      originX: offset.x,
      originY: offset.y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStartRef.current) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    setOffset(
      clampOffset(dragStartRef.current.originX + dx, dragStartRef.current.originY + dy, zoom)
    );
  };

  const handlePointerUp = () => {
    dragStartRef.current = null;
    setIsDragging(false);
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (e.ctrlKey || zoom > 100) {
      e.preventDefault();
      applyZoom(zoom + (e.deltaY < 0 ? 20 : -20));
    }
  };

  return (
    <section
      dir={dir}
      aria-label={locale === 'ar' ? 'عارض المخطوطات النموذجية' : 'Manuscript Folio Viewer'}
      className="space-y-5"
    >
      {/* Header & specimen switcher */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-3 border-b border-border pb-3">
        <div className="space-y-1">
          <p className="font-mono text-[11px] text-bronze">
            {locale === 'ar'
              ? `مختبر الباليوغرافيا · ${lemmaText}`
              : `PALEOGRAPHY VIEWER · ${lemmaText}`}
          </p>
          <h2 className="font-arabic-display text-2xl font-bold text-foreground flex items-center gap-2">
            <Scroll className="h-5 w-5 text-primary shrink-0" />
            <span>
              {locale === 'ar'
                ? 'عارض اللوحات المخطوطة النموذجية'
                : 'Historical Manuscript Folio Viewer'}
            </span>
          </h2>
          <p className="text-xs leading-relaxed text-muted-foreground max-w-2xl">
            {locale === 'ar'
              ? 'استكشف خصائص التخطيط المعجمي العربي الكلاسيكي مع التكبير والتمرير الحر وطبقات التعليق الباليوغرافي التفاعلية.'
              : 'Inspect classical Arabic manuscript layout with zoom, drag-to-pan, and interactive paleographic commentary overlays.'}
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5 shrink-0">
          {MANUSCRIPT_SPECIMENS.map((item, idx) => (
            <Button
              key={item.id}
              type="button"
              variant={item.id === specimen.id ? 'default' : 'outline'}
              size="sm"
              onClick={() => handleSwitchSpecimen(item.id)}
              className="h-9 text-xs"
            >
              {locale === 'ar' ? `لوحة نموذجية ${idx + 1}` : `Specimen ${idx + 1}`}
            </Button>
          ))}
        </div>
      </div>

      {/* Honest provenance Alert */}
      <Alert className="border-bronze/40 bg-bronze/5">
        <Info className="h-4 w-4 text-bronze" />
        <AlertTitle className="text-xs font-bold text-foreground">
          {locale === 'ar'
            ? 'بيان أمانة علمية: لوحة نموذجية توضيحية'
            : 'Scholarly Provenance Note: Illustrative Specimen Folio'}
        </AlertTitle>
        <AlertDescription className="text-xs leading-relaxed text-muted-foreground">
          {locale === 'ar'
            ? `هذه الصورة لوحة توضيحية مصمّمة لتقريب بنية المخطوطات المعجمية الكلاسيكية (الترويسة الحمراء والحواشي والفواصل)، وليست وثيقة تاريخية أصلية منسوبة لمدخل «${lemmaText}».`
            : `This image is an illustrative archival specimen modeling classical lexicon layout (rubrication, ḥāshiya margins, and sense stops), not an attested historical manuscript original for "${lemmaText}".`}
        </AlertDescription>
      </Alert>

      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-lg border border-border bg-card p-3">
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            onClick={() => applyZoom(zoom - 25)}
            disabled={zoom <= MIN_ZOOM}
            aria-label={locale === 'ar' ? 'تصغير المخطوطة' : 'Zoom out'}
            className="h-9 w-9"
          >
            <ZoomOut className="h-4 w-4" />
          </Button>
          <div className="w-28 sm:w-36 px-1">
            <Slider
              value={[zoom]}
              min={MIN_ZOOM}
              max={MAX_ZOOM}
              step={10}
              onValueChange={(values) => applyZoom(values[0] ?? 100)}
              aria-label={locale === 'ar' ? 'نسبة التكبير' : 'Zoom percentage'}
            />
          </div>
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            onClick={() => applyZoom(zoom + 25)}
            disabled={zoom >= MAX_ZOOM}
            aria-label={locale === 'ar' ? 'تكبير المخطوطة' : 'Zoom in'}
            className="h-9 w-9"
          >
            <ZoomIn className="h-4 w-4" />
          </Button>
          <span
            dir="ltr"
            className="font-mono text-xs font-semibold text-foreground tabular-nums min-w-[3.25rem] text-center"
          >
            {zoom}%
          </span>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleReset}
            disabled={zoom === 100 && offset.x === 0 && offset.y === 0}
            className="h-9 px-2.5 text-xs"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>{locale === 'ar' ? 'إعادة ضبط' : 'Reset'}</span>
          </Button>
        </div>

        <div className="flex items-center gap-2.5 pt-2 sm:pt-0 border-t sm:border-t-0 border-border">
          <Switch
            id="folio-overlay-toggle"
            checked={showOverlays}
            onCheckedChange={setShowOverlays}
          />
          <Label
            htmlFor="folio-overlay-toggle"
            className="flex items-center gap-1.5 text-xs font-medium cursor-pointer"
          >
            {showOverlays ? (
              <Eye className="h-3.5 w-3.5 text-bronze" />
            ) : (
              <EyeOff className="h-3.5 w-3.5 text-muted-foreground" />
            )}
            <span>
              {locale === 'ar' ? 'إظهار التعليقات الباليوغرافية' : 'Paleographic Overlays'}
            </span>
          </Label>
        </div>
      </div>

      {/* Main Split Viewer */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Interactive Zoom/Pan Folio Viewport */}
        <div className="lg:col-span-8 space-y-2">
          <div
            ref={viewportRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            onWheel={handleWheel}
            className={cn(
              'acl-archival-frame relative aspect-[4/3] w-full overflow-hidden rounded-lg bg-[#231b14] select-none touch-none',
              zoom > 100
                ? isDragging
                  ? 'cursor-grabbing'
                  : 'cursor-grab'
                : 'cursor-default'
            )}
          >
            <div
              className="relative h-full w-full origin-center transition-transform duration-150 ease-out"
              style={{
                transform: `translate3d(${offset.x}px, ${offset.y}px, 0) scale(${zoom / 100})`,
                transitionProperty: isDragging ? 'none' : 'transform',
              }}
            >
              <Image
                src={specimen.imageSrc}
                alt={locale === 'ar' ? specimen.altAr : specimen.altEn}
                fill
                sizes="(max-width: 1024px) 100vw, 66vw"
                className="object-cover pointer-events-none"
                referrerPolicy="no-referrer"
                priority
              />

              {/* Numbered Paleographic Overlay Pins */}
              {showOverlays &&
                specimen.pins.map((pin) => {
                  const isActive = pin.id === activePin.id;
                  return (
                    <button
                      key={pin.id}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setActivePinId(pin.id);
                      }}
                      aria-label={`${pin.id}: ${locale === 'ar' ? pin.titleAr : pin.titleEn}`}
                      aria-pressed={isActive}
                      style={{
                        left: `${pin.xPercent}%`,
                        top: `${pin.yPercent}%`,
                        transform: `translate(-50%, -50%) scale(${Math.max(0.55, 100 / zoom)})`,
                      }}
                      className={cn(
                        'absolute flex h-8 w-8 items-center justify-center rounded-full border-2 font-mono text-xs font-bold shadow-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white',
                        isActive
                          ? 'border-white bg-primary text-primary-foreground ring-4 ring-bronze/40 z-20'
                          : 'border-amber-100 bg-bronze/90 text-white hover:bg-primary z-10'
                      )}
                    >
                      {pin.id}
                    </button>
                  );
                })}
            </div>

            {/* Pan Hint Overlay */}
            <div className="pointer-events-none absolute bottom-2.5 end-2.5 inline-flex items-center gap-1.5 rounded-md bg-black/65 px-2.5 py-1 text-[11px] text-amber-50 backdrop-blur-xs">
              {zoom > 100 ? (
                <>
                  <Move className="h-3 w-3" />
                  <span>{locale === 'ar' ? 'اسحب للتحريك' : 'Drag to pan'}</span>
                </>
              ) : (
                <>
                  <Maximize2 className="h-3 w-3" />
                  <span>
                    {locale === 'ar' ? 'كبّر لفحص التفاصيل' : 'Zoom to inspect details'}
                  </span>
                </>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground px-1">
            <span>
              <strong className="text-foreground">
                {locale === 'ar' ? specimen.titleAr : specimen.titleEn}
              </strong>{' '}
              · {locale === 'ar' ? specimen.scriptStyleAr : specimen.scriptStyleEn}
            </span>
            <span>{locale === 'ar' ? specimen.eraAr : specimen.eraEn}</span>
          </div>
        </div>

        {/* Paleographic Commentary Rail */}
        <aside className="lg:col-span-4 space-y-3">
          <div className="rounded-lg border border-border bg-card p-4 space-y-3 shadow-xs">
            <div className="flex items-center justify-between gap-2 border-b border-border pb-2.5">
              <div className="flex items-center gap-2">
                <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-primary text-primary-foreground font-mono text-xs font-bold">
                  {activePin.id}
                </span>
                <span className="font-mono text-xs font-semibold text-bronze">
                  {locale === 'ar' ? activePin.tagAr : activePin.tagEn}
                </span>
              </div>
              <span className="font-mono text-[10px] text-muted-foreground tabular-nums">
                {activePin.id} / {specimen.pins.length}
              </span>
            </div>

            <h3 className="font-arabic-display text-lg font-bold text-foreground">
              {locale === 'ar' ? activePin.titleAr : activePin.titleEn}
            </h3>

            <p dir="rtl" className="text-xs sm:text-sm leading-relaxed text-foreground text-right">
              {activePin.noteAr}
            </p>
            <p dir="ltr" className="text-xs leading-relaxed text-muted-foreground text-left border-t border-border/60 pt-2">
              {activePin.noteEn}
            </p>
          </div>

          {/* All Annotations Index */}
          <ul className="space-y-1.5" aria-label={locale === 'ar' ? 'قائمة الملاحظات الباليوغرافية' : 'Paleographic annotations'}>
            {specimen.pins.map((pin) => {
              const selected = pin.id === activePin.id;
              return (
                <li key={pin.id}>
                  <button
                    type="button"
                    onClick={() => {
                      setActivePinId(pin.id);
                      if (!showOverlays) setShowOverlays(true);
                    }}
                    className={cn(
                      'w-full flex items-center gap-2.5 rounded-lg border p-2.5 text-start transition-colors min-h-[44px]',
                      selected
                        ? 'border-primary/60 bg-primary/5 text-foreground'
                        : 'border-border bg-card/70 text-muted-foreground hover:bg-muted/40 hover:text-foreground'
                    )}
                  >
                    <span
                      className={cn(
                        'inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full font-mono text-[11px] font-bold',
                        selected
                          ? 'bg-primary text-primary-foreground'
                          : 'bg-muted text-foreground'
                      )}
                    >
                      {pin.id}
                    </span>
                    <span className="text-xs font-medium leading-snug truncate">
                      {locale === 'ar' ? pin.titleAr : pin.titleEn}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </aside>
      </div>
    </section>
  );
}
