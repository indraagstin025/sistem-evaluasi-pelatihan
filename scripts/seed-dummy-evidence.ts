/**
 * scripts/seed-dummy-evidence.ts
 * Seeder permanen untuk mengisi data dokumen evidence dan isian tautan publik
 * Unggah Inovasi (/unggah-inovasi -> tabel InovasiProper + UploadedFile) berupa:
 *   1. Dokumen Laporan Proper (PDF 1.4 valid)
 *   2. Foto Bukti Jangka Menengah (PNG 480x270 valid)
 *   3. Foto Bukti Jangka Panjang (PNG 480x270 valid)
 *
 * Keamanan data asli:
 * - TIDAK mengubah data Wawancara, Survey, maupun HasilEkspose (100% tetap dari Excel).
 * - Narasi judul, milestone, dan kondisi saat ini disarikan dari data Excel peserta.
 * - Secara default mengisi 29/30 peserta yang memiliki nilai wawancara (melewati peserta
 *   kosong seperti Timbul, S.E, M.P), mempertahankan unggahan manual asli, dan
 *   memperbarui data uji lama ("UJI — Proper Test" / "test-proper-uji.pdf").
 * - Seluruh berkas buatan seeder berawalan "Dummy_" dan dapat di-reset kapan saja
 *   via `npm run seed:evidence:reset` tanpa menghapus unggahan manual asli.
 *
 * Penggunaan:
 *   npm run seed:evidence
 *   npm run seed:evidence:reset
 *   npx tsx --env-file=.env scripts/seed-dummy-evidence.ts --kegiatanId=<id>
 *   npx tsx --env-file=.env scripts/seed-dummy-evidence.ts --include-empty
 *   npx tsx --env-file=.env scripts/seed-dummy-evidence.ts --realistic-status
 *   npx tsx --env-file=.env scripts/seed-dummy-evidence.ts --overwrite
 */

import zlib from 'node:zlib';
import { prisma } from '../lib/prisma';

const DEFAULT_KEGIATAN_ID = 'cmx34zk4r0001slo84luih9tw';
const DUMMY_PREFIX = 'Dummy_';

const CURATED_JUDUL_FALLBACK: Array<{ match: string; judul: string }> = [
  {
    match: 'ratna hariyani',
    judul: 'Pengembangan Aplikasi Pendataan Sarana Pendidikan dan Gambar Bangunan Sekolah Kecamatan Cileungsi',
  },
  {
    match: 'reza syahfirman',
    judul: 'Aplikasi Pencatatan Data Pertanahan Letter C (SILATAH) Kelurahan Pondok Rajeg',
  },
  {
    match: 'rika sofyana',
    judul: 'Sistem Informasi Monitoring Realisasi Anggaran Per Bidang dan PPTK',
  },
  {
    match: 'riza juangsah',
    judul: 'Sistem Informasi Layanan Perizinan Perumahan Kawasan Permukiman dan Pertanahan',
  },
  {
    match: 'siswandi',
    judul: 'Digitalisasi Pendataan 10 Program Pokok PKK Desa di Kecamatan Tenjo',
  },
  {
    match: 'sri rahayu',
    judul: 'Digitalisasi Layanan Administrasi UPT Kependudukan dan Pencatatan Sipil Kabupaten Bogor',
  },
  {
    match: 'supendi',
    judul: 'Aplikasi Pengelolaan Sarana dan Prasarana Kecamatan Leuwiliang (SIPRANA)',
  },
  {
    match: 'supriadi',
    judul: 'Pedoman dan Digitalisasi Pengelolaan Data Kepegawaian Kecamatan Tamansari',
  },
  {
    match: 'timbul',
    judul: 'Optimalisasi Pelayanan Ekonomi dan Pembangunan di Kecamatan Jonggol',
  },
];

function slugifyName(raw: string): string {
  return (
    String(raw || 'peserta')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 32) || 'peserta'
  );
}

function escapePdfText(raw: string): string {
  return String(raw || '')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)')
    .replace(/\s+/g, ' ')
    .trim();
}

