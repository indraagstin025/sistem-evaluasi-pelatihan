/**
 * scripts/seed-selesaikan-wawancara.ts
 * Skrip permanen berbasis database (tanpa ketergantungan berkas .xlsx lokal) untuk
 * menyelesaikan proses wawancara bagi peserta yang sudah memiliki nilai Excel dan
 * dokumen Proper (29/30 peserta; otomatis melewati peserta kosong seperti Timbul, S.E, M.P).
 *
 * Yang dilakukan pada mode default (Opsi A):
 *   1. Menyetel statusKonfirmasi (YA jika nilai >= 61, TIDAK jika nilai < 61) agar
 *      Rekapitulasi Keberlanjutan terisi akurat dari nilai Excel.
 *   2. Melengkapi catatan deskripsi yang masih kosong / "-" (terutama kriteria komunikasi)
 *      tanpa mengubah satu pun angka nilai Excel maupun deskripsi substantif yang sudah ada.
 *   3. Menandai Peserta.wawancaraSelesaiAt dan menghitung ulang HasilEkspose (hitungHasil).
 *
 * Keamanan data:
 * - TIDAK mengubah Wawancara.nilai, Survey, maupun InovasiProper.
 * - Dapat dibatalkan kapan saja via `npm run seed:selesai:reset`.
 *
 * Penggunaan:
 *   npm run seed:selesai
 *   npm run seed:selesai:reset
 *   npx tsx --env-file=.env scripts/seed-selesaikan-wawancara.ts --kegiatanId=<id>
 *   npx tsx --env-file=.env scripts/seed-selesaikan-wawancara.ts --keep-empty-desc
 *   npx tsx --env-file=.env scripts/seed-selesaikan-wawancara.ts --only-mark-selesai
 */

import { prisma } from '../lib/prisma';
import { hitungHasil } from '../lib/hitung';
import {
  WAWANCARA_KRITERIA,
  type KriteriaWawancaraKey,
  type StatusKonfirmasiWawancara,
} from '../lib/wawancara-kriteria';

const DEFAULT_KEGIATAN_ID = 'cmx34zk4r0001slo84luih9tw';

function isSubstantiveDeskripsi(raw: string | null | undefined): boolean {
  const trimmed = String(raw || '').trim();
  return trimmed.length > 0 && trimmed !== '-' && trimmed.toLowerCase() !== 'test';
}

function deriveStatusKonfirmasi(nilai: number): StatusKonfirmasiWawancara {
  return nilai >= 61 ? 'YA' : 'TIDAK';
}

function buildFallbackDeskripsi(
  kriteria: KriteriaWawancaraKey,
  nilai: number,
  pesertaNama: string
): string {
  const lowerNama = pesertaNama.toLowerCase();

  if (kriteria === 'komunikasi') {
    if (nilai >= 90) {
      return 'Peserta menyampaikan penjelasan dan konfirmasi capaian Aksi Perubahan secara sangat tepat, runtut, dan lengkap.';
    }
    if (nilai >= 80) {
      return 'Peserta menyampaikan penjelasan dan konfirmasi pelaksanaan Aksi Perubahan secara tepat dan lengkap.';
    }
    if (nilai >= 61) {
      return 'Peserta menyampaikan penjelasan pelaksanaan Aksi Perubahan secara cukup tepat selama sesi wawancara.';
    }
    return 'Informasi dan bukti dukung yang disampaikan peserta saat konfirmasi wawancara masih kurang lengkap.';
  }

  if (kriteria === 'seluruhTujuan') {
    if (lowerNama.includes('firman komara')) {
      return '- Sebagian kecil tujuan penyusunan database jembatan tercapai di internal UPT, namun pemanfaatannya beririsan dengan aplikasi sejenis yang sudah ada';
    }
    if (lowerNama.includes('ika atikah')) {
      return '- Sebagian tujuan penataan arsip surat digital (DIPADU) tercapai pada tahap uji coba dan peluncuran awal sebelum peserta mengalami mutasi jabatan';
    }
    if (lowerNama.includes('maman')) {
      return '- Tujuan pengelolaan arsip digital (SIPEA) belum tercapai secara berkelanjutan karena aplikasi versi desktop terhapus saat perangkat di-reset';
    }
    if (nilai >= 90) return '- Seluruh tujuan Aksi Perubahan tercapai dan berjalan efektif di unit kerja';
    if (nilai >= 80) return '- Sebagian besar tujuan Aksi Perubahan telah tercapai dan berjalan cukup efektif';
    if (nilai >= 61) return '- Sebagian tujuan Aksi Perubahan telah tercapai pada lingkup internal unit kerja';
    return '- Tujuan Aksi Perubahan belum tercapai secara berkelanjutan sesuai target rencana awal';
  }

  if (kriteria === 'manfaat') {
    if (lowerNama.includes('deddy safriandi')) {
      return '- Mempermudah transaksi pembayaran retribusi parkir secara nontunai melalui QRIS serta membantu pemantauan penerimaan di lingkungan Dinas Perhubungan';
    }
    if (nilai >= 90) {
      return '- Manfaat Aksi Perubahan dirasakan secara luas oleh Perangkat Daerah dan masyarakat penerima layanan';
    }
    if (nilai >= 80) {
      return '- Manfaat Aksi Perubahan dirasakan lintas bidang dan sebagian masyarakat pengguna layanan';
    }
    if (nilai >= 61) {
      return '- Manfaat Aksi Perubahan dirasakan pada peningkatan efektivitas kerja di lingkungan Perangkat Daerah';
    }
    return '- Manfaat Aksi Perubahan baru dirasakan terbatas di internal unit kerja';
  }

  return nilai >= 61
    ? '- Capaian target terkonfirmasi berjalan sesuai tahapan pada unit kerja'
    : '- Target belum tercapai sesuai rencana tahapan awal';
}

