import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth/security';
import { deleteRelation } from '@/lib/services/lexicon-service';

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = requireAuth(req, 'entries:write');
  if ('errorStatus' in auth) {
    return NextResponse.json({ error: auth.errorMessage }, { status: auth.errorStatus });
  }

  const { id } = await context.params;
  const decodedId = decodeURIComponent(id);
  const removed = deleteRelation(decodedId);
  if (!removed) {
    return NextResponse.json({ error: 'العلاقة المعجمية غير موجودة.' }, { status: 404 });
  }
  return NextResponse.json({ deleted: true, id: decodedId });
}
