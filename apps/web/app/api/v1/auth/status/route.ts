import { NextResponse } from 'next/server';
import { hasAnyAdminUser } from '@/lib/auth/security';

export async function GET() {
  const needsSetup = !hasAnyAdminUser();
  const hasEnvPasscode = Boolean(process.env.ACL_ADMIN_PASSCODE?.trim());
  return NextResponse.json({
    needsSetup,
    hasEnvPasscode,
  });
}
