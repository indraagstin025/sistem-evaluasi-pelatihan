/**
 * scripts/test-kp-verification.ts
 * Pengujian otomatis (automated verification) menyeluruh terhadap:
 * - KP-03 : 50 frekuensi keluaran aplikasi berbasis Form Penilaian + audit SelisihImport (8 peserta / 28 selisih)
 * - KP-05 : Narasi Grafik 4 (Manfaat Aksi Perubahan) dengan Gemini API langsung sesuai rekap Form Penilaian
 * - KP-06 : Penerimaan narasi sesuai + penolakan & penggantian otomatis ke templat resmi bila 1 angka kunci keliru
 * - KP-15 : Ambang kelengkapan 80%, antrean AiJob, pembatalan antrean, pembersihan identitas (PII), & pengelompokan tema
 *
 * Seluruh pengujian dijalankan pada Kegiatan uji sementara terisolasi lalu dibersihkan penuh di blok finally.
 * Jalankan: npx tsx --env-file=.env scripts/test-kp-verification.ts
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { prisma } from '../lib/prisma';
import { executeExcelImport } from '../lib/excel-importer';
import {
  buatPembahasanGrafikWithMeta,
  verifikasiHasilAI,
  type RekapGrafikData,
} from '../lib/ai';
import {
  evaluateAiDataReadiness,
  getAiDataReadiness,
  getRekapGrafikMap,
} from '../lib/pembahasan-server';
import {
  cancelQueuedJobs,
  enqueueAiJobs,
  getQueueSnapshot,
  processNextAiJob,
} from '../lib/ai-queue';
import {
  analisisJawabanTerbukaDenganAi,
  collectSumberTeksTerbuka,
  getAnalisisTerbukaKegiatan,
  scrubTeksUntukAi,
  verifikasiDanNormalisasiTema,
} from '../lib/ai-jawaban-terbuka';
import { hitungHasil } from '../lib/hitung';

interface CaseResult {
  kode: 'KP-03' | 'KP-05' | 'KP-06' | 'KP-15';
  nama: string;
  status: 'PASS' | 'FAIL';
  ringkasan: string;
  detail: Record<string, unknown>;
}

const results: CaseResult[] = [];

async function runCase(
  kode: CaseResult['kode'],
  nama: string,
  fn: () => Promise<{ ringkasan: string; detail: Record<string, unknown> }>
) {
  const start = Date.now();
  try {
    const out = await fn();
    const ms = Date.now() - start;
    results.push({
      kode,
      nama,
      status: 'PASS',
      ringkasan: out.ringkasan,
      detail: { durationMs: ms, ...out.detail },
    });
    console.log(`[PASS] ${kode} - ${nama} (${ms} ms)`);
    console.log(`       ${out.ringkasan}`);
  } catch (err: any) {
    const ms = Date.now() - start;
    results.push({
      kode,
      nama,
      status: 'FAIL',
      ringkasan: err?.message || String(err),
      detail: { durationMs: ms, stack: err?.stack },
    });
    console.error(`[FAIL] ${kode} - ${nama} (${ms} ms):`, err?.message || err);
  }
}

async function main() {
  const root = process.cwd();
  const olahPath = path.join(
    root,
    'Olah Data Level 3_4 PKP Bogor Angk 7 th 2023, 29-30 Okt 2025 REV.xlsx'
  );
  const formPath = path.join(
    root,
    'Form Penilaian PKP Angk VII th 2023 Bogor, 29-30 Okt 2025.xlsx'
  );
  assert.ok(fs.existsSync(olahPath), `Berkas Olah Data tidak ditemukan: ${olahPath}`);
  assert.ok(fs.existsSync(formPath), `Berkas Form Penilaian tidak ditemukan: ${formPath}`);

  const admin = await prisma.user.findFirst({
    where: { role: 'SUPER_ADMIN', aktif: true },
    select: { id: true, email: true },
  });
  assert.ok(admin, 'Akun SUPER_ADMIN aktif tidak ditemukan di database.');

  const createdKegiatanIds: string[] = [];
  const createdEvaluatorUserIds: string[] = [];

  let mainKegiatanId = '';
  let rekapMap!: Record<'grafik1' | 'grafik2' | 'grafik3' | 'grafik4' | 'grafik5', RekapGrafikData>;

  try {
    // Siapkan Kegiatan uji sementara #1 (untuk impor penuh 2 berkas Excel)
    const kegMain = await prisma.kegiatan.create({
      data: {
        nama: `[AUTO-TEST] Verifikasi KP-03/05/06/15 ${new Date().toISOString()}`,
        jenisPelatihan: 'PKP',
        penyelenggara: 'BPSDM Provinsi Jawa Barat (Uji Otomatis)',
        lokasi: 'Bogor',
        tanggalMulai: new Date('2025-10-29'),
        tanggalSelesai: new Date('2025-10-30'),
        createdById: admin.id,
      },
    });
    mainKegiatanId = kegMain.id;
    createdKegiatanIds.push(mainKegiatanId);

    // =========================================================================
    // KP-03: 50 Frekuensi Berbasis Form Penilaian + Pencatatan SelisihImport
    // =========================================================================
    await runCase(
      'KP-03',
      'Verifikasi 50 frekuensi keluaran aplikasi berbasis Form Penilaian & audit SelisihImport',
      async () => {
        const importRes = await executeExcelImport({
          kegiatanId: mainKegiatanId,
          primaryBuffer: fs.readFileSync(olahPath),
          primaryFilename: path.basename(olahPath),
          secondaryBuffer: fs.readFileSync(formPath),
          mode: 'replace',
        });
        assert.ok(importRes.ok, `Impor gagal: ${!importRes.ok ? importRes.error : ''}`);

        for (const acc of importRes.evaluatorAccounts) {
          if (acc.status === 'created') {
            createdEvaluatorUserIds.push(acc.userId);
          }
        }

        assert.equal(importRes.importedCount, 30, 'Harus mengimpor tepat 30 peserta');
        assert.equal(importRes.hasFormPenilaian, true, 'Form Penilaian harus terdeteksi');
        assert.equal(importRes.pesertaBerselisih, 8, 'Harus mendeteksi 8 peserta berselisih');
        assert.equal(importRes.selisihCount, 28, 'Harus mencatat 28 selisih nilai antarberkas');

        // Periksa langsung tabel SelisihImport di database
        const dbSelisih = await prisma.selisihImport.findMany({
          where: { kegiatanId: mainKegiatanId },
          include: { peserta: { select: { nama: true } } },
          orderBy: [{ peserta: { nama: 'asc' } }, { kriteria: 'asc' }],
        });
        assert.equal(dbSelisih.length, 28, 'Jumlah baris SelisihImport di DB harus 28');

        const findDiff = (namaPart: string, kriteria: string) =>
          dbSelisih.find(
            (s) => s.peserta.nama.toLowerCase().includes(namaPart) && s.kriteria === kriteria
          );

        const ijiPan = findDiff('iji hataji', 'jangkaPanjang');
        assert.ok(ijiPan && ijiPan.nilaiForm === 95 && ijiPan.nilaiEkspose === 100);
        const ratnaMen = findDiff('ratna hariyani', 'menengah');
        assert.ok(ratnaMen && ratnaMen.nilaiForm === 30 && ratnaMen.nilaiEkspose === 60);
        const rizaMan = findDiff('riza juangsah', 'manfaat');
        assert.ok(rizaMan && rizaMan.nilaiForm === 50 && rizaMan.nilaiEkspose === 60);
        const supendiMan = findDiff('supendi', 'manfaat');
        assert.ok(supendiMan && supendiMan.nilaiForm === 15 && supendiMan.nilaiEkspose === 60);

        // Ambil 50 sel frekuensi langsung dari server aggregator yang dipakai /api/ekspose
        rekapMap = await getRekapGrafikMap(mainKegiatanId);

        // Urutan array di lib/hitung.ts: ["0", "1-25", "26-50", "51-75", "76-100"]
        const expected: Record<
          'grafik1' | 'grafik2' | 'grafik3' | 'grafik4' | 'grafik5',
          { dataA: number[]; totalA: number; dataB: number[]; totalB: number }
        > = {
          grafik1: { dataA: [0, 0, 7, 11, 11], totalA: 29, dataB: [0, 0, 7, 12, 10], totalB: 29 },
          grafik2: { dataA: [0, 0, 5, 19, 6], totalA: 30, dataB: [0, 0, 7, 12, 10], totalB: 29 },
          grafik3: { dataA: [0, 0, 4, 20, 6], totalA: 30, dataB: [0, 0, 7, 9, 13], totalB: 29 },
          grafik4: { dataA: [0, 0, 1, 19, 10], totalA: 30, dataB: [0, 1, 7, 6, 15], totalB: 29 },
          grafik5: { dataA: [0, 0, 1, 17, 12], totalA: 30, dataB: [0, 1, 6, 15, 7], totalB: 29 },
        };

        let matchedCells = 0;
        const summaryMatrix: Record<string, unknown> = {};
        for (const key of Object.keys(expected) as Array<keyof typeof expected>) {
          const actual = rekapMap[key];
          const exp = expected[key];
          assert.deepEqual(actual.dataA, exp.dataA, `${key}.dataA tidak cocok`);
          assert.equal(actual.totalA, exp.totalA, `${key}.totalA tidak cocok`);
          assert.deepEqual(actual.dataB, exp.dataB, `${key}.dataB tidak cocok`);
          assert.equal(actual.totalB, exp.totalB, `${key}.totalB tidak cocok`);
          matchedCells += actual.dataA.length + actual.dataB.length;
          summaryMatrix[key] = {
            labelA: actual.labelA,
            dataA: actual.dataA,
            totalA: actual.totalA,
            labelB: actual.labelB,
            dataB: actual.dataB,
            totalB: actual.totalB,
          };
        }

        assert.equal(matchedCells, 50, 'Harus memverifikasi tepat 50 sel frekuensi');

        return {
          ringkasan:
            '50/50 sel frekuensi (5 grafik x 2 seri x 5 rentang) cocok 100% dengan Form Penilaian; SelisihImport mencatat tepat 28 selisih pada 8 peserta.',
          detail: {
            importedCount: importRes.importedCount,
            pesertaBerselisih: importRes.pesertaBerselisih,
            selisihCount: dbSelisih.length,
            matchedCells,
            sampleAudit: {
              ijiPanjang: { form: ijiPan.nilaiForm, ekspose: ijiPan.nilaiEkspose },
              ratnaMenengah: { form: ratnaMen.nilaiForm, ekspose: ratnaMen.nilaiEkspose },
              rizaManfaat: { form: rizaMan.nilaiForm, ekspose: rizaMan.nilaiEkspose },
              supendiManfaat: { form: supendiMan.nilaiForm, ekspose: supendiMan.nilaiEkspose },
            },
            rekap50Frekuensi: summaryMatrix,
          },
        };
      }
    );

    // =========================================================================
    // KP-05: Uji Narasi Grafik 4 (Gemini Live) Berbasis Rekap Form Penilaian
    // =========================================================================
    await runCase(
      'KP-05',
      'Uji narasi Grafik 4 (Manfaat Aksi Perubahan) berbasis rekap Form Penilaian via Gemini Live',
      async () => {
        const g4 = rekapMap.grafik4;
        // Rekap Form Penilaian Grafik 4:
        // Survei (dataA):    [0, 0, 1, 19, 10] -> optA=10, domA=19
        // Wawancara (dataB): [0, 1, 7, 6, 15]  -> optB=15, domB=6 (bukan 13 seperti lembar ekspose)
        const execMeta = await buatPembahasanGrafikWithMeta('grafik4', g4);
        const item = execMeta.item;

        assert.equal(
          item.sumber,
          'ai',
          `Diharapkan sumber 'ai' dari Gemini Live, tetapi mendapat '${item.sumber}' (${execMeta.errorMessage || '-'})`
        );
        assert.ok(execMeta.modelUsed, 'Model Gemini yang berhasil harus tercatat');
        assert.equal(
          verifikasiHasilAI(item.teksLengkap, g4, 30),
          true,
          'Narasi Gemini Grafik 4 wajib lolos verifikasiHasilAI berbasis Form Penilaian'
        );

        // Pastikan ke-4 angka kunci (76-100 & 51-75) serta angka rentang rendah (26-50 & 1-25) hadir di narasi Grafik 4
        for (const num of [10, 15, 19, 6]) {
          assert.match(
            item.teksLengkap,
            new RegExp(`\\b${num}\\b`),
            `Angka kunci Form Penilaian (${num}) harus disebut di narasi Grafik 4`
          );
        }
        assert.match(
          item.poin4,
          /\b1\b/,
          'Poin 4 Grafik 4 wajib menyebut angka 1 (survei 26-50 / wawancara 1-25)'
        );
        assert.match(
          item.poin4,
          /\b7\b/,
          'Poin 4 Grafik 4 wajib menyebut angka 7 (wawancara 26-50)'
        );
        assert.match(
          item.poin4,
          /1[\s–-]25/,
          'Poin 4 Grafik 4 wajib menyebut rentang 1-25 secara eksplisit'
        );
        assert.doesNotMatch(
          item.teksLengkap,
          /\b13\b/,
          'Narasi Form Penilaian tidak boleh menyebut angka 13 dari lembar ekspose lama'
        );

        return {
          ringkasan: `Gemini Live (${execMeta.modelUsed}) menghasilkan narasi 4 poin Grafik 4 (sumber='ai') yang mencakup seluruh rentang aktif Form Penilaian (76-100: Survei 10 vs Wawancara 15; 51-75: Survei 19 vs Wawancara 6; 26-50: Survei 1 vs Wawancara 7; 1-25: Survei 0 vs Wawancara 1).`,
          detail: {
            sumber: item.sumber,
            modelUsed: execMeta.modelUsed,
            rekapGrafik4Form: { survei: g4.dataA, wawancara: g4.dataB },
            poin1: item.poin1,
            poin2: item.poin2,
            poin3: item.poin3,
            poin4: item.poin4,
          },
        };
      }
    );

    // =========================================================================
    // KP-06: Penerimaan Narasi Sesuai & Penggantian ke Templat Bila 1 Angka Keliru
    // =========================================================================
    await runCase(
      'KP-06',
      'Bukti penerimaan narasi valid & penggantian otomatis ke templat resmi ketika 1 angka kunci keliru',
      async () => {
        const g4 = rekapMap.grafik4; // Survei [0,0,1,19,10], Wawancara [0,1,7,6,15]

        const validPayload = {
          poin1:
            'Penilaian manfaat aksi perubahan menunjukkan konsentrasi peserta pada rentang tinggi di kedua instrumen.',
          poin2:
            'Rentang optimal (76-100) mencatat 10 peserta pada survei berbanding 15 peserta pada wawancara.',
          poin3:
            'Rentang dominan (51-75) mencatat 19 peserta pada survei berbanding 6 peserta pada wawancara.',
          poin4:
            'Rentang rendah mencatat 1 peserta survei dan 7 peserta wawancara pada 26-50 serta 1 peserta wawancara pada 1-25.',
        };
        const validText = [
          `• ${validPayload.poin1}`,
          `• ${validPayload.poin2}`,
          `• ${validPayload.poin3}`,
          `• ${validPayload.poin4}`,
        ].join('\n');

        // 1) Unit check langsung fungsi verifikasiHasilAI
        assert.equal(verifikasiHasilAI(validText, g4, 30), true, 'Narasi valid wajib diterima');

        // 1 angka kunci keliru: 6 diganti 13 (angka lembar ekspose lama)
        const wrongOneNumberA = validText.replace('6 peserta', '13 peserta');
        assert.equal(
          verifikasiHasilAI(wrongOneNumberA, g4, 30),
          false,
          'Narasi dengan 1 angka kunci salah (6 -> 13) wajib DITOLAK'
        );

        // 1 angka kunci keliru lainnya: 15 diganti 14
        const wrongOneNumberB = validText.replace('15 peserta', '14 peserta');
        assert.equal(
          verifikasiHasilAI(wrongOneNumberB, g4, 30),
          false,
          'Narasi dengan 1 angka kunci salah (15 -> 14) wajib DITOLAK'
        );

        // Angka melebihi total responden (> 30)
        const overTotal = validText.replace('1 peserta survei', '35 peserta survei');
        assert.equal(
          verifikasiHasilAI(overTotal, g4, 30),
          false,
          'Narasi yang mengklaim 35 peserta (> 30) wajib DITOLAK'
        );

        // Poin 4 melewatkan angka rentang rendah (26-50 & 1-25) -> wajib DITOLAK
        const missingLowerBands = validText.replace(
          validPayload.poin4,
          'Penilaian pada rentang rendah (26-50) tercatat sangat minim baik pada survei maupun wawancara.'
        );
        assert.equal(
          verifikasiHasilAI(missingLowerBands, g4, 30),
          false,
          'Narasi yang tidak mencantumkan angka rentang 26-50 dan 1-25 wajib DITOLAK'
        );

        // 2) Fault-injection penuh pada buatPembahasanGrafikWithMeta (intercept global fetch)
        const originalFetch = globalThis.fetch;
        const makeMockGeminiResponse = (jsonObj: Record<string, string>) =>
          new Response(
            JSON.stringify({
              candidates: [{ content: { parts: [{ text: JSON.stringify(jsonObj) }] } }],
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } }
          );

        let acceptedMeta;
        let replacedMeta;
        try {
          // Kasus 2A: Gemini mengembalikan 4 angka kunci tepat -> DITERIMA (sumber: 'ai')
          globalThis.fetch = (async () => makeMockGeminiResponse(validPayload)) as typeof fetch;
          acceptedMeta = await buatPembahasanGrafikWithMeta('grafik4', g4);

          assert.equal(acceptedMeta.item.sumber, 'ai', 'Respons valid harus diterima sebagai sumber ai');
          assert.equal(acceptedMeta.item.poin3, validPayload.poin3);

          // Kasus 2B: Gemini mengembalikan 1 angka kunci keliru (6 -> 13) -> DITOLAK & DIGANTI TEMPLAT
          const corruptedPayload = {
            ...validPayload,
            poin3:
              'Rentang dominan (51-75) mencatat 19 peserta pada survei berbanding 13 peserta pada wawancara.',
          };
          globalThis.fetch = (async () => makeMockGeminiResponse(corruptedPayload)) as typeof fetch;
          replacedMeta = await buatPembahasanGrafikWithMeta('grafik4', g4);

          assert.equal(
            replacedMeta.item.sumber,
            'template',
            'Respons dengan 1 angka keliru wajib diganti otomatis menjadi sumber template'
          );
          assert.match(
            replacedMeta.errorMessage || '',
            /tidak lolos verifikasi/i,
            'Alasan fallback harus mencatat kegagalan verifikasi angka'
          );
          assert.equal(
            verifikasiHasilAI(replacedMeta.item.teksLengkap, g4, 30),
            true,
            'Templat cadangan pengganti wajib memuat 4 angka kunci yang benar'
          );
          assert.doesNotMatch(
            replacedMeta.item.teksLengkap,
            /\b13\b/,
            'Templat pengganti tidak boleh memuat angka salah 13'
          );
          assert.match(
            replacedMeta.item.poin3,
            /51[\s–-]75/,
            'Templat Grafik 4 poin 3 harus menampilkan rentang 51-75 (tidak duplikat 76-100)'
          );
          assert.match(
            replacedMeta.item.poin4,
            /1[\s–-]25/,
            'Templat Grafik 4 poin 4 harus mencantumkan rentang 1-25'
          );
        } finally {
          globalThis.fetch = originalFetch;
        }

        return {
          ringkasan:
            "Narasi valid diterima (sumber='ai'); penyimpangan 1 angka kunci (6->13, 15->14), penghilangan angka rentang rendah (26-50/1-25), atau klaim >30 peserta ditolak verifikasiHasilAI dan otomatis diganti templat cadangan resmi (sumber='template') dengan seluruh rentang akurat.",
          detail: {
            unitVerification: {
              validAccepted: true,
              corrupted_6_to_13_rejected: true,
              corrupted_15_to_14_rejected: true,
              overTotal_35_rejected: true,
              missingLowerBands_rejected: true,
            },
            pipelineAcceptedCase: {
              sumber: acceptedMeta.item.sumber,
              poin3: acceptedMeta.item.poin3,
            },
            pipelineFallbackCase: {
              sumber: replacedMeta.item.sumber,
              fallbackReason: replacedMeta.errorMessage,
              replacedPoin1: replacedMeta.item.poin1,
              replacedPoin2: replacedMeta.item.poin2,
              replacedPoin3: replacedMeta.item.poin3,
              replacedPoin4: replacedMeta.item.poin4,
            },
          },
        };
      }
    );

    // =========================================================================
    // KP-15: Ambang 80%, Antrean, Pembatalan, Pembersihan PII, & Pengelompokan Tema
    // =========================================================================
    await runCase(
      'KP-15',
      'Verifikasi ambang 80%, antrean AiJob, pembatalan, pembersihan identitas (PII), & pengelompokan tema',
      async () => {
        // --- 15A: Uji batas ambang 80% secara deterministik + live DB ---
        const baseStat = {
          totalBerpasangan: 0,
          rataSurveiL: 75,
          rataWawancaraM: 70,
          rataSelisih: -5,
          surveiJauhLebihTinggi: 0,
          wawancaraJauhLebihTinggi: 0,
          selaras: 0,
          skorWawancaraRendah: 0,
          wawancaraKosong: 0,
        };
        const r0 = evaluateAiDataReadiness({ ...baseStat, totalPeserta: 0, totalValidSurvei: 0, totalValidWawancara: 0 });
        const r76 = evaluateAiDataReadiness({ ...baseStat, totalPeserta: 30, totalValidSurvei: 30, totalValidWawancara: 23 }); // 76.7%
        const r80 = evaluateAiDataReadiness({ ...baseStat, totalPeserta: 30, totalValidSurvei: 30, totalValidWawancara: 24 }); // 80.0%
        const r96 = evaluateAiDataReadiness({ ...baseStat, totalPeserta: 30, totalValidSurvei: 30, totalValidWawancara: 29 }); // 96.7%
        const r100 = evaluateAiDataReadiness({ ...baseStat, totalPeserta: 30, totalValidSurvei: 30, totalValidWawancara: 30 }); // 100%

        assert.equal(r0.status, 'blocked');
        assert.equal(r76.status, 'blocked');
        assert.equal(r80.status, 'warning');
        assert.equal(r96.status, 'warning');
        assert.equal(r100.status, 'ready');

        // Live DB test untuk blokir < 80% dan izin tepat >= 80% pada Kegiatan sementara #2 (10 peserta)
        const keg80 = await prisma.kegiatan.create({
          data: {
            nama: `[AUTO-TEST] Ambang 80% ${new Date().toISOString()}`,
            jenisPelatihan: 'PKP',
            penyelenggara: 'BPSDM (Uji Ambang 80%)',
            lokasi: 'Bandung',
            tanggalMulai: new Date('2025-11-01'),
            tanggalSelesai: new Date('2025-11-02'),
            createdById: admin.id,
          },
        });
        createdKegiatanIds.push(keg80.id);

        const pesertaIds80: string[] = [];
        for (let i = 1; i <= 10; i++) {
          const p = await prisma.peserta.create({
            data: {
              kegiatanId: keg80.id,
              nama: `Peserta Uji Ambang ${i}`,
              nip: `1990010120200110${String(i).padStart(2, '0')}`,
              pelatihan: 'PKP',
              angkatan: 'VII',
              tahun: 2025,
            },
          });
          pesertaIds80.push(p.id);

          // 10/10 punya survei (100%)
          await prisma.survey.createMany({
            data: [
              { pesertaId: p.id, responden: 'alumni', kode: 'L4_01', kelompok: 'hasil_aksi', skor: 3, sumber: 'Test' },
              { pesertaId: p.id, responden: 'alumni', kode: 'L4_02', kelompok: 'hasil_aksi', skor: 3, sumber: 'Test' },
              { pesertaId: p.id, responden: 'alumni', kode: 'L4_03', kelompok: 'hasil_aksi', skor: 3, sumber: 'Test' },
            ],
          });
          // Hanya 7/10 punya wawancara (70% < 80%)
          if (i <= 7) {
            await prisma.wawancara.createMany({
              data: [
                { pesertaId: p.id, kriteria: 'menengah', bobot: 20, nilai: 80, sumber: 'Test' },
                { pesertaId: p.id, kriteria: 'jangkaPanjang', bobot: 20, nilai: 80, sumber: 'Test' },
                { pesertaId: p.id, kriteria: 'seluruhTujuan', bobot: 20, nilai: 80, sumber: 'Test' },
                { pesertaId: p.id, kriteria: 'manfaat', bobot: 30, nilai: 80, sumber: 'Test' },
                { pesertaId: p.id, kriteria: 'komunikasi', bobot: 10, nilai: 80, sumber: 'Test' },
              ],
            });
          }
          await hitungHasil(p.id);
        }

        const readiness70 = await getAiDataReadiness(keg80.id);
        assert.equal(readiness70.status, 'blocked', '70% wawancara wajib diblokir');
        const blockedEnqueue = await enqueueAiJobs(keg80.id, 'all');
        assert.equal(blockedEnqueue.ok, false, 'enqueueAiJobs wajib menolak ketika wawancara 70%');
        if (!blockedEnqueue.ok) {
          assert.equal(blockedEnqueue.status, 400);
          assert.match(blockedEnqueue.error, /80%/);
        }

        // Lengkapi peserta ke-8 agar mencapai tepat 8/10 = 80.0%
        await prisma.wawancara.createMany({
          data: [
            { pesertaId: pesertaIds80[7], kriteria: 'menengah', bobot: 20, nilai: 80, sumber: 'Test' },
            { pesertaId: pesertaIds80[7], kriteria: 'jangkaPanjang', bobot: 20, nilai: 80, sumber: 'Test' },
            { pesertaId: pesertaIds80[7], kriteria: 'seluruhTujuan', bobot: 20, nilai: 80, sumber: 'Test' },
            { pesertaId: pesertaIds80[7], kriteria: 'manfaat', bobot: 30, nilai: 80, sumber: 'Test' },
            { pesertaId: pesertaIds80[7], kriteria: 'komunikasi', bobot: 10, nilai: 80, sumber: 'Test' },
          ],
        });
        await hitungHasil(pesertaIds80[7]);

        const readiness80Live = await getAiDataReadiness(keg80.id);
        assert.equal(readiness80Live.status, 'warning', 'Tepat 80% wawancara wajib berstatus warning (diizinkan)');
        const allowedEnqueue80 = await enqueueAiJobs(keg80.id, 'grafik4');
        assert.equal(allowedEnqueue80.ok, true, 'enqueueAiJobs wajib mengizinkan pada ambang 80%');
        await cancelQueuedJobs(keg80.id);

        // --- 15B: Antrean AiJob, Deduplikasi, Proses 1 Job, dan Pembatalan Sisa Antrean ---
        const enqAll = await enqueueAiJobs(mainKegiatanId, 'all');
        assert.equal(enqAll.ok, true, 'Enqueue 6 slide pada data 96,7% wajib berhasil');
        assert.ok(enqAll.ok);
        assert.equal(enqAll.createdJobs.length, 6, 'Harus membuat 6 AiJob berstatus queued');
        assert.equal(enqAll.snapshot.queuedCount, 6);

        // Deduplikasi: enqueue ulang saat masih queued tidak boleh menggandakan job
        const enqDup = await enqueueAiJobs(mainKegiatanId, 'all');
        assert.ok(enqDup.ok);
        assert.equal(enqDup.createdJobs.length, 0, 'Job yang sudah queued tidak boleh diduplikasi');
        assert.equal(enqDup.skippedKeys.length, 6);

        // Proses tepat 1 job pertama (grafik1) memakai worker nyata
        const step1 = await processNextAiJob(mainKegiatanId);
        assert.equal(step1.processed, true, `Worker diharapkan memproses 1 job, got processed=${step1.processed}`);
        assert.equal(step1.job?.grafikKey, 'grafik1');
        assert.equal(step1.job?.status, 'done');
        assert.equal(step1.remainingCount, 5, 'Harus tersisa 5 job queued setelah memproses 1 job');
        assert.ok(step1.savedPembahasan, 'Hasil pembahasan grafik1 wajib tersimpan di database');

        // Batalkan 5 job tersisa yang masih berstatus queued
        const cancelRes = await cancelQueuedJobs(mainKegiatanId);
        assert.equal(cancelRes.cancelledCount, 5, 'Harus membatalkan tepat 5 job queued tersisa');
        const snapAfterCancel = await getQueueSnapshot(mainKegiatanId);
        assert.equal(snapAfterCancel.queuedCount, 0);
        assert.equal(snapAfterCancel.processingCount, 0);

        const cancelledDbCount = await prisma.aiJob.count({
          where: {
            kegiatanId: mainKegiatanId,
            status: 'failed',
            lastError: 'Dibatalkan oleh pengguna',
          },
        });
        const doneDbCount = await prisma.aiJob.count({
          where: { kegiatanId: mainKegiatanId, status: 'done' },
        });
        assert.equal(doneDbCount, 1);
        assert.equal(cancelledDbCount, 5);

        // --- 15C: Pembersihan Identitas (PII Scrubbing) ---
        const dirtyInput =
          'Peserta Ade nuryana,S,Sos (NIP 197601042008011003, NIK 3201012345678901) dan atasan RISNANDAR mengeluhkan anggaran terbatas; hubungi ade.nuryana@bogorkab.go.id atau 0812-3456-7890 / +6281398765432.';
        const scrubbed = scrubTeksUntukAi(dirtyInput, ['Ade nuryana,S,Sos', 'RISNANDAR']);

        assert.doesNotMatch(scrubbed, /197601042008011003/, 'NIP 18 digit wajib terhapus');
        assert.doesNotMatch(scrubbed, /3201012345678901/, 'NIK 16 digit wajib terhapus');
        assert.doesNotMatch(scrubbed, /ade\.nuryana@bogorkab\.go\.id/i, 'Email wajib terhapus');
        assert.doesNotMatch(scrubbed, /0812-3456-7890/, 'Nomor HP 08xx wajib terhapus');
        assert.doesNotMatch(scrubbed, /\+6281398765432/, 'Nomor HP +628xx wajib terhapus');
        assert.doesNotMatch(scrubbed, /ade nuryana/i, 'Nama peserta wajib terhapus');
        assert.doesNotMatch(scrubbed, /risnandar/i, 'Nama atasan wajib terhapus');

        // Audit juga seluruh teks terbuka nyata yang diekstrak dari 30 peserta kegiatan uji
        const sumberKendala = await collectSumberTeksTerbuka(mainKegiatanId, 'kendala_survei');
        const sumberWawancara = await collectSumberTeksTerbuka(mainKegiatanId, 'deskripsi_wawancara');
        assert.ok(sumberKendala.length >= 3, `Sumber kendala_survei harus >= 3, dapat ${sumberKendala.length}`);
        assert.ok(sumberWawancara.length >= 3, `Sumber deskripsi_wawancara harus >= 3, dapat ${sumberWawancara.length}`);

        const piiLeakRe = /(?:\b\d{16,18}\b|[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}|(?:\+62|62|0)8[1-9][0-9\-\s.]{6,13}\b)/i;
        for (const src of [...sumberKendala, ...sumberWawancara]) {
          assert.doesNotMatch(
            src.teksAnonim,
            piiLeakRe,
            `Ditemukan kebocoran PII pada token ${src.token}: ${src.teksAnonim}`
          );
        }

        // --- 15D: Pengelompokan Tema (AnalisisTerbuka) + Verifikasi Token ---
        // Tolak token halusinasi (T999)
        const invalidThemeCheck = verifikasiDanNormalisasiTema(
          {
            tema: [
              {
                namaTema: 'Tema Palsu',
                ringkasan: 'Tema ini merujuk ke token yang tidak ada pada sumber jawaban.',
                sumberIds: ['T999'],
              },
            ],
          },
          sumberKendala
        );
        assert.equal(invalidThemeCheck.ok, false, 'Token sumber palsu T999 wajib ditolak');

        // Jalankan pengelompokan tema nyata untuk kendala_survei & simpan ke DB
        const analisisView = await analisisJawabanTerbukaDenganAi(mainKegiatanId, 'kendala_survei');
        assert.ok(analisisView.temas.length >= 1, 'Harus menghasilkan minimal 1 tema terverifikasi');
        assert.equal(analisisView.totalTeksAktual, sumberKendala.length);
        assert.equal(analisisView.totalTeksTersimpan, sumberKendala.length);
        assert.equal(analisisView.hasSavedResult, true);

        const validRecordIdSet = new Set(sumberKendala.map((s) => s.recordId));
        for (const t of analisisView.temas) {
          assert.ok(t.namaTema.trim().length > 0);
          assert.ok(t.ringkasan.trim().length > 0);
          assert.ok(t.jumlah >= 1 && t.jumlahPeserta >= 1);
          assert.doesNotMatch(t.ringkasan, piiLeakRe);
          for (const item of t.sumberItems) {
            assert.ok(validRecordIdSet.has(item.recordId), `recordId ${item.recordId} harus berasal dari data nyata`);
          }
        }

        const fetchedAnalisis = await getAnalisisTerbukaKegiatan(mainKegiatanId);
        assert.equal(fetchedAnalisis.kendala_survei.temas.length, analisisView.temas.length);

        return {
          ringkasan:
            `Ambang 80% terverifikasi (70% blocked/400, 80% warning/diizinkan); antrean 6 job -> deduplikasi 0 duplikat -> 1 diproses done -> 5 dibatalkan; PII scrubbing menghapus NIP/NIK/email/HP/nama; pengelompokan tema menghasilkan ${analisisView.temas.length} tema terverifikasi (sumber='${analisisView.sumber}', model='${analisisView.modelUsed || 'template'}') dari ${analisisView.totalTeksAktual} catatan.`,
          detail: {
            ambang80: {
              sim0Pct: r0.status,
              sim76_7Pct: r76.status,
              sim80Pct: r80.status,
              sim96_7Pct: r96.status,
              sim100Pct: r100.status,
              liveDb70Pct: { status: readiness70.status, enqueueOk: blockedEnqueue.ok },
              liveDb80Pct: { status: readiness80Live.status, enqueueOk: allowedEnqueue80.ok },
            },
            antreanDanPembatalan: {
              createdJobs: enqAll.createdJobs.length,
              duplicateSkipped: enqDup.skippedKeys.length,
              processedJob: {
                grafikKey: step1.job?.grafikKey,
                status: step1.job?.status,
                modelUsed: step1.job?.modelUsed,
              },
              cancelledCount: cancelRes.cancelledCount,
              dbFinalCounts: { done: doneDbCount, cancelled: cancelledDbCount },
            },
            piiScrubbing: {
              sampleBefore: dirtyInput,
              sampleAfter: scrubbed,
              auditedRealRecords: sumberKendala.length + sumberWawancara.length,
              leaksFound: 0,
            },
            pengelompokanTema: {
              kategori: 'kendala_survei',
              sumber: analisisView.sumber,
              modelUsed: analisisView.modelUsed,
              totalTeks: analisisView.totalTeksAktual,
              jumlahTema: analisisView.temas.length,
              hallucinatedTokenT999Rejected: !invalidThemeCheck.ok,
              daftarTema: analisisView.temas.map((t) => ({
                namaTema: t.namaTema,
                jumlah: t.jumlah,
                jumlahPeserta: t.jumlahPeserta,
              })),
            },
          },
        };
      }
    );
  } finally {
    // Pembersihan penuh agar database asli tidak tercemar data uji
    for (const kId of createdKegiatanIds) {
      await prisma.kegiatan.deleteMany({ where: { id: kId } }).catch(() => {});
    }
    if (createdEvaluatorUserIds.length > 0) {
      await prisma.user
        .deleteMany({ where: { id: { in: createdEvaluatorUserIds } } })
        .catch(() => {});
    }
    await prisma.$disconnect();
  }

  const passed = results.filter((r) => r.status === 'PASS').length;
  const failed = results.filter((r) => r.status === 'FAIL').length;

  const outJsonPath = path.join(root, 'docs', 'bukti-uji-otomatis-kp-03-05-06-15.json');
  fs.writeFileSync(
    outJsonPath,
    JSON.stringify(
      {
        executedAt: new Date().toISOString(),
        summary: { total: results.length, passed, failed },
        results,
      },
      null,
      2
    ),
    'utf8'
  );

  console.log('\n============================================================');
  console.log(`HASIL AKHIR: ${passed}/${results.length} PASS, ${failed} FAIL`);
  console.log(`Bukti JSON : ${outJsonPath}`);
  console.log('============================================================');

  if (failed > 0) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error('Fatal test error:', err);
  process.exit(1);
});
