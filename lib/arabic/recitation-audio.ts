'use client';

/**
 * Arabic Recitation Audio Engine
 * Supports:
 * 1) Real neural spoken Arabic audio (base64 WAV from server-side Gemini TTS + real-time amplitude analyser)
 * 2) Classical formant-filtered Web Audio harmonic synthesis (educational fallback & syllable isolation)
 * 3) Optional browser Web Speech API Arabic voice
 */

import type { PhoneticSegment, PronunciationPlan } from './pronunciation';

export type RecitationEngine = 'neural-tts' | 'formant' | 'browser-tts';

export interface PlaybackCallbacks {
  onSegmentChange?: (segmentIndex: number, segment: PhoneticSegment | null) => void;
  onProgress?: (progressPct: number, elapsedMs: number) => void;
  onComplete?: () => void;
  onLevel?: (level: number) => void;
  onError?: (message: string) => void;
}

function base64ToBlob(base64: string, mimeType: string): Blob {
  const byteChars = atob(base64);
  const byteNums = new Uint8Array(byteChars.length);
  for (let i = 0; i < byteChars.length; i++) {
    byteNums[i] = byteChars.charCodeAt(i);
  }
  return new Blob([byteNums], { type: mimeType || 'audio/wav' });
}

class ClassicalRecitationSynth {
  private ctx: AudioContext | null = null;
  private rafId: number | null = null;
  private timers: number[] = [];
  private activeNodes: AudioNode[] = [];
  private activeAudio: HTMLAudioElement | null = null;
  private activeObjectUrl: string | null = null;
  private playing = false;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public isPlaying(): boolean {
    return this.playing;
  }

