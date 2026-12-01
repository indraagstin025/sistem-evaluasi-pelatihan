import { prisma } from './prisma';
import { isValidNumber } from './hitung';
import {
  normalizeStatusKonfirmasi,
  WAWANCARA_KRITERIA,
  type KriteriaWawancaraKey,
} from './wawancara-kriteria';
import type { SessionUser } from './auth';

export interface RekapKeberlanjutanSebaran {
  kurang: number; // 0-25%
  cukup: number; // >25-50%
  baik: number; // >50-75%
  sangatBaik: number; // >75-100%
}

export interface RekapKeberlanjutanItem {
  kriteria: KriteriaWawancaraKey;
  no: number;
  judul: string;
  bobot: number;
  totalPeserta: number;
  ya: number;
  tidak: number;
  belumDikonfirmasi: number;
  yaDenganPersentase: number;
  rerataPersentaseYa: number | null;
  jumlahDraf: number;
  sebaranYa: RekapKeberlanjutanSebaran;
}

export interface RekapKeberlanjutanResponse {
  viewerRole: 'SUPER_ADMIN' | 'EVALUATOR';
  kegiatan: {
    id: string;
    nama: string;
    penyelenggara: string;
    lokasi: string;
  };
  scopeLabel: string;
  timNames: string[];
  totalPeserta: number;
  items: RekapKeberlanjutanItem[];
}

export async function getRekapitulasiKeberlanjutan(
  user: SessionUser,
  kegiatanId: string
): Promise<RekapKeberlanjutanResponse | null> {
  const isAdmin = user.role === 'SUPER_ADMIN';

  const [kegiatan, teams, pesertaList] = await Promise.all([
    prisma.kegiatan.findUnique({
      where: { id: kegiatanId },
      select: {
        id: true,
        nama: true,
        penyelenggara: true,
        lokasi: true,
      },
    }),
    prisma.timEvaluator.findMany({
      where: isAdmin ? { kegiatanId } : { kegiatanId, evaluatorId: user.id },
      select: { namaTim: true },
      orderBy: { urutan: 'asc' },
    }),
    prisma.peserta.findMany({
      where: isAdmin ? { kegiatanId } : { kegiatanId, tim: { evaluatorId: user.id } },
      select: {
        id: true,
        wawancaraSelesaiAt: true,
        inovasiProper: { select: { id: true } },
        wawancara: {
          select: {
            kriteria: true,
            nilai: true,
            statusKonfirmasi: true,
          },
        },
      },
      orderBy: { nama: 'asc' },
    }),
  ]);

  if (!kegiatan) return null;

  const totalPeserta = pesertaList.length;

  const items: RekapKeberlanjutanItem[] = WAWANCARA_KRITERIA.map((meta) => {
    let ya = 0;
    let tidak = 0;
    let belumDikonfirmasi = 0;
    let jumlahDraf = 0;
    const yaNilaiList: number[] = [];
    const sebaranYa: RekapKeberlanjutanSebaran = {
      kurang: 0,
      cukup: 0,
      baik: 0,
      sangatBaik: 0,
    };

    for (const p of pesertaList) {
      const row = p.wawancara.find((w) => w.kriteria === meta.key);
      const status = normalizeStatusKonfirmasi(row?.statusKonfirmasi);
      const isSelesai = Boolean(p.wawancaraSelesaiAt && p.inovasiProper);

      if (status === 'YA') {
        ya++;
        if (!isSelesai) jumlahDraf++;
        if (isValidNumber(row?.nilai)) {
          const val = Number(row?.nilai);
          yaNilaiList.push(val);
          if (val <= 25) sebaranYa.kurang++;
          else if (val <= 50) sebaranYa.cukup++;
          else if (val <= 75) sebaranYa.baik++;
          else sebaranYa.sangatBaik++;
        }
      } else if (status === 'TIDAK') {
        tidak++;
        if (!isSelesai) jumlahDraf++;
      } else {
        belumDikonfirmasi++;
      }
    }

    const rerataPersentaseYa =
      yaNilaiList.length > 0
        ? Number(
            (yaNilaiList.reduce((acc, v) => acc + v, 0) / yaNilaiList.length).toFixed(2)
          )
        : null;

    return {
      kriteria: meta.key,
      no: meta.no,
      judul: meta.judul,
      bobot: meta.bobot,
      totalPeserta,
      ya,
      tidak,
      belumDikonfirmasi,
      yaDenganPersentase: yaNilaiList.length,
      rerataPersentaseYa,
      jumlahDraf,
      sebaranYa,
    };
  });

  const timNames = teams.map((t) => t.namaTim);
  const scopeLabel = isAdmin
    ? 'Seluruh peserta kegiatan'
    : 'Peserta yang ditugaskan kepada tim Anda';

  return {
    viewerRole: isAdmin ? 'SUPER_ADMIN' : 'EVALUATOR',
    kegiatan,
    scopeLabel,
    timNames,
    totalPeserta,
    items,
  };
}
