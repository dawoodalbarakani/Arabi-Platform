import { NextRequest, NextResponse } from 'next/server';
import { listRecentEvents } from '@/lib/services/lexicon-service';
import { getDb } from '@/lib/db/sqlite';
import { requireAuth } from '@/lib/auth/security';

export async function GET(req: NextRequest) {
  const auth = requireAuth(req, 'audit:read');
  if ('errorStatus' in auth) {
    return NextResponse.json({ error: auth.errorMessage }, { status: auth.errorStatus });
  }

  const limit = Math.min(100, Number(req.nextUrl.searchParams.get('limit') ?? 40) || 40);
  const events = listRecentEvents(limit);
  const db = getDb();
  const aiSuggestions = (
    db
      .prepare(
        `SELECT id, entry_id as entryId, task_type as taskType, prompt_summary as promptSummary,
                provider, model, status, is_ai_generated as isAiGenerated,
                execution_ms as executionMs, created_at as createdAt
         FROM ai_suggestion ORDER BY created_at DESC LIMIT 20`
      )
      .all() as Array<Record<string, unknown>>
  ).map((row) => ({ ...row }));

  return NextResponse.json({ events, aiSuggestions });
}
