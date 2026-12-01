import { NextResponse } from 'next/server';
import { canAccessKegiatan, requireSession } from '@/lib/auth';
import { handleApiError } from '@/lib/api-error';
import { getRekapitulasiKeberlanjutan } from '@/lib/rekapitulasi-keberlanjutan';
import { generatePdfRekapitulasiKeberlanjutan } from '@/lib/pdf-rekapitulasi-keberlanjutan';

export const dynamic = 'force-dynamic';

function makeSafeFilename(raw: string): string {
  return (
    raw
      .normalize('NFKD')
      .replace(/[^\w\s-]/g, '')
      .trim()
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .slice(0, 60) || 'Rekapitulasi-Keberlanjutan'
  );
}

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

    const pdfBuffer = generatePdfRekapitulasiKeberlanjutan(data);
    const scopeSuffix =
      data.viewerRole === 'EVALUATOR' && data.timNames[0]
        ? `-${makeSafeFilename(data.timNames[0])}`
        : '';
    const filename = `Rekapitulasi-Keberlanjutan-${makeSafeFilename(data.kegiatan.nama)}${scopeSuffix}.pdf`;

    return new NextResponse(new Uint8Array(pdfBuffer), {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${filename}"`,
        'Cache-Control': 'no-store, no-cache, must-revalidate',
      },
    });
  } catch (error: unknown) {
    return handleApiError(
      error,
      'GET /api/kegiatan/[id]/rekapitulasi-keberlanjutan/pdf',
      'Gagal menyusun PDF Rekapitulasi Keberlanjutan.'
    );
  }
}