  public stop(): void {
    this.playing = false;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    for (const id of this.timers) {
      window.clearTimeout(id);
    }
    this.timers = [];
    if (this.activeAudio) {
      try {
        this.activeAudio.pause();
        this.activeAudio.currentTime = 0;
        this.activeAudio.onended = null;
        this.activeAudio.onerror = null;
      } catch {
        // ignore audio cleanup issues
      }
      this.activeAudio = null;
    }
    if (this.activeObjectUrl) {
      try {
        URL.revokeObjectURL(this.activeObjectUrl);
      } catch {
        // ignore revoke issues
      }
      this.activeObjectUrl = null;
    }
    for (const node of this.activeNodes) {
      try {
        if ('stop' in node && typeof (node as OscillatorNode).stop === 'function') {
          (node as OscillatorNode).stop();
        }
        node.disconnect();
      } catch {
        // node may already have stopped
      }
    }
    this.activeNodes = [];
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore speech synthesis errors
      }
    }
  }

  public async playBase64Audio(
    audioBase64: string,
    mimeType: string,
    plan: PronunciationPlan,
    options: { rate: number; volume: number },
    callbacks?: PlaybackCallbacks
  ): Promise<void> {
    this.stop();
    if (typeof window === 'undefined') return;

    const blob = base64ToBlob(audioBase64, mimeType);
    const url = URL.createObjectURL(blob);
    const audio = new Audio(url);
    audio.playbackRate = Math.max(0.5, Math.min(1.5, options.rate));
    audio.volume = Math.max(0.05, Math.min(1, options.volume));

    this.activeObjectUrl = url;
    this.activeAudio = audio;
    this.playing = true;

    let analyser: AnalyserNode | null = null;
    let timeData: Uint8Array<ArrayBuffer> | null = null;

    const ctx = this.ensureContext();
    if (ctx) {
      try {
        const src = ctx.createMediaElementSource(audio);
        analyser = ctx.createAnalyser();
        analyser.fftSize = 256;
        src.connect(analyser);
        analyser.connect(ctx.destination);
        this.activeNodes.push(src, analyser);
        timeData = new Uint8Array(new ArrayBuffer(analyser.frequencyBinCount));
      } catch {
        analyser = null;
      }
    }

    let lastSegIdx = -1;
    const tick = () => {
      if (!this.playing || this.activeAudio !== audio) return;
      const duration = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : 1.2;
      const ratio = Math.max(0, Math.min(1, audio.currentTime / duration));
      callbacks?.onProgress?.(ratio * 100, audio.currentTime * 1000);

      if (plan.segments.length > 0) {
        const targetMs = ratio * Math.max(plan.totalDurationMs, 1);
        let matched = plan.segments[0];
        for (const seg of plan.segments) {
          if (targetMs >= seg.startMs) matched = seg;
        }
        if (matched && matched.index !== lastSegIdx) {
          lastSegIdx = matched.index;
          callbacks?.onSegmentChange?.(matched.index, matched);
        }
      }

      if (analyser && timeData) {
        analyser.getByteTimeDomainData(timeData);
        let peak = 0;
        for (let i = 0; i < timeData.length; i++) {
          const amp = Math.abs(timeData[i] - 128) / 128;
          if (amp > peak) peak = amp;
        }
        callbacks?.onLevel?.(Math.min(1, Math.max(0.12, peak * 2.2)));
      } else {
        callbacks?.onLevel?.(0.55 + Math.sin(audio.currentTime * 14) * 0.25);
      }

      if (!audio.paused && !audio.ended) {
        this.rafId = requestAnimationFrame(tick);
      }
    };

    audio.onended = () => {
      if (this.activeAudio !== audio) return;
      this.stop();
      callbacks?.onProgress?.(100, Math.round((audio.duration || 1) * 1000));
      callbacks?.onLevel?.(0);
      callbacks?.onSegmentChange?.(-1, null);
      callbacks?.onComplete?.();
    };

    audio.onerror = () => {
      if (this.activeAudio !== audio) return;
      this.stop();
      callbacks?.onError?.('AUDIO_DECODE_FAILED');
    };

    try {
      await audio.play();
      this.rafId = requestAnimationFrame(tick);
    } catch (err) {
      this.stop();
      callbacks?.onError?.(err instanceof Error ? err.message : 'AUDIO_PLAY_FAILED');
    }
  }

  private scheduleSegmentTone(
    ctx: AudioContext,
    seg: PhoneticSegment,
    startTime: number,
    durationSec: number,
    volume: number
  ): void {
    const masterGain = ctx.createGain();
    const safeVol = Math.max(0.02, Math.min(1, volume)) * 0.28;
    const baseFreq = (seg.makhraj.isEmphatic ? 128 : 148) * seg.pitchMultiplier;

    masterGain.gain.setValueAtTime(0.0001, startTime);
    masterGain.gain.exponentialRampToValueAtTime(
      safeVol * (0.75 + seg.stress * 0.25),
      startTime + Math.min(0.055, durationSec * 0.2)
    );
    masterGain.gain.setValueAtTime(safeVol * 0.85, startTime + durationSec * 0.65);
    masterGain.gain.exponentialRampToValueAtTime(0.0001, startTime + durationSec);
    masterGain.connect(ctx.destination);
    this.activeNodes.push(masterGain);

    if (
      seg.makhraj.consonantClass === 'fricative' ||
      seg.makhraj.consonantClass === 'stop' ||
      seg.makhraj.consonantClass === 'affricate'
    ) {
      const burstLen = Math.max(1, Math.floor(ctx.sampleRate * Math.min(0.055, durationSec * 0.22)));
      const buffer = ctx.createBuffer(1, burstLen, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < burstLen; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / burstLen);
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(
        seg.makhraj.isGuttural ? 950 : seg.makhraj.isEmphatic ? 1600 : 2800,
        startTime
      );
      filter.Q.setValueAtTime(2.6, startTime);

      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(safeVol * 0.28, startTime);
      nGain.gain.exponentialRampToValueAtTime(0.0001, startTime + burstLen / ctx.sampleRate);

      noise.connect(filter);
      filter.connect(nGain);
      nGain.connect(ctx.destination);
      noise.start(startTime);
      this.activeNodes.push(noise, filter, nGain);
    }

    const [f1, f2, f3] = seg.vowel.formants;
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(baseFreq * 1.01, startTime);
    osc.frequency.exponentialRampToValueAtTime(baseFreq, startTime + 0.04);
    osc.frequency.linearRampToValueAtTime(baseFreq * 0.94, startTime + durationSec);

    const oscSub = ctx.createOscillator();
    oscSub.type = 'triangle';
    oscSub.frequency.setValueAtTime(baseFreq * 0.5, startTime);

    const subGain = ctx.createGain();
    subGain.gain.setValueAtTime(0.22, startTime);

    const formant1 = ctx.createBiquadFilter();
    formant1.type = 'bandpass';
    formant1.frequency.setValueAtTime(seg.makhraj.isEmphatic ? f1 * 0.88 : f1, startTime);
    formant1.Q.setValueAtTime(5.5, startTime);

    const formant2 = ctx.createBiquadFilter();
    formant2.type = 'bandpass';
    formant2.frequency.setValueAtTime(seg.makhraj.isEmphatic ? f2 * 0.78 : f2, startTime);
    formant2.Q.setValueAtTime(7.0, startTime);

    const formant3 = ctx.createBiquadFilter();
    formant3.type = 'bandpass';
    formant3.frequency.setValueAtTime(f3, startTime);
    formant3.Q.setValueAtTime(8.5, startTime);

    const g1 = ctx.createGain();
    const g2 = ctx.createGain();
    const g3 = ctx.createGain();
    g1.gain.value = 1.0;
    g2.gain.value = 0.65;
    g3.gain.value = 0.25;

    osc.connect(formant1);
    osc.connect(formant2);
    osc.connect(formant3);
    oscSub.connect(subGain);
    subGain.connect(masterGain);

    formant1.connect(g1);
    formant2.connect(g2);
    formant3.connect(g3);
    g1.connect(masterGain);
    g2.connect(masterGain);
    g3.connect(masterGain);

    osc.start(startTime);
    oscSub.start(startTime);
    osc.stop(startTime + durationSec + 0.02);
    oscSub.stop(startTime + durationSec + 0.02);
    this.activeNodes.push(osc, oscSub, subGain, formant1, formant2, formant3, g1, g2, g3);
  }

  public playSingleSegment(
    segment: PhoneticSegment,
    rate = 1,
    volume = 0.75,
    callbacks?: PlaybackCallbacks
  ): void {
    this.stop();
    const ctx = this.ensureContext();
    const durationMs = Math.max(120, Math.round(segment.durationMs / Math.max(0.5, rate)));
    this.playing = true;
    callbacks?.onSegmentChange?.(segment.index, segment);
    callbacks?.onLevel?.(0.78);

    if (ctx) {
      this.scheduleSegmentTone(ctx, segment, ctx.currentTime + 0.02, durationMs / 1000, volume);
    }

    const doneId = window.setTimeout(() => {
      this.playing = false;
      callbacks?.onLevel?.(0);
      callbacks?.onComplete?.();
    }, durationMs + 40);
    this.timers.push(doneId);
  }

  public playPlan(
    plan: PronunciationPlan,
    options: {
      engine: RecitationEngine;
      rate: number;
      volume: number;
    },
    callbacks?: PlaybackCallbacks
  ): boolean {
    this.stop();
    if (plan.segments.length === 0) return false;

    const rate = Math.max(0.5, Math.min(1.5, options.rate));
    const totalMs = Math.max(200, Math.round(plan.totalDurationMs / rate));
    this.playing = true;

    let usedBrowserTts = false;
    if (
      options.engine === 'browser-tts' &&
      typeof window !== 'undefined' &&
      'speechSynthesis' in window
    ) {
      const voices = window.speechSynthesis.getVoices();
      const arVoice = voices.find((v) => v.lang.toLowerCase().startsWith('ar'));
      if (arVoice) {
        usedBrowserTts = true;
        const utter = new SpeechSynthesisUtterance(plan.cleanedText);
        utter.voice = arVoice;
        utter.lang = arVoice.lang;
        utter.rate = Math.max(0.55, Math.min(1.3, rate * 0.85));
        utter.volume = Math.max(0.05, Math.min(1, options.volume));
        utter.onend = () => {
          this.stop();
          callbacks?.onProgress?.(100, totalMs);
          callbacks?.onLevel?.(0);
          callbacks?.onSegmentChange?.(-1, null);
          callbacks?.onComplete?.();
        };
        utter.onerror = () => {
          this.stop();
          callbacks?.onComplete?.();
        };
        window.speechSynthesis.speak(utter);
      }
    }

    const ctx = usedBrowserTts ? null : this.ensureContext();
    const audioStart = ctx ? ctx.currentTime + 0.03 : 0;
    const wallStart = performance.now();

    for (const seg of plan.segments) {
      const segStartMs = Math.round(seg.startMs / rate);
      const segDurMs = Math.max(100, Math.round(seg.durationMs / rate));

      if (ctx) {
        this.scheduleSegmentTone(ctx, seg, audioStart + segStartMs / 1000, segDurMs / 1000, options.volume);
      }

      const tId = window.setTimeout(() => {
        if (!this.playing) return;
        callbacks?.onSegmentChange?.(seg.index, seg);
        callbacks?.onLevel?.(0.45 + seg.stress * 0.5);
      }, segStartMs);
      this.timers.push(tId);
    }

    const tick = () => {
      if (!this.playing) return;
      const elapsed = performance.now() - wallStart;
      const pct = Math.min(100, (elapsed / totalMs) * 100);
      callbacks?.onProgress?.(pct, Math.min(totalMs, elapsed));
      if (elapsed < totalMs) {
        this.rafId = requestAnimationFrame(tick);
      }
    };
    this.rafId = requestAnimationFrame(tick);

    if (!usedBrowserTts) {
      const endId = window.setTimeout(() => {
        if (!this.playing) return;
        this.playing = false;
        if (this.rafId !== null) {
          cancelAnimationFrame(this.rafId);
          this.rafId = null;
        }
        callbacks?.onProgress?.(100, totalMs);
        callbacks?.onLevel?.(0);
        callbacks?.onSegmentChange?.(-1, null);
        callbacks?.onComplete?.();
      }, totalMs + 60);
      this.timers.push(endId);
    }

    return usedBrowserTts;
  }
}

export const recitationSynth = new ClassicalRecitationSynth();

export function hasArabicBrowserVoice(): boolean {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return false;
  return window.speechSynthesis.getVoices().some((v) => v.lang.toLowerCase().startsWith('ar'));
}
