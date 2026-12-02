import { NextResponse } from 'next/server';
import { canAccessKegiatan, requireSession } from '@/lib/auth';
import { handleApiError } from '@/lib/api-error';
import { getRekapitulasiKeberlanjutan } from '@/lib/rekapitulasi-keberlanjutan';

export const dynamic = 'force-dynamic';

export async function GET(
  _request: Request,
  { params }: { params: { id: string } }
) {
  const guard = await requireSession();
  if (!guard.ok) return guard.response;

  try {
    const allowed = await canAccessKegiatan(guard.user, params.id);
    if (!allowed) {
      return NextResponse.json(
        { success: false, error: 'Anda tidak terdaftar pada kegiatan ini.' },
        { status: 403 }
      );
    }

    const data = await getRekapitulasiKeberlanjutan(guard.user, params.id);
    if (!data) {
      return NextResponse.json(
        { success: false, error: 'Kegiatan tidak ditemukan.' },
        { status: 404 }
      );
    }

    return NextResponse.json(
      { success: true, data },
      { headers: { 'Cache-Control': 'no-store, no-cache, must-revalidate' } }
    );
  } catch (error: unknown) {
    return handleApiError(
      error,
      'GET /api/kegiatan/[id]/rekapitulasi-keberlanjutan',
      'Gagal memuat rekapitulasi keberlanjutan.'
    );
  }
}
