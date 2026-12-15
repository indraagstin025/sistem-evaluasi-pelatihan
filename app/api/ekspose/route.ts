import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { canAccessKegiatan, requireSession } from '@/lib/auth';
import { handleApiError } from '@/lib/api-error';
import { isValidNumber } from '@/lib/hitung';
import {
  evaluateAiDataReadiness,
  getRekapGrafikMap,
  getRingkasEvidenceUntukAi,
  getRingkasTemaTerbukaUntukAi,
  hitungKonfirmasiWawancaraRekap,
  hitungPolaSelisihAgregat,
} from '@/lib/pembahasan-server';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const guard = await requireSession();
  if (!guard.ok) return guard.response;

  try {
    const { searchParams } = new URL(request.url);
    const kegiatanId = searchParams.get('kegiatanId') || '';
    if (!kegiatanId) {
      return NextResponse.json(
        { success: false, error: 'Parameter kegiatanId wajib diisi.' },
        { status: 400 }
      );
    }

    const allowed = await canAccessKegiatan(guard.user, kegiatanId);
    if (!allowed) {
      return NextResponse.json(
        { success: false, error: 'Anda tidak terdaftar pada kegiatan ini.' },
        { status: 403 }
      );
    }

    const isAdmin = guard.user.role === 'SUPER_ADMIN';

    if (!isAdmin) {
      const [kegiatan, listPeserta] = await Promise.all([
        prisma.kegiatan.findUnique({ where: { id: kegiatanId } }),
        prisma.peserta.findMany({
          where: { kegiatanId, tim: { evaluatorId: guard.user.id } },
          include: {
            survey: {
              where: { responden: 'alumni', kode: { in: ['L4_01', 'L4_02', 'L4_03'] } },
            },
            wawancara: true,
            hasil: true,
            tim: { select: { namaTim: true } },
            inovasiProper: { select: { id: true } },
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

      const mappedTeam = listPeserta.map((p) => {
        const s_panjang = p.survey.find((s) => s.kode === 'L4_01')?.skor;
        const s_tujuan = p.survey.find((s) => s.kode === 'L4_02')?.skor;
        const s_manfaat = p.survey.find((s) => s.kode === 'L4_03')?.skor;

        const w_menengah = p.wawancara.find((w) => w.kriteria === 'menengah')?.nilai;
        const w_panjang = p.wawancara.find((w) => w.kriteria === 'jangkaPanjang')?.nilai;
        const w_tujuan = p.wawancara.find((w) => w.kriteria === 'seluruhTujuan')?.nilai;
        const w_manfaat = p.wawancara.find((w) => w.kriteria === 'manfaat')?.nilai;
        const w_komunikasi = p.wawancara.find((w) => w.kriteria === 'komunikasi')?.nilai;
        const filledNilai = p.wawancara.filter((w) => isValidNumber(w.nilai)).length;
        const hasProper = Boolean(p.inovasiProper);
        const isSelesai = Boolean(hasProper && p.wawancaraSelesaiAt);

        return {
          id: p.id,
          nama: p.nama,
          nip: p.nip || null,
          jabatanPelatihan: p.jabatanPelatihan,
          jabatanSaatIni: p.jabatanSaatIni,
          instansi: p.instansi || p.instansiPelatihan || null,
          timNama: p.tim?.namaTim || p.namaTimExcel || null,
          hasProper,
          wawancaraSelesaiAt: p.wawancaraSelesaiAt ? p.wawancaraSelesaiAt.toISOString() : null,
          filledNilai,
          isSelesai,
          s_panjang,
          s_tujuan,
          s_manfaat,
          w_menengah,
          w_panjang,
          w_tujuan,
          w_manfaat,
          w_komunikasi,
          L: p.hasil?.rataSurveiL ?? null,
          M: p.hasil?.rataWawancaraM ?? null,
          totalForm: p.hasil?.totalForm ?? null,
          selisih: p.hasil?.selisih ?? null,
          rangeSurvei: p.hasil?.rangeSurvei ?? null,
          rangeWawancara: p.hasil?.rangeWawancara ?? null,
          isSurveiKosong: !isValidNumber(p.hasil?.rataSurveiL),
          isWawancaraKosong:
            !isValidNumber(w_panjang) && !isValidNumber(w_tujuan) && !isValidNumber(w_manfaat),
        };
      });

      return NextResponse.json(
        {
          success: true,
          viewerRole: 'EVALUATOR',
          kegiatan,
          ringkasan: {
            totalPeserta: mappedTeam.length,
          },
          peserta: mappedTeam,
        },
        {
          headers: {
            'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
          },
        }
      );
    }

    const [kegiatan, listPeserta, rekapMap, selisihCount, temaTerbukaMeta, evidenceMeta] = await Promise.all([
      prisma.kegiatan.findUnique({ where: { id: kegiatanId } }),
      prisma.peserta.findMany({
        where: { kegiatanId },
        include: {
          survey: {
            where: { responden: 'alumni', kode: { in: ['L4_01', 'L4_02', 'L4_03'] } },
          },
          wawancara: true,
          hasil: true,
          tim: { select: { namaTim: true } },
          inovasiProper: { select: { id: true } },
        },
        orderBy: { nama: 'asc' },
      }),
      getRekapGrafikMap(kegiatanId),
      prisma.selisihImport.count({ where: { kegiatanId } }),
      getRingkasTemaTerbukaUntukAi(kegiatanId),
      getRingkasEvidenceUntukAi(kegiatanId),
    ]);

    if (!kegiatan) {
      return NextResponse.json(
        { success: false, error: 'Kegiatan tidak ditemukan.' },
        { status: 404 }
      );
    }

    // NIP disertakan hanya untuk mode Tabel Ekspose Data (Super Admin);
    // 6 Slide Paparan, PPTX, dan prompt AI Gemini tidak pernah menampilkan atau mengirim NIP.
    const mapped = listPeserta.map((p) => {
      const s_panjang = p.survey.find((s) => s.kode === 'L4_01')?.skor;
      const s_tujuan = p.survey.find((s) => s.kode === 'L4_02')?.skor;
      const s_manfaat = p.survey.find((s) => s.kode === 'L4_03')?.skor;

      const w_menengah = p.wawancara.find((w) => w.kriteria === 'menengah')?.nilai;
      const w_panjang = p.wawancara.find((w) => w.kriteria === 'jangkaPanjang')?.nilai;
      const w_tujuan = p.wawancara.find((w) => w.kriteria === 'seluruhTujuan')?.nilai;
      const w_manfaat = p.wawancara.find((w) => w.kriteria === 'manfaat')?.nilai;
      const w_komunikasi = p.wawancara.find((w) => w.kriteria === 'komunikasi')?.nilai;
      const filledNilai = p.wawancara.filter((w) => isValidNumber(w.nilai)).length;
      const hasProper = Boolean(p.inovasiProper);
      const isSelesai = Boolean(hasProper && p.wawancaraSelesaiAt);

      return {
        id: p.id,
        nama: p.nama,
        nip: p.nip || null,
        jabatanPelatihan: p.jabatanPelatihan,
        jabatanSaatIni: p.jabatanSaatIni,
        instansi: p.instansi || p.instansiPelatihan || null,
        timNama: p.tim?.namaTim || p.namaTimExcel || null,
        hasProper,
        wawancaraSelesaiAt: p.wawancaraSelesaiAt ? p.wawancaraSelesaiAt.toISOString() : null,
        filledNilai,
        isSelesai,
        s_panjang,
        s_tujuan,
        s_manfaat,
        w_menengah,
        w_panjang,
        w_tujuan,
        w_manfaat,
        w_komunikasi,
        L: p.hasil?.rataSurveiL ?? null,
        M: p.hasil?.rataWawancaraM ?? null,
        totalForm: p.hasil?.totalForm ?? null,
        selisih: p.hasil?.selisih ?? null,
        rangeSurvei: p.hasil?.rangeSurvei ?? null,
        rangeWawancara: p.hasil?.rangeWawancara ?? null,
        isSurveiKosong: !isValidNumber(p.hasil?.rataSurveiL),
        isWawancaraKosong:
          !isValidNumber(w_panjang) && !isValidNumber(w_tujuan) && !isValidNumber(w_manfaat),
      };
    });

    const validL = mapped.filter((p) => isValidNumber(p.L));
    const validM = mapped.filter((p) => isValidNumber(p.M));
    const avgL =
      validL.length > 0
        ? validL.reduce((acc, p) => acc + (p.L || 0), 0) / validL.length
        : 0;
    const avgM =
      validM.length > 0
        ? validM.reduce((acc, p) => acc + (p.M || 0), 0) / validM.length
        : 0;

    const withDiff = mapped.filter((p) => isValidNumber(p.selisih));
    const maxPositive =
      withDiff.length > 0
        ? withDiff.toSorted((a, b) => (b.selisih || 0) - (a.selisih || 0))[0]
        : null;
    const maxNegative =
      withDiff.length > 0
        ? withDiff.toSorted((a, b) => (a.selisih || 0) - (b.selisih || 0))[0]
        : null;

    const kosongList = mapped.filter((p) => p.isWawancaraKosong);
    const daftarBelumLengkap = mapped
      .filter((p) => !isValidNumber(p.L) || !isValidNumber(p.M))
      .map((p) => {
        const surveiKosong = !isValidNumber(p.L);
        const wawancaraKosong = !isValidNumber(p.M);
        const keteranganKosong =
          surveiKosong && wawancaraKosong
            ? 'Nilai survei dan wawancara kosong'
            : surveiKosong
              ? 'Nilai survei kosong'
              : 'Nilai wawancara kosong';
        return {
          id: p.id,
          nama: p.nama,
          instansi: p.instansi,
          timNama: p.timNama,
          surveiKosong,
          wawancaraKosong,
          keteranganKosong,
        };
      });
    const konfirmasiWawancara = hitungKonfirmasiWawancaraRekap(listPeserta);
    const polaSelisih = hitungPolaSelisihAgregat(listPeserta);
    const aiReadiness = evaluateAiDataReadiness(polaSelisih);

    return NextResponse.json(
      {
        success: true,
        viewerRole: 'SUPER_ADMIN',
        kegiatan,
        rekap: rekapMap,
        konfirmasiWawancara,
        polaSelisih,
        aiReadiness,
        evidenceSummary: {
          totalPeserta: mapped.length,
          sudahUnggah: evidenceMeta.sudahUnggah,
          jumlahSimulasi: evidenceMeta.jumlahSimulasi,
          belumUnggah: evidenceMeta.belumUnggah,
          menengahSudah: evidenceMeta.menengahSudah,
          panjangSudah: evidenceMeta.panjangSudah,
        },
        analisisTerbukaTersedia: {
          kendalaTemaCount: temaTerbukaMeta.kendalaTemaCount,
          wawancaraTemaCount: temaTerbukaMeta.wawancaraTemaCount,
          topTemaKendalaNama: temaTerbukaMeta.topTemaKendalaNama,
          topTemaWawancaraNama: temaTerbukaMeta.topTemaWawancaraNama,
        },
        ringkasan: {
          totalPeserta: mapped.length,
          totalValidSurvei: validL.length,
          totalValidWawancara: validM.length,
          totalKosongWawancara: kosongList.length,
          totalBelumLengkap: daftarBelumLengkap.length,
          rataRataSurveiL: avgL,
          rataRataWawancaraM: avgM,
          selisihTerbesarPositif: maxPositive,
          selisihTerbesarNegatif: maxNegative,
          daftarKosong: kosongList,
          daftarBelumLengkap,
          selisihImportCount: selisihCount,
        },
        peserta: mapped,
      },
      {
        headers: {
          'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
        },
      }
    );
  } catch (error: unknown) {
    return handleApiError(error, 'GET /api/ekspose', 'Gagal mengambil data ekspose.');
  }
}
