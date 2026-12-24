import { GoogleGenAI } from '@google/genai';
import type { RecitationStyle } from '@/lib/arabic/pronunciation';

// Dedicated module-scope v1beta audio client per Gemini Speech & Audio skill.
const audioAi = process.env.GEMINI_API_KEY
  ? new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      apiVersion: 'v1beta',
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    })
  : null;

export type GeminiVoiceName = 'Charon' | 'Kore' | 'Fenrir' | 'Puck' | 'Zephyr';

export interface TtsAudioResult {
  audioBase64: string;
  mimeType: string;
  model: string;
  voice: GeminiVoiceName;
  style: RecitationStyle;
  cached: boolean;
}

const STYLE_PROMPTS: Record<RecitationStyle, string> = {
  classical:
    'Recite in measured, resonant Classical Arabic (Al-Fusha al-Turathiyya) with full, crisp diacritic vowels and clear articulation of gutturals and emphatics.',
  standard:
    'Pronounce clearly in Modern Standard Arabic with natural studio articulation and accurate short and long vowels.',
  syllable:
    'Enunciate slowly and clearly in Classical Arabic, giving distinct phonetic weight to every syllable, shadda gemination, and long vowel.',
};

const MAX_CACHE_ITEMS = 120;
const audioCache = new Map<string, Omit<TtsAudioResult, 'cached'>>();

function putCache(key: string, value: Omit<TtsAudioResult, 'cached'>): void {
  if (audioCache.size >= MAX_CACHE_ITEMS) {
    const oldestKey = audioCache.keys().next().value;
    if (oldestKey) audioCache.delete(oldestKey);
  }
  audioCache.set(key, value);
}

export function isGeminiTtsConfigured(): boolean {
  return Boolean(process.env.GEMINI_API_KEY && audioAi);
}

export async function generateArabicPronunciationSpeech(params: {
  text: string;
  style?: RecitationStyle;
  voice?: GeminiVoiceName;
}): Promise<TtsAudioResult> {
  if (!audioAi || !process.env.GEMINI_API_KEY) {
    throw new Error('TTS_NOT_CONFIGURED');
  }

  const cleanText = params.text.trim();
  if (!cleanText) {
    throw new Error('EMPTY_TEXT');
  }

  const style: RecitationStyle = params.style ?? 'classical';
  const voice: GeminiVoiceName = params.voice ?? 'Charon';
  const cacheKey = `${cleanText}::${style}::${voice}`;

  const hit = audioCache.get(cacheKey);
  if (hit) {
    return { ...hit, cached: true };
  }

  const model = 'gemini-3.8-flash-lite-tts';
  const interaction = await audioAi.interactions.create({
    model,
    input: [
      {
        type: 'text',
        text: cleanText,
        annotations: [
          {
            type: 'speech_metadata',
            style: STYLE_PROMPTS[style],
          },
        ],
      },
    ],
    response_format: { type: 'audio' },
    generation_config: {
      speech_config: [{ voice }],
    },
    store: false,
  });

  const audio = interaction.output_audio;
  if (!audio?.data) {
    throw new Error('EMPTY_AUDIO_RESPONSE');
  }

  const record: Omit<TtsAudioResult, 'cached'> = {
    audioBase64: audio.data,
    mimeType: audio.mime_type ?? 'audio/wav',
    model,
    voice,
    style,
  };
  putCache(cacheKey, record);

  return { ...record, cached: false };
}
