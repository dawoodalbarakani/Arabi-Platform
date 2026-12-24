import React from 'react';
import { notFound, redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import { getEntryDetail, listSources } from '@/lib/services/lexicon-service';
import { hasPermission } from '@/lib/acl/constants';
import { getSessionUserFromToken } from '@/lib/auth/security';
import { EntryEditorClient } from '@/components/admin/entry-editor-client';

export const dynamic = 'force-dynamic';

export default async function EditEntryPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const cookieStore = await cookies();
  const user = getSessionUserFromToken(cookieStore.get('acl_session')?.value);
  if (!user || !hasPermission(user.role, 'entries:write')) {
    redirect('/admin');
  }

  const entry = getEntryDetail(decodeURIComponent(id));
  if (!entry) {
    notFound();
  }
  const sources = listSources();
  return <EntryEditorClient initialEntry={entry} allSources={sources} />;
}
