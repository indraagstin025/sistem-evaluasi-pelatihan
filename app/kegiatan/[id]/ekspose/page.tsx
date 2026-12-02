import React from 'react';
import { redirect } from 'next/navigation';
import { canAccessKegiatan, getSessionUser } from '@/lib/auth';
import KegiatanEksposeClient from '@/components/kegiatan/KegiatanEksposeClient';

export const dynamic = 'force-dynamic';

export default async function KegiatanEksposePage({
  params,
}: {
  params: { id: string };
}) {
  const user = await getSessionUser();
  if (!user) redirect('/login');
  if (user.mustChangePassword) redirect('/ganti-sandi');

  const allowed = await canAccessKegiatan(user, params.id);
  if (!allowed) redirect('/kegiatan');

  return <KegiatanEksposeClient kegiatanId={params.id} viewerRole={user.role} />;
}
