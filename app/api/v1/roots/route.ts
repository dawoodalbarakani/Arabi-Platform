import { NextResponse } from 'next/server';
import { listRoots } from '@/lib/services/lexicon-service';

export async function GET() {
  return NextResponse.json({ roots: listRoots() });
}