function wrapLines(text: string, maxChars = 76): string[] {
  const words = escapePdfText(text).split(' ').filter(Boolean);
  const lines: string[] = [];
  let current = '';
  for (const w of words) {
    if (!current) {
      current = w;
    } else if (current.length + 1 + w.length <= maxChars) {
      current += ` ${w}`;
    } else {
      lines.push(current);
      current = w;
    }
  }
  if (current) lines.push(current);
  return lines;
}

/**
 * Menghasilkan buffer PDF 1.4 A4 valid (tanpa dependensi eksternal)
 * yang langsung dapat dibuka di browser/PDF viewer.
 */
function buildValidDummyPdf(opts: {
  kegiatanNama: string;
  pesertaNama: string;
  instansi: string;
  jabatan: string;
  judulProper: string;
  periodeMenengah: string;
  periodePanjang: string;
  menengahMilestone: string;
  panjangMilestone: string;
  statusMenengah: string;
  statusPanjang: string;
  kondisiSaatIni: string;
}): Buffer {
  const lines: string[] = [
    'DOKUMEN LAPORAN INOVASI / PROYEK PERUBAHAN (PROPER)',
    'BPSDM Provinsi Jawa Barat - Evaluasi Pasca Pelatihan',
    '============================================================================',
    `Kegiatan : ${escapePdfText(opts.kegiatanNama)}`,
    `Peserta  : ${escapePdfText(opts.pesertaNama)}`,
    `Jabatan  : ${escapePdfText(opts.jabatan)}`,
    `Instansi : ${escapePdfText(opts.instansi)}`,
    '----------------------------------------------------------------------------',
    '1. Judul Inovasi / Proyek Perubahan:',
    ...wrapLines(opts.judulProper, 74).map((l) => `   ${l}`),
    '',
    `2. Target / Milestone Jangka Menengah (${escapePdfText(opts.periodeMenengah)})`,
    `   Status Bukti: ${opts.statusMenengah}`,
    ...wrapLines(opts.menengahMilestone, 74).map((l) => `   ${l}`),
    '',
    `3. Target / Milestone Jangka Panjang (${escapePdfText(opts.periodePanjang)})`,
    `   Status Bukti: ${opts.statusPanjang}`,
    ...wrapLines(opts.panjangMilestone, 74).map((l) => `   ${l}`),
    '',
    '4. Kondisi Implementasi Proper Saat Ini:',
    ...wrapLines(opts.kondisiSaatIni, 74).map((l) => `   ${l}`),
    '',
    '----------------------------------------------------------------------------',
    'Catatan: Berkas PDF dummy valid hasil seeder permanen untuk simulasi &',
    'pratinjau sistem (dapat dibersihkan dengan: npm run seed:evidence:reset).',
  ];

  const streamOps = [
    'BT',
    '/F1 10 Tf',
    '46 786 Td',
    '15 TL',
    ...lines.map((line, idx) =>
      idx === 0 ? `(${escapePdfText(line)}) Tj` : `T* (${escapePdfText(line)}) Tj`
    ),
    'ET',
  ].join('\n');

  const objects: string[] = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>\nendobj\n',
    '4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
    `5 0 obj\n<< /Length ${Buffer.byteLength(streamOps, 'utf8')} >>\nstream\n${streamOps}\nendstream\nendobj\n`,
  ];

  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(Buffer.byteLength(pdf, 'utf8'));
    pdf += obj;
  }

  const xrefOffset = Buffer.byteLength(pdf, 'utf8');
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += '0000000000 65535 f \n';
  for (let i = 1; i <= objects.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;

  return Buffer.from(pdf, 'utf8');
}

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type: string, data: Buffer): Buffer {
  const typeBuf = Buffer.from(type, 'ascii');
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const crcInput = Buffer.concat([typeBuf, data]);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(crcInput), 0);
  return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
}

/**
 * Menghasilkan gambar PNG valid (480x270, rasio 16:9) bergaya kartu dokumentasi BPSDM
 * sehingga pratinjau modal "Lihat foto bukti" selalu tampil tajam tanpa broken image.
 */
