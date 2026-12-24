import { NextRequest, NextResponse } from 'next/server';
import {
  extractBearerToken,
  getSessionCookieOptions,
  revokeSession,
} from '@/lib/auth/security';

export async function POST(req: NextRequest) {
  const token = extractBearerToken(req);
  if (token) {
    revokeSession(token);
  }
  const res = NextResponse.json({ ok: true });
  res.cookies.set('acl_session', '', getSessionCookieOptions(req, { maxAge: 0 }));
  return res;
}
