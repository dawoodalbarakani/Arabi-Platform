import { NextResponse } from 'next/server';
import { getDashboardStats } from '@/lib/services/lexicon-service';

export async function GET() {
  return NextResponse.json(getDashboardStats());
}
