import crypto from 'node:crypto';
import { GoogleGenAI } from '@google/genai';
import { getDb } from '@/lib/db/sqlite';

export interface AiLexiconSuggestionResult {
  id: string;
  provider: string;
  model: string;
  isAiGenerated: true;
  status: 'draft';
  executionMs: number;
  data: {
    suggestedPartOfSpeech: string[];
    suggestedRoot: string | null;
    suggestedPattern: string | null;
    draftDefinitionsAr: string[];
    draftDefinitionEn: string;
    potentialSemanticRelations: string[];
    scientificCaveatAr: string;
  };
}

/**
 * Optional server-side AI-assisted lexicographic drafting using @google/genai (gemini-helium).
 *
 * Scientific Guardrails (ACL-EDITORIAL-001 §17):
 * - Always flagged is_ai_generated = 1.
 * - Saved strictly as draft suggestion in `ai_suggestion` table.
 * - NEVER fabricates historical quotations or citations.
 * - Human review & independent source verification mandatory before publication.
 */
export async function generateLexiconDraftSuggestion(params: {
  lemmaText: string;
  entryId?: string | null;
  contextNote?: string;
}): Promise<AiLexiconSuggestionResult> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('AI_NOT_CONFIGURED');
  }

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });

  const startedAt = Date.now();
  const model = 'gemini-helium';

  const systemInstruction = `You are a scholarly Arabic lexicographic research assistant supporting human editors of the Arabic Comprehensive Lexicon (ACL).
STRICT SCIENTIFIC RULES:
1. Return ONLY structured draft proposals for human editorial review.
2. NEVER fabricate historical quotations, page numbers, book citations, or author attributions.
3. If an Arabic root is uncertain, borrowed, or dialectal, set suggestedRoot to null rather than guessing.
4. Keep Arabic definitions direct, non-circular, starting with genus + differentia.`;

  const prompt = `Provide an initial draft lexicographic analysis for the Arabic headword: "${params.lemmaText}".${
    params.contextNote ? `\nEditorial context: ${params.contextNote}` : ''
  }`;

  const interaction = await ai.interactions.create({
    model,
    input: prompt,
    system_instruction: systemInstruction,
    generation_config: { thinking_level: 'low' },
    store: false,
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: {
        type: 'object',
        properties: {
          suggestedPartOfSpeech: {
            type: 'array',
            items: { type: 'string' },
          },
          suggestedRoot: { type: 'string' },
          suggestedPattern: { type: 'string' },
          draftDefinitionsAr: {
            type: 'array',
            items: { type: 'string' },
          },
          draftDefinitionEn: { type: 'string' },
          potentialSemanticRelations: {
            type: 'array',
            items: { type: 'string' },
          },
          scientificCaveatAr: { type: 'string' },
        },
        required: [
          'suggestedPartOfSpeech',
          'draftDefinitionsAr',
          'draftDefinitionEn',
          'potentialSemanticRelations',
          'scientificCaveatAr',
        ],
      },
    },
  });

  const executionMs = Date.now() - startedAt;
  const rawText = interaction.output_text?.trim() || '{}';
  const parsed = JSON.parse(rawText) as {
    suggestedPartOfSpeech?: string[];
    suggestedRoot?: string;
    suggestedPattern?: string;
    draftDefinitionsAr?: string[];
    draftDefinitionEn?: string;
    potentialSemanticRelations?: string[];
    scientificCaveatAr?: string;
  };

  const data = {
    suggestedPartOfSpeech: parsed.suggestedPartOfSpeech ?? [],
    suggestedRoot: parsed.suggestedRoot?.trim() ? parsed.suggestedRoot.trim() : null,
    suggestedPattern: parsed.suggestedPattern?.trim() ? parsed.suggestedPattern.trim() : null,
    draftDefinitionsAr: parsed.draftDefinitionsAr ?? [],
    draftDefinitionEn: parsed.draftDefinitionEn ?? '',
    potentialSemanticRelations: parsed.potentialSemanticRelations ?? [],
    scientificCaveatAr:
      parsed.scientificCaveatAr ??
      'مقترح آلي أولي غير موثق بمصادر أولية؛ يلزم التحقق البشري قبل الاعتماد.',
  };

  const id = crypto.randomUUID();
  const db = getDb();
  db.prepare(
    `INSERT INTO ai_suggestion(
      id, entry_id, task_type, prompt_summary, provider, model,
      suggestion_json, status, is_ai_generated, execution_ms
    ) VALUES (?, ?, 'draft_lexicon_analysis', ?, 'google-genai', ?, ?, 'draft', 1, ?)`
  ).run(
    id,
    params.entryId ?? null,
    `Draft analysis for: ${params.lemmaText}`,
    model,
    JSON.stringify(data),
    executionMs
  );

  return {
    id,
    provider: 'google-genai',
    model,
    isAiGenerated: true,
    status: 'draft',
    executionMs,
    data,
  };
}
