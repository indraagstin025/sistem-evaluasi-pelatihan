import { bacaRekapAktif, PESAN_TINJAU } from '@/lib/rekap-aktif';
import { kegiatanDemo } from '@/lib/simulasi';
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireSession } from '@/lib/auth';
import { handleApiError } from '@/lib/api-error';
import {
  generatePdfEksposeLaporan,
  type PdfPembahasanEntry,
  type PdfPesertaItem,
} from '@/lib/pdf-ekspose-laporan';

export const dynamic = 'force-dynamic';

function makeSafeFilename(raw: string): string {
  const clean = raw
    .normalize('NFKD')
    .replace(/[^\w\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 64);
  return clean || 'Ekspose-Kegiatan';
}

export async function GET(request: Request) {
  const guard = await requireSession();
  if (!guard.ok) return guard.response;

  try {
    const { searchParams } = new URL(request.url);
    const kegiatanId = (searchParams.get('kegiatanId') || '').trim();
    const pesertaId = (searchParams.get('pesertaId') || '').trim() || null;

    if (!kegiatanId) {
      return NextResponse.json(
        { success: false, error: 'Parameter kegiatanId wajib diisi.' },
        { status: 400 }
      );
    }

    const isAdmin = guard.user.role === 'SUPER_ADMIN';
    if (!pesertaId && !isAdmin) {
      return NextResponse.json(
        { success: false, error: 'Hanya Super Admin yang dapat mengunduh PDF Ekspose keseluruhan.' },
        { status: 403 }
      );
    }

    const kegiatan = await prisma.kegiatan.findUnique({
      where: { id: kegiatanId },
      select: {
        id: true,
        nama: true,
        jenisPelatihan: true,
        penyelenggara: true,
        lokasi: true,
        tanggalMulai: true,
        tanggalSelesai: true,
      },
    });

    if (!kegiatan) {
      return NextResponse.json(
        { success: false, error: 'Kegiatan tidak ditemukan.' },
        { status: 404 }
      );
    }

    const [rawPeserta, pembahasanList] = await Promise.all([
      prisma.peserta.findMany({
        where: pesertaId
          ? {
              id: pesertaId,
              kegiatanId,
              ...(isAdmin ? {} : { tim: { evaluatorId: guard.user.id } }),
            }
          : { kegiatanId },
        include: {
          tim: {
            include: {
              evaluator: { select: { nama: true } },
            },
          },
          survey: {
            where: { responden: 'alumni', kode: { in: ['L4_01', 'L4_02', 'L4_03'] } },
          },
          wawancara: true,
          hasil: true,
          inovasiProper: {
            select: {
              id: true,
              judulProper: true,
            },
          },
        },
        orderBy: [{ tim: { urutan: 'asc' } }, { nama: 'asc' }],
      }),
      pesertaId ? Promise.resolve([]) : bacaRekapAktif(kegiatanId).then(r => {
        if (r.context.evidenceStats?.jumlahSimulasi && !kegiatanDemo(kegiatan.nama)) {
          kegiatan.nama = '[MENGANDUNG DATA SIMULASI] ' + kegiatan.nama;
        }
        return Object.values(r.data);
      }),
    ]);

    if (pesertaId && rawPeserta.length === 0) {
      return NextResponse.json(
        {
          success: false,
          error: isAdmin
            ? 'Peserta tidak ditemukan pada kegiatan ini.'
            : 'Anda tidak memiliki akses untuk mengunduh laporan peserta ini.',
        },
        { status: isAdmin ? 404 : 403 }
      );
    }

    const pesertaItems: PdfPesertaItem[] = rawPeserta.map((p) => ({
      id: p.id,
      nama: p.nama,
      nip: p.nip || null,
      instansi: p.instansi || p.instansiPelatihan || null,
      jabatanSaatIni: p.jabatanSaatIni || p.jabatanPelatihan || null,
      timNama: p.tim?.namaTim || p.namaTimExcel || 'Belum Dibagi',
      evaluatorNama: p.tim?.evaluator?.nama || null,
      judulAksiPerubahan: p.inovasiProper?.judulProper || p.judulAksiPerubahan || null,
      hasProper: Boolean(p.inovasiProper),
      wawancaraSelesaiAt: p.wawancaraSelesaiAt,
      s_panjang: p.survey.find((s) => s.kode === 'L4_01')?.skor ?? null,
      s_tujuan: p.survey.find((s) => s.kode === 'L4_02')?.skor ?? null,
      s_manfaat: p.survey.find((s) => s.kode === 'L4_03')?.skor ?? null,
      rataSurveiL: p.hasil?.rataSurveiL ?? null,
      rataWawancaraM: p.hasil?.rataWawancaraM ?? null,
      totalForm: p.hasil?.totalForm ?? null,
      wawancara: p.wawancara.map((w) => ({
        kriteria: w.kriteria,
        bobot: w.bobot,
        nilai: w.nilai,
        statusKonfirmasi: w.statusKonfirmasi,
        deskripsi: w.deskripsi,
      })),
    }));

    if (pembahasanList.some(item => item.perluTinjau)) {
      return NextResponse.json({success:false, error:PESAN_TINJAU}, {status:409});
    }
    const pembahasanMap: Record<string, PdfPembahasanEntry> = {};
    for (const item of pembahasanList) {
      pembahasanMap[item.grafikKey] = item;
    }

    const pdfBuffer = generatePdfEksposeLaporan({
      kegiatan,
      peserta: pesertaItems,
      pembahasanMap,
      isSingleParticipant: Boolean(pesertaId),
    });

    const filename = pesertaId
      ? `Ekspose-${makeSafeFilename(pesertaItems[0]?.nama || 'Peserta')}.pdf`
      : `Ekspose-${makeSafeFilename(kegiatan.nama)}.pdf`;

    return new NextResponse(new Uint8Array(pdfBuffer), {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${filename}"`,
        'Cache-Control': 'no-store, no-cache, must-revalidate',
      },
    });
  } catch (error: unknown) {
    return handleApiError(error, 'GET /api/ekspose/pdf', 'Gagal menyusun laporan PDF Ekspose.');
  }
}
