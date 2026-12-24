import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db/sqlite';

export async function GET() {
  try {
    const db = getDb();
    const row = db.prepare('SELECT COUNT(*) as entries FROM lexical_entry').get() as {
      entries: number;
    };
    return NextResponse.json({
      status: 'ok',
      database: 'sqlite',
      fts5: true,
      schemaVersion: '1.0',
      entries: row.entries,
      aiConfigured: Boolean(process.env.GEMINI_API_KEY),
    });
  } catch (err) {
    return NextResponse.json(
      { status: 'error', message: err instanceof Error ? err.message : 'Database error' },
      { status: 500 }
    );
  }
}
