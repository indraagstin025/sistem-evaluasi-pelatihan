import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { canAccessKegiatan, requireSession } from '@/lib/auth';
import { getHasilSurveyKegiatan } from '@/lib/survey-summary';
import { isValidNumber } from '@/lib/hitung';
import { handleApiError } from '@/lib/api-error';

export const dynamic = 'force-dynamic';

export interface HasilSurveiTimIndicator {
  kode: 'L4_01' | 'L4_02' | 'L4_03';
  judul: string;
  rataRataSkala4: number | null;
  jumlahTerisi: number;
  totalPeserta: number;
}

export interface HasilSurveiTimPesertaRow {
  id: string;
  nama: string;
  instansi: string | null;
  s_panjang: number | null;
  s_tujuan: number | null;
  s_manfaat: number | null;
  rataSurveiL: number | null;
  statusAlumni: 'Sudah Isi' | 'Belum Isi';
  statusAtasan: 'Sudah Isi' | 'Belum Isi';
}

export interface HasilSurveiTimSummary {
  kegiatanNama: string;
  timNames: string[];
  totalPesertaTim: number;
  memilikiNilaiSurvei: number;
  belumAdaNilaiSurvei: number;
  rerataSurveiTim: number | null;
  indikator: HasilSurveiTimIndicator[];
  peserta: HasilSurveiTimPesertaRow[];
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

    if (guard.user.role === 'SUPER_ADMIN') {
      const summary = await getHasilSurveyKegiatan(params.id);
      return NextResponse.json({
        success: true,
        viewerRole: 'SUPER_ADMIN' as const,
        data: summary,
      });
    }

    // Role EVALUATOR: hanya data survei peserta yang ditugaskan ke tim Evaluator ini
    const [kegiatan, teams, pesertaList] = await Promise.all([
      prisma.kegiatan.findUnique({
        where: { id: params.id },
        select: { nama: true },
      }),
      prisma.timEvaluator.findMany({
        where: { kegiatanId: params.id, evaluatorId: guard.user.id },
        select: { namaTim: true },
        orderBy: { urutan: 'asc' },
      }),
      prisma.peserta.findMany({
        where: { kegiatanId: params.id, tim: { evaluatorId: guard.user.id } },
        include: {
          survey: {
            select: {
              responden: true,
              kode: true,
              skor: true,
              jawabanTeks: true,
            },
          },
          hasil: {
            select: { rataSurveiL: true },
          },
        },
        orderBy: { nama: 'asc' },
      }),
    ]);

    if (!kegiatan) {
      return NextResponse.json(
        { success: false, error: 'Kegiatan tidak ditemukan.' },
        { status: 404 }
      );
    }

    const l4_01Vals: number[] = [];
    const l4_02Vals: number[] = [];
    const l4_03Vals: number[] = [];
    const rerataPesertaVals: number[] = [];
    let memilikiNilaiSurvei = 0;

    const pesertaRows: HasilSurveiTimPesertaRow[] = pesertaList.map((p) => {
      const sPanjang = p.survey.find(
        (s) => s.responden === 'alumni' && s.kode === 'L4_01'
      )?.skor;
      const sTujuan = p.survey.find(
        (s) => s.responden === 'alumni' && s.kode === 'L4_02'
      )?.skor;
      const sManfaat = p.survey.find(
        (s) => s.responden === 'alumni' && s.kode === 'L4_03'
      )?.skor;

      const validPanjang = isValidNumber(sPanjang) ? Number(sPanjang) : null;
      const validTujuan = isValidNumber(sTujuan) ? Number(sTujuan) : null;
      const validManfaat = isValidNumber(sManfaat) ? Number(sManfaat) : null;

      if (validPanjang !== null) l4_01Vals.push(validPanjang);
      if (validTujuan !== null) l4_02Vals.push(validTujuan);
      if (validManfaat !== null) l4_03Vals.push(validManfaat);

      const availableItems = [validPanjang, validTujuan, validManfaat].filter(
        (v): v is number => v !== null
      );
      if (availableItems.length > 0) {
        memilikiNilaiSurvei++;
      }

      // Gunakan hasil.rataSurveiL bila tersedia; jika hanya sebagian indikator terisi,
      // hitung rata-rata indikator yang terisi * 25 (indikator kosong tidak dihitung nol).
      const rataSurveiL = isValidNumber(p.hasil?.rataSurveiL)
        ? Number(p.hasil?.rataSurveiL)
        : availableItems.length > 0
          ? Number(
              (
                (availableItems.reduce((a, b) => a + b, 0) / availableItems.length) *
                25
              ).toFixed(2)
            )
          : null;

      if (rataSurveiL !== null) {
        rerataPesertaVals.push(rataSurveiL);
      }

      const hasAlumni = p.survey.some(
        (s) =>
          s.responden === 'alumni' &&
          (isValidNumber(s.skor) || Boolean(s.jawabanTeks?.trim()))
      );
      const hasAtasan = p.survey.some(
        (s) =>
          s.responden === 'atasan' &&
          (isValidNumber(s.skor) || Boolean(s.jawabanTeks?.trim()))
      );

      return {
        id: p.id,
        nama: p.nama,
        instansi: p.instansi || p.instansiPelatihan || null,
        s_panjang: validPanjang,
        s_tujuan: validTujuan,
        s_manfaat: validManfaat,
        rataSurveiL,
        statusAlumni: hasAlumni ? 'Sudah Isi' : 'Belum Isi',
        statusAtasan: hasAtasan ? 'Sudah Isi' : 'Belum Isi',
      };
    });

    const totalPesertaTim = pesertaRows.length;
    const belumAdaNilaiSurvei = Math.max(0, totalPesertaTim - memilikiNilaiSurvei);
    const rerataSurveiTim =
      rerataPesertaVals.length > 0
        ? Number(
            (
              rerataPesertaVals.reduce((acc, v) => acc + v, 0) / rerataPesertaVals.length
            ).toFixed(2)
          )
        : null;

    const avg4 = (arr: number[]) =>
      arr.length > 0
        ? Number((arr.reduce((a, b) => a + b, 0) / arr.length).toFixed(2))
        : null;

    const indikator: HasilSurveiTimIndicator[] = [
      {
        kode: 'L4_01',
        judul: 'Target Jangka Panjang',
        rataRataSkala4: avg4(l4_01Vals),
        jumlahTerisi: l4_01Vals.length,
        totalPeserta: totalPesertaTim,
      },
      {
        kode: 'L4_02',
        judul: 'Ketercapaian Tujuan',
        rataRataSkala4: avg4(l4_02Vals),
        jumlahTerisi: l4_02Vals.length,
        totalPeserta: totalPesertaTim,
      },
      {
        kode: 'L4_03',
        judul: 'Manfaat Aksi Perubahan',
        rataRataSkala4: avg4(l4_03Vals),
        jumlahTerisi: l4_03Vals.length,
        totalPeserta: totalPesertaTim,
      },
    ];

    const teamSummary: HasilSurveiTimSummary = {
      kegiatanNama: kegiatan.nama,
      timNames: teams.map((t) => t.namaTim),
      totalPesertaTim,
      memilikiNilaiSurvei,
      belumAdaNilaiSurvei,
      rerataSurveiTim,
      indikator,
      peserta: pesertaRows,
    };

    return NextResponse.json({
      success: true,
      viewerRole: 'EVALUATOR' as const,
      data: teamSummary,
    });
  } catch (error: unknown) {
    return handleApiError(
      error,
      'GET /api/kegiatan/[id]/hasil-survei',
      'Gagal memuat hasil survei.'
    );
  }
}
