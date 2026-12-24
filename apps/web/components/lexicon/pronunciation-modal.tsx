'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Download,
  Info,
  Loader2,
  Play,
  Repeat,
  Sparkles,
  Square,
  Volume2,
  Waves,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useApp } from '@/components/providers/app-providers';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Progress } from '@/components/ui/progress';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { Slider } from '@/components/ui/slider';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  buildPronunciationPlan,
  type PhoneticSegment,
  type RecitationStyle,
} from '@/lib/arabic/pronunciation';
import {
  hasArabicBrowserVoice,
  recitationSynth,
  type RecitationEngine,
} from '@/lib/arabic/recitation-audio';
import type { GeminiVoiceName } from '@/lib/ai/gemini-tts';
import { cn } from '@/lib/utils';

export interface PronunciationVariant {
  id?: string;
  value: string;
  varietyCode?: string | null;
}

export interface PronunciationModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  lemmaText: string;
  publicId?: string;
  root?: string | null;
  transliteration?: string | null;
  pronunciations?: PronunciationVariant[];
}

interface CachedTtsAudio {
  audioBase64: string;
  mimeType: string;
  model: string;
  voice: GeminiVoiceName;
  style: RecitationStyle;
}

const WAVE_BARS = [0.35, 0.72, 1.0, 0.58, 0.88, 0.45, 0.92, 0.64, 0.78, 0.42, 0.85, 0.52];

const VOICE_OPTIONS: Array<{ id: GeminiVoiceName; ar: string; en: string }> = [
  { id: 'Charon', ar: 'رصين فصيح (Charon)', en: 'Charon · Deep Classical' },
  { id: 'Kore', ar: 'واضح متزن (Kore)', en: 'Kore · Clear Studio' },
  { id: 'Fenrir', ar: 'خطابي جهوري (Fenrir)', en: 'Fenrir · Oratorical' },
  { id: 'Zephyr', ar: 'معياري سلس (Zephyr)', en: 'Zephyr · Standard' },
];

