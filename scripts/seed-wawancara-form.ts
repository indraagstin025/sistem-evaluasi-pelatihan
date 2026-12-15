// Simulasi pada kegiatan terpisah dengan data contoh. Jalankan dengan --kegiatanId=<id>.
import { kegiatanDemo } from '../lib/simulasi';
import fs from 'node:fs';
import path from 'node:path';
import * as XLSX from 'xlsx';
import { prisma } from '../lib/prisma';
import { hitungHasil } from '../lib/hitung';
import {
  buildFormPenilaianLookup,
  normalisasiNama,
  type FormPesertaEntry,
} from '../lib/import-komunikasi';
import {
  WAWANCARA_KRITERIA,
} from '../lib/wawancara-kriteria';

function cleanDigits(raw: string | null | undefined): string {
  return String(raw || '').replace(/[^0-9]/g, '');
}

function findFormPenilaianPath(): string {
  const rootFiles = fs.readdirSync(process.cwd());
  const found = rootFiles.find(
    (f) => f.toLowerCase().includes('form penilaian') && f.toLowerCase().endsWith('.xlsx')
  );
  if (!found) {
    throw new Error(
      'Berkas Excel "Form Penilaian ... .xlsx" tidak ditemukan di direktori utama proyek.'
    );
  }
  return path.join(process.cwd(), found);
}

function buildExactFormMap(formPath: string): {
  byNip: Map<string, FormPesertaEntry>;
  byNormName: Map<string, FormPesertaEntry>;
  totalSheets: number;
} {
  const wb = XLSX.readFile(formPath);
  const lookup = buildFormPenilaianLookup(wb);
  const numberedSheets = wb.SheetNames.filter((s) => /^\d+\.\s*(.+)$/.test(s.trim()));

  const byNip = new Map<string, FormPesertaEntry>();
  const byNormName = new Map<string, FormPesertaEntry>();

  numberedSheets.forEach((sheetName, idx) => {
    const label = sheetName.trim().replace(/^\d+\.\s*/, '');
    const entry = lookup.cariPeserta(`__INDEX_ONLY__${idx}`, idx);
    const resolved = entry || lookup.cariPeserta(label, idx);
    if (!resolved) return;

    const nip = cleanDigits(resolved.nipDariHeader);
    if (nip) {
      byNip.set(nip, resolved);
    }
    if (resolved.namaDariHeader) {
      byNormName.set(normalisasiNama(resolved.namaDariHeader), resolved);
    }
  });

  return { byNip, byNormName, totalSheets: numberedSheets.length };
}

function isEntryCompletelyEmpty(entry: FormPesertaEntry): boolean {
  const { menengah, jangkaPanjang, seluruhTujuan, manfaat, komunikasi } = entry.nilai;
  return (
    menengah === null &&
    jangkaPanjang === null &&
    seluruhTujuan === null &&
    manfaat === null &&
    komunikasi === null
  );
}

async function seedWawancaraForm(kegiatanId: string) {
  const formPath = findFormPenilaianPath();
  const { byNip, byNormName, totalSheets } = buildExactFormMap(formPath);

  const pesertaList = await prisma.peserta.findMany({
    where: { kegiatanId },
    include: { inovasiProper: { select: { id: true } } },
    orderBy: { nama: 'asc' },
  });

  if (pesertaList.length === 0) {
    throw new Error(`Tidak ditemukan peserta pada kegiatan ${kegiatanId}.`);
  }

  let filledParticipants = 0;
  let skippedEmptyParticipants = 0;
  let unmatchedParticipants = 0;
  let markedSelesaiCount = 0;
  let fallbackDeskripsiUsed = 0;

  for (const p of pesertaList) {
    const cleanNip = cleanDigits(p.nip);
    const entry =
      (cleanNip ? byNip.get(cleanNip) : undefined) || byNormName.get(normalisasiNama(p.nama));

    if (!entry) {
      unmatchedParticipants++;
      continue;
    }

    if (isEntryCompletelyEmpty(entry)) {
      skippedEmptyParticipants++;
      continue;
    }

    for (const meta of WAWANCARA_KRITERIA) {
      const key = meta.key;
      const rawNilai = entry.nilai[key];
      if (rawNilai === null || rawNilai === undefined) continue;

      const nilai = Math.round(Number(rawNilai));
      const statusKonfirmasi = 'BELUM_KONFIRMASI';
      const finalDeskripsi = '[SIMULASI] Catatan contoh untuk demonstrasi formulir.';
      fallbackDeskripsiUsed++;

      await prisma.wawancara.upsert({
        where: {
          pesertaId_kriteria: {
            pesertaId: p.id,
            kriteria: key,
          },
        },
        update: {
          nilai,
          bobot: meta.bobot,
          statusKonfirmasi,
          lockedFromImport: false,
          deskripsi: finalDeskripsi,
          sumber: 'Simulasi',
          updatedById: null,
        },
        create: {
          pesertaId: p.id,
          kriteria: key,
          bobot: meta.bobot,
          nilai,
          statusKonfirmasi,
          lockedFromImport: false,
          deskripsi: finalDeskripsi,
          sumber: 'Simulasi',
          updatedById: null,
        },
      });
    }

    if (p.inovasiProper) {
      await prisma.peserta.update({
        where: { id: p.id },
        data: {
          wawancaraSelesaiAt: p.wawancaraSelesaiAt ?? new Date(),
        },
      });
      markedSelesaiCount += 1;
    }

    await hitungHasil(p.id);
    filledParticipants += 1;
  }

  console.log(
    JSON.stringify(
      {
        mode: 'seed',
        kegiatanId,
        formWorkbookSheets: totalSheets,
        totalPesertaDb: pesertaList.length,
        filledParticipants,
        markedSelesaiCount,
        fallbackDeskripsiUsed,
        skippedEmptyParticipants,
        unmatchedParticipants,
      },
      null,
      2
    )
  );
}

