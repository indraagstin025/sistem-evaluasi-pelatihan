import { redirect } from 'next/navigation';

export const dynamic = 'force-dynamic';

export default function DaftarWawancaraRedirectPage({
  params,
  searchParams,
}: {
  params: { id: string };
  searchParams?: { status?: string };
}) {
  const status = searchParams?.status;
  const suffix = status ? `?status=${encodeURIComponent(status)}` : '';
  redirect(`/kegiatan/${params.id}/pantau-wawancara${suffix}`);
}