export function PronunciationModal({
  open,
  onOpenChange,
  lemmaText,
  publicId,
  root,
  transliteration,
  pronunciations = [],
}: PronunciationModalProps) {
  const { locale, dir } = useApp();
  const [style, setStyle] = useState<RecitationStyle>('classical');
  const [engine, setEngine] = useState<RecitationEngine>('neural-tts');
  const [voice, setVoice] = useState<GeminiVoiceName>('Charon');
  const [hasBrowserArabic, setHasBrowserArabic] = useState(false);
  const [rate, setRate] = useState(0.95);
  const [volume, setVolume] = useState(0.85);
  const [loop, setLoop] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isFetchingAudio, setIsFetchingAudio] = useState(false);
  const [ttsError, setTtsError] = useState<string | null>(null);
  const [loadedAudioMeta, setLoadedAudioMeta] = useState<CachedTtsAudio | null>(null);
  const [activeSegmentIdx, setActiveSegmentIdx] = useState<number>(-1);
  const [progressPct, setProgressPct] = useState(0);
  const [selectedVarietyIdx, setSelectedVarietyIdx] = useState(0);
  const [activeLevel, setActiveLevel] = useState(0);

  const audioCacheRef = useRef<Map<string, CachedTtsAudio>>(new Map());
  const loopRef = useRef(loop);
  const openRef = useRef(open);
  const loopTimerRef = useRef<number | null>(null);
  const startPlaybackRef = useRef<() => void>(() => {});
  const playBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    loopRef.current = loop;
  }, [loop]);

  useEffect(() => {
    openRef.current = open;
    if (!open) {
      if (loopTimerRef.current !== null) {
        window.clearTimeout(loopTimerRef.current);
        loopTimerRef.current = null;
      }
      recitationSynth.stop();
    } else if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      const checkVoice = () => setHasBrowserArabic(hasArabicBrowserVoice());
      checkVoice();
      window.speechSynthesis.addEventListener?.('voiceschanged', checkVoice);
      return () => {
        window.speechSynthesis.removeEventListener?.('voiceschanged', checkVoice);
      };
    }
  }, [open]);

  useEffect(() => {
    return () => {
      if (loopTimerRef.current !== null) {
        window.clearTimeout(loopTimerRef.current);
      }
      recitationSynth.stop();
    };
  }, []);

  const plan = useMemo(
    () => buildPronunciationPlan(lemmaText, style),
    [lemmaText, style]
  );

  const selectedPron = pronunciations[selectedVarietyIdx] ?? null;
  const displayIpa = selectedPron?.value ?? plan.ipaCombined;
  const displayLatin = transliteration ?? plan.latinCombined;
  const totalSec = (plan.totalDurationMs / Math.max(0.5, rate) / 1000).toFixed(1);

  const cacheKey = `${lemmaText.trim()}::${style}::${voice}`;

  const stopPlayback = useCallback(() => {
    if (loopTimerRef.current !== null) {
      window.clearTimeout(loopTimerRef.current);
      loopTimerRef.current = null;
    }
    recitationSynth.stop();
    setIsPlaying(false);
    setActiveSegmentIdx(-1);
    setActiveLevel(0);
    setProgressPct(0);
  }, []);

  const scheduleNextLoopOrFinish = useCallback(() => {
    if (loopRef.current && openRef.current) {
      loopTimerRef.current = window.setTimeout(() => {
        loopTimerRef.current = null;
        if (loopRef.current && openRef.current) {
          startPlaybackRef.current();
        } else {
          setIsPlaying(false);
          setActiveSegmentIdx(-1);
          setActiveLevel(0);
        }
      }, 280);
    } else {
      setIsPlaying(false);
      setActiveSegmentIdx(-1);
      setActiveLevel(0);
    }
  }, []);

  const startPlayback = useCallback(async () => {
    if (loopTimerRef.current !== null) {
      window.clearTimeout(loopTimerRef.current);
      loopTimerRef.current = null;
    }
    setTtsError(null);

    if (engine === 'neural-tts') {
      let cached = audioCacheRef.current.get(cacheKey);
      if (!cached) {
        setIsFetchingAudio(true);
        try {
          const res = await fetch('/api/v1/pronunciation/speak', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              text: lemmaText.trim(),
              style,
              voice,
            }),
          });
          const data = (await res.json()) as Partial<CachedTtsAudio> & { error?: string };
          if (!res.ok || !data.audioBase64) {
            setTtsError(
              data.error ??
                (locale === 'ar'
                  ? 'تعذّر توليد الصوت العربي العصبي من الخادم.'
                  : 'Could not generate spoken Arabic audio.')
            );
            setIsFetchingAudio(false);
            return;
          }
          cached = {
            audioBase64: data.audioBase64,
            mimeType: data.mimeType ?? 'audio/wav',
            model: data.model ?? 'gemini-3.8-flash-lite-tts',
            voice,
            style,
          };
          audioCacheRef.current.set(cacheKey, cached);
        } catch {
          setTtsError(
            locale === 'ar'
              ? 'تعذّر الاتصال بخدمة التوليد الصوتي.'
              : 'Could not contact speech service.'
          );
          setIsFetchingAudio(false);
          return;
        } finally {
          setIsFetchingAudio(false);
        }
      }

      if (!openRef.current) return;
      setLoadedAudioMeta(cached);
      setIsPlaying(true);
      setProgressPct(0);
      setActiveSegmentIdx(0);

      await recitationSynth.playBase64Audio(
        cached.audioBase64,
        cached.mimeType,
        plan,
        { rate, volume },
        {
          onSegmentChange: (idx) => setActiveSegmentIdx(idx),
          onProgress: (pct) => setProgressPct(pct),
          onLevel: (lvl) => setActiveLevel(lvl),
          onComplete: scheduleNextLoopOrFinish,
          onError: (msg) => {
            setIsPlaying(false);
            setTtsError(
              locale === 'ar'
                ? `تعذّر تشغيل الملف الصوتي (${msg}).`
                : `Audio playback error (${msg}).`
            );
          },
        }
      );
      return;
    }

    setIsPlaying(true);
    setProgressPct(0);
    setActiveSegmentIdx(0);
    recitationSynth.playPlan(
      plan,
      { engine, rate, volume },
      {
        onSegmentChange: (idx) => setActiveSegmentIdx(idx),
        onProgress: (pct) => setProgressPct(pct),
        onLevel: (lvl) => setActiveLevel(lvl),
        onComplete: scheduleNextLoopOrFinish,
      }
    );
  }, [
    engine,
    cacheKey,
    lemmaText,
    style,
    voice,
    locale,
    plan,
    rate,
    volume,
    scheduleNextLoopOrFinish,
  ]);

  useEffect(() => {
    startPlaybackRef.current = () => {
      void startPlayback();
    };
  }, [startPlayback]);

  const handlePlaySingle = useCallback(
    (seg: PhoneticSegment) => {
      setIsPlaying(true);
      setActiveSegmentIdx(seg.index);
      const pct =
        plan.totalDurationMs > 0
          ? Math.min(100, ((seg.startMs + seg.durationMs) / plan.totalDurationMs) * 100)
          : 0;
      setProgressPct(pct);
      recitationSynth.playSingleSegment(seg, rate, volume, {
        onLevel: (lvl) => setActiveLevel(lvl),
        onComplete: () => {
          setIsPlaying(false);
          setActiveSegmentIdx(-1);
          setActiveLevel(0);
        },
      });
    },
    [plan.totalDurationMs, rate, volume]
  );

  const handleDownloadWav = () => {
    const audio = loadedAudioMeta ?? audioCacheRef.current.get(cacheKey);
    if (!audio) return;
    const byteChars = atob(audio.audioBase64);
    const bytes = new Uint8Array(byteChars.length);
    for (let i = 0; i < byteChars.length; i++) bytes[i] = byteChars.charCodeAt(i);
    const blob = new Blob([bytes], { type: audio.mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${publicId || 'acl-entry'}-${voice}-${style}.wav`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleDialogOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      stopPlayback();
    }
    onOpenChange(nextOpen);
  };

  const handleStyleChange = (nextStyle: string) => {
    stopPlayback();
    setStyle(nextStyle as RecitationStyle);
  };

  const activeSegment =
    activeSegmentIdx >= 0 ? plan.segments[activeSegmentIdx] ?? null : null;

  const hasDownloadableAudio = Boolean(loadedAudioMeta);

  return (
    <Dialog open={open} onOpenChange={handleDialogOpenChange}>
      <DialogContent
        dir={dir}
        closeLabel={locale === 'ar' ? 'إغلاق دليل النطق' : 'Close pronunciation guide'}
        onOpenAutoFocus={(e) => {
          e.preventDefault();
          playBtnRef.current?.focus();
        }}
        className="max-w-2xl gap-4 p-4 sm:p-6 bg-card max-h-[92dvh] overflow-y-auto"
      >
        <DialogHeader className="pe-8 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold text-bronze">
              <Volume2 className="h-3.5 w-3.5" />
              <span>
                {locale === 'ar'
                  ? 'دليل النطق العربي وتقطيع الفونيمات'
                  : 'Arabic Spoken Audio & Phoneme Guide'}
              </span>
            </span>
            {publicId && (
              <>
                <span aria-hidden="true" className="text-muted-foreground">·</span>
                <span dir="ltr" className="font-mono text-[11px] text-muted-foreground tabular-nums">
                  {publicId}
                </span>
              </>
            )}
          </div>
          <DialogTitle className="font-arabic-display text-xl font-bold text-foreground">
            {locale === 'ar' ? (
              <>
                النطق العربي لمدخل{' '}
                <bdi dir="rtl">«{lemmaText}»</bdi>
              </>
            ) : (
              <>
                Spoken Pronunciation for{' '}
                <span className="inline-flex items-baseline">
                  &ldquo;<bdi dir="rtl">{lemmaText}</bdi>&rdquo;
                </span>
              </>
            )}
          </DialogTitle>
          <DialogDescription className="text-xs leading-relaxed">
            {locale === 'ar'
              ? 'استمع إلى النطق العربي الواضح مع تتبّع حيّ للمقاطع ومخارج الحروف والأوزان الصوتية.'
              : 'Listen to clear spoken Arabic audio paired with syllable, IPA, makhārij, and formant breakdown.'}
          </DialogDescription>
        </DialogHeader>

        {/* Archival Headword Stage with Live Syllable Highlighting */}
        <div className="acl-archival-frame acl-geometric-veil rounded-lg bg-surface-elevated p-4 sm:p-5 space-y-4">
          <div
            dir="rtl"
            className="flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 min-h-[76px]"
            aria-live="polite"
          >
            {plan.segments.map((seg) => {
              const isActive = seg.index === activeSegmentIdx;
              return (
                <button
                  key={seg.id}
                  type="button"
                  onClick={() => handlePlaySingle(seg)}
                  className={cn(
                    'relative inline-flex flex-col items-center rounded-lg px-3 py-1.5 transition-all cursor-pointer select-none',
                    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    isActive
                      ? 'bg-primary text-primary-foreground shadow-sm scale-105'
                      : 'bg-card/85 text-foreground border border-border/80 hover:border-bronze/60 hover:bg-card'
                  )}
                >
                  <span className="font-arabic-display text-3xl sm:text-4xl font-bold leading-[1.45]">
                    {seg.text}
                  </span>
                  <span
                    dir="ltr"
                    className={cn(
                      'font-mono text-[10px] tabular-nums',
                      isActive ? 'text-primary-foreground/85' : 'text-muted-foreground'
                    )}
                  >
                    /{seg.ipa}/
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
            <span dir="ltr" className="font-mono font-medium text-foreground">
              {displayIpa}
            </span>
            {displayLatin && (
              <>
                <span aria-hidden="true">·</span>
                <span dir="ltr" className="font-mono">
                  {displayLatin}
                </span>
              </>
            )}
            {root && (
              <>
                <span aria-hidden="true">·</span>
                <span>
                  {locale === 'ar' ? 'الجذر: ' : 'Root: '}
                  <span className="font-arabic-display font-bold text-primary">{root}</span>
                </span>
              </>
            )}
          </div>

          {pronunciations.length > 1 && (
            <div className="flex flex-wrap items-center justify-center gap-1.5 pt-1">
              {pronunciations.map((p, idx) => (
                <button
                  key={p.id ?? idx}
                  type="button"
                  onClick={() => setSelectedVarietyIdx(idx)}
                  className={cn(
                    'rounded-md border px-2.5 py-1 text-[11px] transition-colors',
                    idx === selectedVarietyIdx
                      ? 'border-bronze bg-bronze/15 text-bronze font-semibold'
                      : 'border-border bg-card text-muted-foreground hover:text-foreground'
                  )}
                >
                  <span dir="ltr" className="font-mono">{p.value}</span>
                  {p.varietyCode && (
                    <span className="ms-1.5 opacity-80">({p.varietyCode})</span>
                  )}
                </button>
              ))}
            </div>
          )}

          {/* Acoustic Level Meter & Progress */}
          <div className="space-y-2 pt-1">
            <div className="flex items-center justify-center gap-1 h-7" aria-hidden="true">
              {WAVE_BARS.map((baseH, idx) => {
                const wave = isPlaying
                  ? Math.max(0.18, baseH * (0.45 + activeLevel * 0.55))
                  : 0.14;
                return (
                  <motion.span
                    key={idx}
                    animate={{
                      scaleY: wave,
                      opacity: isPlaying ? 0.92 : 0.35,
                    }}
                    transition={{
                      duration: isPlaying ? 0.15 : 0.25,
                      delay: isPlaying ? idx * 0.012 : 0,
                    }}
                    className={cn(
                      'block h-7 w-1 origin-center rounded-full',
                      isPlaying ? 'bg-bronze' : 'bg-muted-foreground/50'
                    )}
                  />
                );
              })}
            </div>
            <Progress value={progressPct} className="h-1.5 bg-muted" />
            <div className="flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
              <span className="truncate">
                {activeSegment
                  ? locale === 'ar'
                    ? `المقطع النشط: «${activeSegment.text}» · ${activeSegment.vowel.labelAr} · ${activeSegment.makhraj.labelAr}`
                    : `Active: "${activeSegment.text}" · ${activeSegment.vowel.labelEn} · ${activeSegment.makhraj.labelEn}`
                  : locale === 'ar'
                    ? `${plan.segments.length} مقاطع · اضغط على أي مقطع للاستماع المفرد`
                    : `${plan.segments.length} syllables · Tap any syllable to isolate`}
              </span>
              <span dir="ltr" className="font-mono tabular-nums shrink-0">
                {totalSec}s
              </span>
            </div>
          </div>
        </div>

        {ttsError && (
          <Alert className="border-destructive/40 bg-destructive/5 py-2.5 px-3">
            <Info className="h-4 w-4 text-destructive" />
            <AlertDescription className="text-xs flex flex-wrap items-center justify-between gap-2">
              <span className="text-foreground">{ttsError}</span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-7 text-[11px]"
                onClick={() => {
                  setTtsError(null);
                  setEngine('formant');
                }}
              >
                {locale === 'ar' ? 'استخدام مولّد الفورمانت البديل' : 'Switch to Formant Synth'}
              </Button>
            </AlertDescription>
          </Alert>
        )}

        {/* Transport & Engine Controls */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            {isPlaying ? (
              <Button
                type="button"
                variant="destructive"
                size="sm"
                onClick={stopPlayback}
                className="flex-1 sm:flex-none h-10 sm:h-9 px-5"
              >
                <Square className="h-3.5 w-3.5 fill-current" />
                <span>{locale === 'ar' ? 'إيقاف' : 'Stop'}</span>
              </Button>
            ) : (
              <Button
                ref={playBtnRef}
                type="button"
                size="sm"
                disabled={isFetchingAudio}
                onClick={() => void startPlayback()}
                className="flex-1 sm:flex-none h-10 sm:h-9 px-5"
              >
                {isFetchingAudio ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Play className="h-3.5 w-3.5 fill-current" />
                )}
                <span>
                  {isFetchingAudio
                    ? locale === 'ar' ? 'جاري التوليد الصوتي...' : 'Generating audio...'
                    : engine === 'neural-tts'
                      ? locale === 'ar' ? 'تشغيل النطق العربي' : 'Speak Arabic'
                      : locale === 'ar' ? 'تشغيل المحاكاة' : 'Play Synth'}
                </span>
              </Button>
            )}

            <Button
              type="button"
              variant={loop ? 'secondary' : 'outline'}
              size="sm"
              aria-pressed={loop}
              onClick={() => setLoop((prev) => !prev)}
              className="h-10 sm:h-9"
            >
              <Repeat className={cn('h-3.5 w-3.5', loop && 'text-bronze')} />
              <span>{locale === 'ar' ? 'تكرار' : 'Loop'}</span>
            </Button>

            {engine === 'neural-tts' && (
              <Select
                value={voice}
                onValueChange={(v) => {
                  stopPlayback();
                  setVoice(v as GeminiVoiceName);
                }}
              >
                <SelectTrigger className="h-10 sm:h-9 w-auto min-w-[140px] text-xs" aria-label={locale === 'ar' ? 'اختيار الصوت' : 'Voice'}>
                  <Sparkles className="h-3.5 w-3.5 text-bronze me-1.5" />
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {VOICE_OPTIONS.map((v) => (
                    <SelectItem key={v.id} value={v.id} className="text-xs">
                      {locale === 'ar' ? v.ar : v.en}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}

            <Select
              value={engine}
              onValueChange={(v) => {
                stopPlayback();
                setTtsError(null);
                setEngine(v as RecitationEngine);
              }}
            >
              <SelectTrigger className="h-10 sm:h-9 w-auto min-w-[130px] text-xs" aria-label={locale === 'ar' ? 'محرك الصوت' : 'Audio engine'}>
                <Waves className="h-3.5 w-3.5 me-1.5" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="neural-tts" className="text-xs">
                  {locale === 'ar' ? 'نطق عربي طبيعي' : 'Neural Arabic Audio'}
                </SelectItem>
                <SelectItem value="formant" className="text-xs">
                  {locale === 'ar' ? 'محاكاة فورمانت' : 'Formant Synth'}
                </SelectItem>
                {hasBrowserArabic && (
                  <SelectItem value="browser-tts" className="text-xs">
                    {locale === 'ar' ? 'صوت المتصفح' : 'Browser Voice'}
                  </SelectItem>
                )}
              </SelectContent>
            </Select>

            {hasDownloadableAudio && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleDownloadWav}
                className="h-10 sm:h-9 text-xs"
              >
                <Download className="h-3.5 w-3.5" />
                <span>WAV</span>
              </Button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-lg border border-border bg-muted/35 p-3">
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground font-medium">
                  {locale === 'ar' ? 'سرعة الإلقاء' : 'Playback Speed'}
                </span>
                <span dir="ltr" className="font-mono font-semibold text-foreground tabular-nums">
                  {rate.toFixed(2)}×
                </span>
              </div>
              <Slider
                min={0.5}
                max={1.5}
                step={0.05}
                value={[rate]}
                onValueChange={([v]) => setRate(v ?? 1)}
                aria-label={locale === 'ar' ? 'سرعة الإلقاء' : 'Playback speed'}
              />
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground font-medium">
                  {locale === 'ar' ? 'مستوى الصوت' : 'Volume'}
                </span>
                <span dir="ltr" className="font-mono font-semibold text-foreground tabular-nums">
                  {Math.round(volume * 100)}%
                </span>
              </div>
              <Slider
                min={0.1}
                max={1}
                step={0.05}
                value={[volume]}
                onValueChange={([v]) => setVolume(v ?? 0.85)}
                aria-label={locale === 'ar' ? 'مستوى الصوت' : 'Volume'}
              />
            </div>
          </div>
        </div>

        {/* Reading Style & Phoneme / Makharij Breakdown */}
        <Tabs value={style} onValueChange={handleStyleChange} className="w-full space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <span className="text-xs font-semibold text-muted-foreground">
              {locale === 'ar' ? 'أسلوب النطق والتقطيع:' : 'Articulation Style:'}
            </span>
            <TabsList className="grid w-full sm:w-auto grid-cols-3 h-9">
              <TabsTrigger value="classical" className="text-xs px-3">
                {locale === 'ar' ? 'فصحى تراثية' : 'Classical'}
              </TabsTrigger>
              <TabsTrigger value="standard" className="text-xs px-3">
                {locale === 'ar' ? 'معياري' : 'Standard'}
              </TabsTrigger>
              <TabsTrigger value="syllable" className="text-xs px-3">
                {locale === 'ar' ? 'تقطيع مقطعي' : 'Syllables'}
              </TabsTrigger>
            </TabsList>
          </div>

          <Separator />

          <TabsContent value={style} className="mt-0 space-y-3">
            {/* Compact Prosody Summary (clean hairline row, no clutter) */}
            <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
              <span className="tabular-nums">
                {locale === 'ar' ? `الحروف: ${plan.letterCount}` : `Letters: ${plan.letterCount}`}
              </span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">
                {locale === 'ar' ? `مقاطع قصيرة: ${plan.shortCount}` : `Short: ${plan.shortCount}`}
              </span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums text-bronze font-medium">
                {locale === 'ar'
                  ? `مدود طويلة: ${plan.longCount + plan.overlongCount}`
                  : `Long vowels: ${plan.longCount + plan.overlongCount}`}
              </span>
            </div>

            {/* Phoneme, IPA, Formants & Makharij Breakdown Table */}
            <div className="rounded-lg border border-border overflow-hidden max-h-56 overflow-y-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/50 hover:bg-muted/50">
                    <TableHead className="text-start text-[11px] h-9">
                      {locale === 'ar' ? 'المقطع' : 'Syllable'}
                    </TableHead>
                    <TableHead className="text-start text-[11px] h-9">
                      {locale === 'ar' ? 'الفونيم (IPA / الفورمانت)' : 'Phoneme (IPA / F1·F2)'}
                    </TableHead>
                    <TableHead className="text-start text-[11px] h-9">
                      {locale === 'ar' ? 'مخرج الحرف' : 'Articulation (Makhraj)'}
                    </TableHead>
                    <TableHead className="text-start text-[11px] h-9">
                      {locale === 'ar' ? 'الحركة والوزن' : 'Vowel & Weight'}
                    </TableHead>
                    <TableHead className="text-end text-[11px] h-9">
                      {locale === 'ar' ? 'سماع' : 'Play'}
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {plan.segments.map((seg) => {
                    const isActive = seg.index === activeSegmentIdx;
                    return (
                      <TableRow key={seg.id} className={cn(isActive && 'bg-primary/10')}>
                        <TableCell className="py-2 font-arabic-display text-lg font-bold">
                          {seg.text}
                          {seg.hasShadda && (
                            <span className="ms-1.5 font-sans text-[10px] font-medium text-bronze">
                              {locale === 'ar' ? '(تشديد)' : '(gem.)'}
                            </span>
                          )}
                        </TableCell>
                        <TableCell className="py-2 text-xs">
                          <span dir="ltr" className="font-mono font-semibold text-foreground block">
                            /{seg.ipa}/
                          </span>
                          <span dir="ltr" className="font-mono text-[10px] text-muted-foreground tabular-nums">
                            F1 {seg.vowel.formants[0]}Hz · F2 {seg.vowel.formants[1]}Hz
                          </span>
                        </TableCell>
                        <TableCell className="py-2 text-xs">
                          <span className="text-foreground">
                            {locale === 'ar' ? seg.makhraj.labelAr : seg.makhraj.labelEn}
                          </span>
                          {(seg.makhraj.isEmphatic || seg.makhraj.isGuttural) && (
                            <span className="ms-1.5 text-[10px] font-medium text-bronze">
                              {seg.makhraj.isEmphatic
                                ? locale === 'ar' ? '· تفخيم' : '· emphatic'
                                : locale === 'ar' ? '· حلقي' : '· guttural'}
                            </span>
                          )}
                        </TableCell>
                        <TableCell className="py-2 text-xs text-muted-foreground whitespace-nowrap">
                          {locale === 'ar'
                            ? `${seg.vowel.labelAr} (${seg.weightLabelAr})`
                            : `${seg.vowel.labelEn} (${seg.weightLabelEn})`}
                        </TableCell>
                        <TableCell className="py-2 text-end">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            onClick={() => handlePlaySingle(seg)}
                            aria-label={
                              locale === 'ar'
                                ? `استماع إلى المقطع ${seg.text}`
                                : `Play syllable ${seg.text}`
                            }
                          >
                            <Volume2 className="h-3.5 w-3.5" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          </TabsContent>
        </Tabs>

        {/* Scientific Provenance Notice */}
        <Alert className="border-bronze/25 bg-surface-elevated/80 py-2 px-3">
          <Info className="h-3.5 w-3.5 text-bronze" />
          <AlertDescription className="text-[11px] leading-relaxed text-muted-foreground">
            {engine === 'neural-tts'
              ? locale === 'ar'
                ? 'تنويه علمي: يُولَّد النطق العربي المنطوق صوتياً عبر نموذج نطق عصبي تعليمي لبيان الضبط الفصيح ومخارج الحروف، ولا يُعدّ تسجيلاً تراثياً مسنداً.'
                : 'Scientific notice: Spoken Arabic audio is generated by an educational neural speech model illustrating Classical diacritics and articulation points, not an archival historical recording.'
              : locale === 'ar'
                ? 'تنويه علمي: هذه المحاكاة الصوتية أداة تعليمية مولّدة رقمياً لبيان الإيقاع المقطعي ومخارج الحروف الفصحى، ولا تُمثّل شاهداً سماعياً تاريخياً.'
                : 'Scientific notice: This audio is a digitally synthesized educational simulation illustrating syllabic cadence and makhārij—not an attested historical recording.'}
          </AlertDescription>
        </Alert>
      </DialogContent>
    </Dialog>
  );
}