async function resetWawancaraForm(kegiatanId: string) {
  const formPath = findFormPenilaianPath();
  const { byNip, byNormName } = buildExactFormMap(formPath);

  const pesertaList = await prisma.peserta.findMany({
    where: { kegiatanId },
    orderBy: { nama: 'asc' },
  });

  let resetCount = 0;

  for (const p of pesertaList) {
    const cleanNip = cleanDigits(p.nip);
    const entry =
      (cleanNip ? byNip.get(cleanNip) : undefined) || byNormName.get(normalisasiNama(p.nama));
    if (!entry) continue;

    for (const meta of WAWANCARA_KRITERIA) {
      const key = meta.key;
      const rawNilai = entry.nilai[key];
      const nilai = rawNilai !== null && rawNilai !== undefined ? Math.round(Number(rawNilai)) : null;
      const rawDesk = entry.deskripsi[key] ? String(entry.deskripsi[key]).trim() || null : null;

      await prisma.wawancara.upsert({
        where: {
          pesertaId_kriteria: {
            pesertaId: p.id,
            kriteria: key,
          },
        },
        update: {
          nilai,
          bobot: meta.bobot,
          statusKonfirmasi: 'BELUM_KONFIRMASI',
          lockedFromImport: nilai !== null,
          deskripsi: rawDesk,
          sumber: nilai !== null ? 'Form' : 'KOSONG',
          updatedById: null,
        },
        create: {
          pesertaId: p.id,
          kriteria: key,
          bobot: meta.bobot,
          nilai,
          statusKonfirmasi: 'BELUM_KONFIRMASI',
          lockedFromImport: nilai !== null,
          deskripsi: rawDesk,
          sumber: nilai !== null ? 'Form' : 'KOSONG',
          updatedById: null,
        },
      });
    }

    await prisma.peserta.update({
      where: { id: p.id },
      data: { wawancaraSelesaiAt: null },
    });

    await hitungHasil(p.id);
    resetCount += 1;
  }

  console.log(
    JSON.stringify(
      {
        mode: 'reset',
        kegiatanId,
        resetParticipants: resetCount,
      },
      null,
      2
    )
  );
}

async function main() {
  const args = process.argv.slice(2);
  const isReset = args.includes('--reset');
  const kegArg = args.find((a) => a.startsWith('--kegiatanId='));
  const kegiatanId = kegArg?.slice('--kegiatanId='.length).trim();
  if (!kegiatanId) throw new Error('Tentukan --kegiatanId untuk kegiatan simulasi.');
  const target = await prisma.kegiatan.findUnique({where: {id: kegiatanId}, select: {nama: true}});
  if (!kegiatanDemo(target?.nama)) throw new Error('Hanya kegiatan berawalan [DEMO] yang boleh digunakan.');

  if (isReset) {
    await resetWawancaraForm(kegiatanId);
  } else {
    await seedWawancaraForm(kegiatanId);
  }
}

main()
  .catch((err) => {
    console.error('Seed form wawancara gagal:', err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