function buildValidDummyPng(
  accentRgb: [number, number, number],
  softRgb: [number, number, number]
): Buffer {
  const width = 480;
  const height = 270;
  const stride = 1 + width * 3;
  const raw = Buffer.alloc(stride * height);

  for (let y = 0; y < height; y++) {
    const rowOff = y * stride;
    raw[rowOff] = 0; // filter None
    for (let x = 0; x < width; x++) {
      const px = rowOff + 1 + x * 3;
      const isOuterFrame = x < 6 || x >= width - 6 || y < 6 || y >= height - 6;
      const isHeader = y >= 6 && y < 58 && x >= 6 && x < width - 6;
      const isHeaderBadge = y >= 22 && y < 42 && x >= 24 && x < 168;
      const isPhotoBox = y >= 78 && y < 238 && x >= 24 && x < 232;
      const isPhotoInnerBar =
        (y >= 110 && y < 126 && x >= 44 && x < 212) ||
        (y >= 140 && y < 216 && x >= 44 && x < 104) ||
        (y >= 158 && y < 216 && x >= 118 && x < 158) ||
        (y >= 132 && y < 216 && x >= 172 && x < 212);
      const isTextLines =
        (y >= 88 && y < 104 && x >= 254 && x < 448) ||
        (y >= 118 && y < 130 && x >= 254 && x < 430) ||
        (y >= 142 && y < 154 && x >= 254 && x < 444) ||
        (y >= 166 && y < 178 && x >= 254 && x < 398) ||
        (y >= 200 && y < 224 && x >= 254 && x < 368);
      const isCheckChip = y >= 200 && y < 224 && x >= 254 && x < 368;

      if (isOuterFrame) {
        raw[px] = 228;
        raw[px + 1] = 228;
        raw[px + 2] = 231;
      } else if (isHeaderBadge) {
        raw[px] = 255;
        raw[px + 1] = 255;
        raw[px + 2] = 255;
      } else if (isHeader) {
        raw[px] = accentRgb[0];
        raw[px + 1] = accentRgb[1];
        raw[px + 2] = accentRgb[2];
      } else if (isPhotoInnerBar) {
        raw[px] = accentRgb[0];
        raw[px + 1] = accentRgb[1];
        raw[px + 2] = accentRgb[2];
      } else if (isPhotoBox) {
        raw[px] = softRgb[0];
        raw[px + 1] = softRgb[1];
        raw[px + 2] = softRgb[2];
      } else if (isCheckChip) {
        raw[px] = accentRgb[0];
        raw[px + 1] = accentRgb[1];
        raw[px + 2] = accentRgb[2];
      } else if (isTextLines) {
        raw[px] = 212;
        raw[px + 1] = 212;
        raw[px + 2] = 216;
      } else {
        raw[px] = 250;
        raw[px + 1] = 250;
        raw[px + 2] = 250;
      }
    }
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // RGB
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const idat = zlib.deflateSync(raw, { level: 6 });
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

  return Buffer.concat([
    signature,
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', idat),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

function cleanSnippet(raw: string | null | undefined, fallback: string): string {
  const clean = String(raw || '')
    .replace(/\r?\n+/g, '; ')
    .replace(/\s+/g, ' ')
    .replace(/^[;\-\s]+/, '')
    .trim();
  if (!clean || clean === '-' || clean.toLowerCase() === 'test') return fallback;
  return clean.length > 320 ? `${clean.slice(0, 317).trim()}...` : clean;
}

function resolveJudulProper(peserta: {
  nama: string;
  judulAksiPerubahan: string | null;
  instansi: string | null;
}): string {
  const fromExcel = (peserta.judulAksiPerubahan || '').trim();
  if (fromExcel) return fromExcel;

  const lower = peserta.nama.toLowerCase();
  const curated = CURATED_JUDUL_FALLBACK.find((item) => lower.includes(item.match));
  if (curated) return curated.judul;

  return `Optimalisasi Layanan Unit Kerja (${peserta.instansi || 'Perangkat Daerah'})`;
}

function isLegacyTestRecord(proper: {
  judulProper: string;
  dokumenNama: string | null;
}): boolean {
  const judul = proper.judulProper.trim().toLowerCase();
  const doc = (proper.dokumenNama || '').trim().toLowerCase();
  return (
    judul.startsWith('uji ') ||
    judul.startsWith('uji —') ||
    judul.startsWith('uji -') ||
    doc.startsWith('test-')
  );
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

async function resetDummyEvidence(kegiatanId: string) {
  const dummyInov = await prisma.inovasiProper.findMany({
    where: {
      kegiatanId,
      dokumenNama: { startsWith: DUMMY_PREFIX },
    },
    select: {
      id: true,
      dokumenFileId: true,
      jangkaMenengahFotoId: true,
      jangkaPanjangFotoId: true,
    },
  });

  const fileIds = Array.from(
    new Set(
      dummyInov
        .flatMap((row) => [
          row.dokumenFileId,
          row.jangkaMenengahFotoId,
          row.jangkaPanjangFotoId,
        ])
        .filter((id): id is string => Boolean(id))
    )
  );

  const deletedInov = await prisma.inovasiProper.deleteMany({
    where: { id: { in: dummyInov.map((d) => d.id) } },
  });

  const deletedFiles = await prisma.uploadedFile.deleteMany({
    where: {
      kegiatanId,
      OR: [
        { id: { in: fileIds } },
        { filename: { startsWith: DUMMY_PREFIX } },
      ],
    },
  });

  console.log(
    JSON.stringify(
      {
        mode: 'reset',
        kegiatanId,
        deletedDummyInovasiProper: deletedInov.count,
        deletedDummyUploadedFiles: deletedFiles.count,
      },
      null,
      2
    )
  );
}

interface SeedOptions {
  includeEmpty: boolean;
  realisticStatus: boolean;
  overwrite: boolean;
}

async function seedDummyEvidence(
  kegiatan: { id: string; nama: string },
  options: SeedOptions
) {
  const pesertaList = await prisma.peserta.findMany({
    where: { kegiatanId: kegiatan.id },
    include: {
      hasil: true,
      wawancara: true,
      inovasiProper: {
        select: {
          id: true,
          judulProper: true,
          dokumenFileId: true,
          dokumenNama: true,
          jangkaMenengahFotoId: true,
          jangkaPanjangFotoId: true,
        },
      },
    },
    orderBy: { nama: 'asc' },
  });

  if (pesertaList.length === 0) {
    console.log(`Tidak ada peserta pada kegiatan ${kegiatan.id}.`);
    return;
  }

  let createdCount = 0;
  let replacedTestCount = 0;
  let overwrittenCount = 0;
  let skippedExisting = 0;
  let skippedUninterviewed = 0;
  let filesCreated = 0;
  let staleFilesRemoved = 0;
  const skippedManualNames: string[] = [];
  const skippedEmptyNames: string[] = [];

  const pngMenengahBuf = buildValidDummyPng([8, 116, 67], [236, 253, 245]); // Emerald BPSDM
  const pngPanjangBuf = buildValidDummyPng([68, 114, 196], [239, 246, 255]); // Blue PPTX Accent

  for (const p of pesertaList) {
    const existing = p.inovasiProper;
    const isTestDummy = existing ? isLegacyTestRecord(existing) : false;

    if (existing && !isTestDummy && !options.overwrite) {
      skippedExisting += 1;
      skippedManualNames.push(`${p.nama} (${existing.dokumenNama || '-'})`);
      continue;
    }

    const hasAnyInterviewScore =
      (p.hasil?.rataWawancaraM !== null && p.hasil?.rataWawancaraM !== undefined) ||
      p.wawancara.some((w) => w.nilai !== null && w.nilai !== undefined);

    if (!hasAnyInterviewScore && !options.includeEmpty) {
      skippedUninterviewed += 1;
      skippedEmptyNames.push(p.nama);
      continue;
    }

    const wMen = p.wawancara.find((w) => w.kriteria === 'menengah');
    const wPan = p.wawancara.find((w) => w.kriteria === 'jangkaPanjang');
    const wTuj = p.wawancara.find((w) => w.kriteria === 'seluruhTujuan');
    const wMan = p.wawancara.find((w) => w.kriteria === 'manfaat');

    const menStatus: 'SUDAH_DILAKSANAKAN' | 'BELUM_DILAKSANAKAN' = options.realisticStatus
      ? wMen?.nilai !== null && wMen?.nilai !== undefined && wMen.nilai >= 61
        ? 'SUDAH_DILAKSANAKAN'
        : 'BELUM_DILAKSANAKAN'
      : 'SUDAH_DILAKSANAKAN';

    const panStatus: 'SUDAH_DILAKSANAKAN' | 'BELUM_DILAKSANAKAN' = options.realisticStatus
      ? wPan?.nilai !== null && wPan?.nilai !== undefined && wPan.nilai >= 61
        ? 'SUDAH_DILAKSANAKAN'
        : 'BELUM_DILAKSANAKAN'
      : 'SUDAH_DILAKSANAKAN';

    const judulProper = resolveJudulProper(p);
    const instansi = (p.instansi || p.instansiPelatihan || 'Perangkat Daerah Kabupaten Bogor').trim();
    const jabatan = (p.jabatanSaatIni || p.jabatanPelatihan || 'Pejabat Pengawas').trim();
    const periodeMen = (p.periodeMenengah || 'Nov 2023 - Mei 2024').trim();
    const periodePan = (p.periodePanjang || 'sd Nov 2024').trim();

    const menengahMilestone = cleanSnippet(
      wMen?.deskripsi,
      `Pelaksanaan target jangka menengah (${periodeMen}) untuk ${judulProper} pada ${instansi}.`
    );
    const panjangMilestone = cleanSnippet(
      wPan?.deskripsi,
      `Pengembangan dan keberlanjutan target jangka panjang (${periodePan}) pada ${instansi}.`
    );
    const kondisiSaatIni = cleanSnippet(
      wMan?.deskripsi || wTuj?.deskripsi || wMen?.deskripsi,
      `Implementasi ${judulProper} di ${instansi} telah didokumentasikan beserta bukti pendukungnya.`
    );

    const slug = slugifyName(p.nama);
    const pdfFilename = `${DUMMY_PREFIX}Evidence_Proper_${slug}.pdf`;
    const pdfBuffer = buildValidDummyPdf({
      kegiatanNama: kegiatan.nama,
      pesertaNama: p.nama,
      instansi,
      jabatan,
      judulProper,
      periodeMenengah: periodeMen,
      periodePanjang: periodePan,
      menengahMilestone,
      panjangMilestone,
      statusMenengah: menStatus === 'SUDAH_DILAKSANAKAN' ? 'Sudah Dilaksanakan' : 'Belum Dilaksanakan',
      statusPanjang: panStatus === 'SUDAH_DILAKSANAKAN' ? 'Sudah Dilaksanakan' : 'Belum Dilaksanakan',
      kondisiSaatIni,
    });

    const pdfRecord = await prisma.uploadedFile.create({
      data: {
        kegiatanId: kegiatan.id,
        filename: pdfFilename,
        mimeType: 'application/pdf',
        sizeBytes: pdfBuffer.length,
        data: pdfBuffer,
      },
      select: { id: true, filename: true, sizeBytes: true },
    });
    filesCreated += 1;

    let menFotoId: string | null = null;
    let menFotoNama: string | null = null;
    if (menStatus === 'SUDAH_DILAKSANAKAN') {
      const f = await prisma.uploadedFile.create({
        data: {
          kegiatanId: kegiatan.id,
          filename: `${DUMMY_PREFIX}Foto_Menengah_${slug}.png`,
          mimeType: 'image/png',
          sizeBytes: pngMenengahBuf.length,
          data: pngMenengahBuf,
        },
        select: { id: true, filename: true },
      });
      menFotoId = f.id;
      menFotoNama = f.filename;
      filesCreated += 1;
    }

    let panFotoId: string | null = null;
    let panFotoNama: string | null = null;
    if (panStatus === 'SUDAH_DILAKSANAKAN') {
      const f = await prisma.uploadedFile.create({
        data: {
          kegiatanId: kegiatan.id,
          filename: `${DUMMY_PREFIX}Foto_Panjang_${slug}.png`,
          mimeType: 'image/png',
          sizeBytes: pngPanjangBuf.length,
          data: pngPanjangBuf,
        },
        select: { id: true, filename: true },
      });
      panFotoId = f.id;
      panFotoNama = f.filename;
      filesCreated += 1;
    }

    const payload = {
      judulProper,
      jangkaMenengahMilestone: menengahMilestone,
      jangkaMenengahStatus: menStatus,
      jangkaMenengahFotoId: menFotoId,
      jangkaMenengahFotoNama: menFotoNama,
      jangkaPanjangMilestone: panjangMilestone,
      jangkaPanjangStatus: panStatus,
      jangkaPanjangFotoId: panFotoId,
      jangkaPanjangFotoNama: panFotoNama,
      kondisiSaatIni,
      dokumenFileId: pdfRecord.id,
      dokumenNama: pdfRecord.filename,
      dokumenSizeBytes: pdfRecord.sizeBytes,
    };

    const staleFileIds = existing
      ? Array.from(
          new Set(
            [
              existing.dokumenFileId,
              existing.jangkaMenengahFotoId,
              existing.jangkaPanjangFotoId,
            ].filter((id): id is string => Boolean(id))
          )
        )
      : [];

    await prisma.inovasiProper.upsert({
      where: { pesertaId: p.id },
      update: payload,
      create: {
        kegiatanId: kegiatan.id,
        pesertaId: p.id,
        ...payload,
      },
    });

    if (staleFileIds.length > 0) {
      const del = await prisma.uploadedFile.deleteMany({
        where: { id: { in: staleFileIds } },
      });
      staleFilesRemoved += del.count;
    }

    if (!existing) {
      createdCount += 1;
    } else if (isTestDummy) {
      replacedTestCount += 1;
    } else {
      overwrittenCount += 1;
    }
  }

  const [totalInovNow, totalFilesNow] = await Promise.all([
    prisma.inovasiProper.count({ where: { kegiatanId: kegiatan.id } }),
    prisma.uploadedFile.count({ where: { kegiatanId: kegiatan.id } }),
  ]);

  console.log(
    JSON.stringify(
      {
        mode: 'seed',
        kegiatanId: kegiatan.id,
        kegiatanNama: kegiatan.nama,
        options,
        totalPeserta: pesertaList.length,
        createdDummyEvidence: createdCount,
        replacedLegacyTestEvidence: replacedTestCount,
        overwrittenEvidence: overwrittenCount,
        skippedExistingEvidence: skippedExisting,
        skippedManualNames,
        skippedUninterviewed,
        skippedEmptyNames,
        uploadedFilesCreated: filesCreated,
        staleFilesRemoved,
        totalInovasiProperNow: totalInovNow,
        totalUploadedFilesNow: totalFilesNow,
      },
      null,
      2
    )
  );
}

async function main() {
  const args = process.argv.slice(2);
  const isReset = args.includes('--reset');
  const includeEmpty = args.includes('--include-empty');
  const realisticStatus = args.includes('--realistic-status');
  const overwrite = args.includes('--overwrite');
  const kegArg = args.find((a) => a.startsWith('--kegiatanId='));
  const kegiatan = await resolveTargetKegiatan(kegArg ? kegArg.split('=')[1] : undefined);

  if (isReset) {
    await resetDummyEvidence(kegiatan.id);
  } else {
    await seedDummyEvidence(kegiatan, {
      includeEmpty,
      realisticStatus,
      overwrite,
    });
  }
}

main()
  .catch((err) => {
    console.error('Seed dummy evidence gagal:', err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