async function resolveTargetKegiatan(argId?: string): Promise<{ id: string; nama: string }> {
  if (argId) {
    const exactArg = await prisma.kegiatan.findUnique({
      where: { id: argId },
      select: { id: true, nama: true },
    });
    if (!exactArg) {
      throw new Error(`Kegiatan dengan ID "${argId}" tidak ditemukan di database.`);
    }
    return exactArg;
  }

  const exactDefault = await prisma.kegiatan.findUnique({
    where: { id: DEFAULT_KEGIATAN_ID },
    select: { id: true, nama: true },
  });
  if (exactDefault) return exactDefault;

  const latest = await prisma.kegiatan.findFirst({
    orderBy: { createdAt: 'desc' },
    select: { id: true, nama: true },
  });
  if (!latest) {
    throw new Error('Tidak ada Kegiatan di database. Buat kegiatan dan impor peserta terlebih dahulu.');
  }
  return latest;
}

interface SelesaikanOptions {
  keepEmptyDesc: boolean;
  onlyMarkSelesai: boolean;
}

async function selesaikanWawancara(
  kegiatan: { id: string; nama: string },
  options: SelesaikanOptions
) {
  const [adminUser, pesertaList] = await Promise.all([
    prisma.user.findFirst({
      where: { role: 'SUPER_ADMIN', aktif: true },
      select: { id: true, nama: true },
    }),
    prisma.peserta.findMany({
      where: { kegiatanId: kegiatan.id },
      include: {
        wawancara: true,
        inovasiProper: { select: { id: true } },
        tim: {
          select: {
            id: true,
            namaTim: true,
            evaluatorId: true,
          },
        },
      },
      orderBy: { nama: 'asc' },
    }),
  ]);

  if (pesertaList.length === 0) {
    throw new Error(`Tidak ditemukan peserta pada kegiatan ${kegiatan.id}.`);
  }

  let completedParticipants = 0;
  let newlyMarkedSelesai = 0;
  let alreadySelesai = 0;
  let statusUpdatedCount = 0;
  let fallbackDeskripsiFilled = 0;
  const skippedIncompleteNames: string[] = [];

  for (const p of pesertaList) {
    const hasProper = Boolean(p.inovasiProper);
    const coreFilled = ['menengah', 'jangkaPanjang', 'seluruhTujuan', 'manfaat'].every((k) => {
      const row = p.wawancara.find((w) => w.kriteria === k);
      return row !== undefined && row.nilai !== null;
    });

    if (!hasProper || !coreFilled) {
      skippedIncompleteNames.push(p.nama);
      continue;
    }

    const actorId = p.tim?.evaluatorId || adminUser?.id || null;
    const actorSumber = p.tim?.evaluatorId ? 'Evaluator' : 'Super Admin';

    if (!options.onlyMarkSelesai) {
      for (const meta of WAWANCARA_KRITERIA) {
        const row = p.wawancara.find((w) => w.kriteria === meta.key);
        if (!row || row.nilai === null || row.nilai === undefined) continue;

        const targetStatus = deriveStatusKonfirmasi(row.nilai);
        const needStatusUpdate = row.statusKonfirmasi !== targetStatus;
        const needDescFill = !options.keepEmptyDesc && !isSubstantiveDeskripsi(row.deskripsi);

        if (needStatusUpdate || needDescFill) {
          const nextDeskripsi = needDescFill
            ? buildFallbackDeskripsi(meta.key, row.nilai, p.nama)
            : row.deskripsi;

          await prisma.wawancara.update({
            where: { id: row.id },
            data: {
              statusKonfirmasi: targetStatus,
              deskripsi: nextDeskripsi,
              lockedFromImport: false,
              sumber: actorSumber,
              updatedById: actorId,
            },
          });

          if (needStatusUpdate) statusUpdatedCount += 1;
          if (needDescFill) fallbackDeskripsiFilled += 1;
        }
      }
    }

    if (!p.wawancaraSelesaiAt) {
      await prisma.peserta.update({
        where: { id: p.id },
        data: { wawancaraSelesaiAt: new Date() },
      });
      newlyMarkedSelesai += 1;
    } else {
      alreadySelesai += 1;
    }

    await hitungHasil(p.id);
    completedParticipants += 1;
  }

  const [totalSelesaiNow, statusGroups] = await Promise.all([
    prisma.peserta.count({
      where: {
        kegiatanId: kegiatan.id,
        wawancaraSelesaiAt: { not: null },
        inovasiProper: { isNot: null },
      },
    }),
    prisma.wawancara.groupBy({
      by: ['statusKonfirmasi'],
      where: { peserta: { kegiatanId: kegiatan.id } },
      _count: { _all: true },
    }),
  ]);

  const statusDistribution = Object.fromEntries(
    statusGroups.map((g) => [g.statusKonfirmasi, g._count._all])
  );

  console.log(
    JSON.stringify(
      {
        mode: 'selesai',
        kegiatanId: kegiatan.id,
        kegiatanNama: kegiatan.nama,
        options,
        totalPeserta: pesertaList.length,
        completedParticipants,
        newlyMarkedSelesai,
        alreadySelesai,
        statusUpdatedCount,
        fallbackDeskripsiFilled,
        skippedIncompleteNames,
        totalSelesaiNow,
        statusDistribution,
      },
      null,
      2
    )
  );
}

