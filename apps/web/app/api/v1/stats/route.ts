import { NextRequest, NextResponse } from 'next/server';
import { getDashboardStats, getPublicDashboardStats } from '@/lib/services/lexicon-service';
import { canReadUnpublishedEntries, getSessionUser } from '@/lib/auth/security';

export async function GET(req: NextRequest) {
  const stats = canReadUnpublishedEntries(getSessionUser(req))
    ? getDashboardStats()
    : getPublicDashboardStats();
  return NextResponse.json(stats);
}