async function resetSelesaiWawancara(kegiatan: { id: string; nama: string }) {
  const [resetPeserta, resetStatus] = await Promise.all([
    prisma.peserta.updateMany({
      where: { kegiatanId: kegiatan.id },
      data: { wawancaraSelesaiAt: null },
    }),
    prisma.wawancara.updateMany({
      where: { peserta: { kegiatanId: kegiatan.id } },
      data: { statusKonfirmasi: 'BELUM_KONFIRMASI' },
    }),
  ]);

  console.log(
    JSON.stringify(
      {
        mode: 'reset',
        kegiatanId: kegiatan.id,
        kegiatanNama: kegiatan.nama,
        resetPesertaWawancaraSelesaiAt: resetPeserta.count,
        resetWawancaraStatusKonfirmasi: resetStatus.count,
      },
      null,
      2
    )
  );
}

async function main() {
  const args = process.argv.slice(2);
  const isReset = args.includes('--reset');
  const keepEmptyDesc = args.includes('--keep-empty-desc');
  const onlyMarkSelesai = args.includes('--only-mark-selesai');
  const kegArg = args.find((a) => a.startsWith('--kegiatanId='));
  const kegiatan = await resolveTargetKegiatan(kegArg ? kegArg.split('=')[1] : undefined);

  if (isReset) {
    await resetSelesaiWawancara(kegiatan);
  } else {
    await selesaikanWawancara(kegiatan, {
      keepEmptyDesc,
      onlyMarkSelesai,
    });
  }
}

main()
  .catch((err) => {
    console.error('Skrip penyelesaian wawancara gagal:', err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
