/**
 * lib/ai.ts
 * Modul Penjelasan AI & Pembahasan 5 Grafik Ekspose + Kesimpulan & Rekomendasi
 * Berdasarkan URD Versi 1.2 Bab 7 dan Slide Paparan Resmi BPSDM (Slide 4-9).
 */

export interface RekapGrafikData {
  judul: string;
  slide: string;
  labelA: string;
  dataA: number[]; // [0, 1-25, 26-50, 51-75, 76-100]
  totalA: number;
  labelB: string;
  dataB: number[]; // [0, 1-25, 26-50, 51-75, 76-100]
  totalB: number;
}

export interface PembahasanItem {
  grafikKey: string;
  judul: string;
  poin1: string;
  poin2: string;
  poin3: string;
  poin4: string;
  teksLengkap: string;
  catatanKonfirmasi?: string | null;
  ringkasanKonteks?: string | null;
  sumber: 'template' | 'ai' | 'manual';
}

export interface SelisihAgregatSummary {
  totalPeserta: number;
  totalValidSurvei: number;
  totalValidWawancara: number;
  totalBerpasangan: number;
  rataSurveiL: number | null;
  rataSurveiLBerpasangan?: number | null;
  rataWawancaraM: number | null;
  rataSelisih: number | null; // M - L
  surveiJauhLebihTinggi: number; // L - M > 15
  wawancaraJauhLebihTinggi: number; // M - L > 15
  selaras: number; // |M - L| <= 15
  skorWawancaraRendah: number; // M < 51
  wawancaraKosong: number;
}

export interface EvidenceAgregatSummary {
  totalPeserta: number;
  sudahUnggah: number;
  belumUnggah: number;
  menengahSudah: number;
  panjangSudah: number;
}

export interface KesimpulanContext {
  totalPeserta: number;
  rekapMap?: Record<string, RekapGrafikData>;
  selisihStats?: SelisihAgregatSummary;
  evidenceStats?: EvidenceAgregatSummary;
  extraSelisihSummary?: string;
  extraSurveySummary?: string;
  extraKonfirmasiSummary?: string;
  extraEvidenceSummary?: string;
  extraTemaTerbukaSummary?: string;
  topTemaKendalaNama?: string | null;
  topTemaKendalaJumlah?: number | null;
  topTemaWawancaraNama?: string | null;
  topTemaWawancaraJumlah?: number | null;
}

function ringkasRentangDominan(dataA: number[], dataB: number[]) {
  const labels = ['0%', '1-25%', '26-50%', '51-75%', '76-100%'];
  let bestIdx = 3;
  let bestTotal = -1;
  for (let i = 0; i < 5; i++) {
    const sum = (dataA[i] ?? 0) + (dataB[i] ?? 0);
    if (sum > bestTotal) {
      bestTotal = sum;
      bestIdx = i;
    }
  }
  return {
    idx: bestIdx,
    label: labels[bestIdx],
    a: dataA[bestIdx] ?? 0,
    b: dataB[bestIdx] ?? 0,
  };
}

/**
 * RUMUS PEMBAHASAN TEMPLAT BAKU RESMI (KP-05 & PPTX BPSDM)
 * Menghasilkan butir pembahasan yang 100% cocok dengan angka rekapitulasi data
 * dan tata bahasa resmi dari slide presentasi evaluasi pasca pelatihan.
 */
export function generatePembahasanTemplate(
  grafikKey: string,
  rekap?: RekapGrafikData,
  kesimpulanCtx?: KesimpulanContext
): PembahasanItem {
  const dataA = rekap?.dataA || [0, 0, 0, 0, 0];
  const dataB = rekap?.dataB || [0, 0, 0, 0, 0];
  const a0 = dataA[0] ?? 0;
  const a1 = dataA[1] ?? 0;
  const a2 = dataA[2] ?? 0;
  const a3 = dataA[3] ?? 0;
  const a4 = dataA[4] ?? 0;
  const b0 = dataB[0] ?? 0;
  const b1 = dataB[1] ?? 0;
  const b2 = dataB[2] ?? 0;
  const b3 = dataB[3] ?? 0;
  const b4 = dataB[4] ?? 0;
  const dom = ringkasRentangDominan(dataA, dataB);

  const formatRentangRendah = (labelA: string, labelB: string): string => {
    const base = `Rentang Rendah (26-50%): ${labelA} (${a2} orang) dibanding ${labelB} (${b2} orang).`;
    if (a1 > 0 || b1 > 0 || a0 > 0 || b0 > 0) {
      const extra1_25 = ` Pada rentang 1-25% tercatat ${a1} orang pada ${labelA.toLowerCase()} dan ${b1} orang pada ${labelB.toLowerCase()}.`;
      const extra0 =
        a0 > 0 || b0 > 0
          ? ` Pada nilai 0 tercatat ${a0} orang pada ${labelA.toLowerCase()} dan ${b0} orang pada ${labelB.toLowerCase()}.`
          : '';
      return `${base}${extra1_25}${extra0}`;
    }
    return `${base} Pada rentang 1-25% tidak tercatat peserta pada kedua kategori.`;
  };

  let poin1 = '';
  let poin2 = '';
  let poin3 = '';
  let poin4 = '';
  let judul = rekap?.judul || '';

  if (grafikKey !== 'kesimpulan' && (rekap?.totalA ?? 0) === 0 && (rekap?.totalB ?? 0) === 0) {
    return {
      grafikKey,
      judul: judul || `Grafik ${grafikKey}`,
      poin1: 'Belum ada data peserta.',
      poin2: 'Silakan impor file Excel survei dan wawancara dari menu Daftar Peserta.',
      poin3: 'Seluruh distribusi rentang saat ini bernilai 0 responden.',
      poin4: 'Pembahasan akan dibuat otomatis setelah data diimpor.',
      teksLengkap: 'Belum ada data peserta.',
      sumber: 'template',
    };
  }

  switch (grafikKey) {
    case 'grafik1':
      // Slide 5 PPT: Perbandingan Capaian Jangka Menengah dengan Jangka Panjang (Hasil wawancara)
      judul = 'Perbandingan Capaian Jangka Menengah dengan Jangka Panjang (Hasil wawancara)';
      poin1 = `Distribusi capaian Rencana Aksi jangka menengah dan jangka panjang berdasarkan hasil wawancara (rentang terbesar pada ${dom.label}).`;
      poin2 = `Rentang Optimal (76-100%): Jangka menengah tercatat ${a4} orang, sedangkan jangka panjang tercatat ${b4} orang.`;
      poin3 = `Rentang Dominan (51-75%): Jangka menengah tercatat ${a3} orang, sedangkan jangka panjang tercatat ${b3} orang.`;
      poin4 = formatRentangRendah('Jangka menengah', 'jangka panjang');
      break;

    case 'grafik2':
      // Slide 6 PPT: Target Aksi Perubahan Dalam Jangka Panjang Tercapai
      judul = 'Target Aksi Perubahan Dalam Jangka Panjang Tercapai';
      poin1 = `Perbandingan capaian target aksi perubahan jangka panjang antara hasil survei dan hasil wawancara (rentang terbesar pada ${dom.label}).`;
      poin2 = `Rentang Optimal (76-100%): Hasil wawancara (${b4} orang) dibanding hasil survei (${a4} orang).`;
      poin3 = `Rentang Dominan (51-75%): Hasil survei (${a3} orang) dibanding hasil wawancara (${b3} orang).`;
      poin4 = formatRentangRendah('Hasil survei', 'hasil wawancara');
      break;

    case 'grafik3':
      // Slide 7 PPT: Seluruh Tujuan Aksi Perubahan Dapat Tercapai
      judul = 'Seluruh Tujuan Aksi Perubahan Dapat Tercapai';
      poin1 = `Sebaran pencapaian seluruh tujuan aksi perubahan antara hasil survei dan wawancara (rentang terbesar pada ${dom.label}).`;
      poin2 = `Rentang Optimal (76-100%): Hasil wawancara (${b4} orang) dibanding hasil survei (${a4} orang).`;
      poin3 = `Rentang Dominan (51-75%): Hasil survei (${a3} orang) dibanding hasil wawancara (${b3} orang).`;
      poin4 = formatRentangRendah('Hasil survei', 'hasil wawancara');
      break;

    case 'grafik4':
      // Slide 8 PPT: Manfaat Aksi Perubahan
      judul = 'Manfaat Aksi Perubahan';
      poin1 = `Penilaian terhadap manfaat aksi perubahan antara hasil survei dan wawancara pada seluruh rentang capaian.`;
      poin2 = `Rentang Optimal (76-100%): Hasil wawancara (${b4} orang) dibanding hasil survei (${a4} orang).`;
      poin3 = `Rentang Dominan (51-75%): Hasil survei (${a3} orang) dibanding hasil wawancara (${b3} orang).`;
      poin4 = formatRentangRendah('Hasil survei', 'hasil wawancara');
      break;

    case 'grafik5':
      // Slide 9 PPT: Nilai Keseluruhan
      judul = 'Nilai Keseluruhan';
      poin1 = `Rekapitulasi nilai keseluruhan antara rata-rata survei (L) dan wawancara (M) (rentang terbesar pada ${dom.label}).`;
      poin2 = `Rentang Optimal (76-100%): Hasil survei (${a4} orang) dibanding hasil wawancara (${b4} orang).`;
      poin3 = `Rentang Dominan (51-75%): Hasil survei (${a3} orang) dibanding hasil wawancara (${b3} orang).`;
      poin4 = formatRentangRendah('Hasil survei', 'hasil wawancara');
      break;

    case 'kesimpulan':
    default: {
      // Slide 6 / Slide 10 PPT: Kesimpulan dan Rekomendasi
      judul = 'Kesimpulan dan Rekomendasi';
      if (kesimpulanCtx && kesimpulanCtx.totalPeserta > 0) {
        const total = kesimpulanCtx.totalPeserta;
        const g5 = kesimpulanCtx.rekapMap?.grafik5;
        const optSurvei = g5?.dataA?.[4] ?? 0;
        const optWaw = g5?.dataB?.[4] ?? 0;
        const sel = kesimpulanCtx.selisihStats;

        const ev = kesimpulanCtx.evidenceStats;
        const evSuffix =
          ev && ev.totalPeserta > 0
            ? ` Kelengkapan unggah dokumen evidence tercatat sebanyak ${ev.sudahUnggah} dari ${ev.totalPeserta} peserta (${ev.belumUnggah} belum mengunggah).`
            : '';

        poin1 = g5
          ? `Dari total ${total} peserta yang dievaluasi, capaian keseluruhan rentang optimal (76–100%) tercatat sebanyak ${optWaw} peserta pada penilaian wawancara dan ${optSurvei} peserta pada hasil survei.${evSuffix}`
          : `Evaluasi pasca pelatihan telah mencakup ${total} peserta terdaftar berdasarkan data survei dan wawancara yang tersimpan di sistem.${evSuffix}`;

        if (sel) {
          const avgLStr = sel.rataSurveiL !== null ? sel.rataSurveiL.toFixed(2).replace('.', ',') : '-';
          const avgLPairStr =
            sel.rataSurveiLBerpasangan !== null && sel.rataSurveiLBerpasangan !== undefined
              ? sel.rataSurveiLBerpasangan.toFixed(2).replace('.', ',')
              : avgLStr;
          const avgMStr = sel.rataWawancaraM !== null ? sel.rataWawancaraM.toFixed(2).replace('.', ',') : '-';
          const avgDiffStr =
            sel.rataSelisih !== null
              ? `${sel.rataSelisih > 0 ? '+' : ''}${sel.rataSelisih.toFixed(2).replace('.', ',')}`
              : null;
          const pairDetail =
            sel.totalValidSurvei !== sel.totalBerpasangan &&
            sel.rataSurveiLBerpasangan !== null &&
            sel.rataSurveiLBerpasangan !== undefined
              ? ` (atau ${avgLPairStr} pada ${sel.totalBerpasangan} peserta berpasangan lengkap${avgDiffStr ? `, selisih rata-rata ${avgDiffStr} poin` : ''})`
              : avgDiffStr
                ? ` (selisih rata-rata ${avgDiffStr} poin)`
                : '';
          poin2 = `Perbandingan rata-rata survei seluruh peserta sebesar ${avgLStr}${pairDetail} terhadap rata-rata wawancara sebesar ${avgMStr} menunjukkan ${sel.surveiJauhLebihTinggi} peserta memiliki skor survei jauh lebih tinggi dari wawancara (selisih > 15 poin), ${sel.skorWawancaraRendah} peserta berada pada skor wawancara rendah (< 51), dan ${sel.wawancaraKosong} peserta belum memiliki nilai wawancara.`;
        } else {
          poin2 = `Masih terdapat perbedaan sebaran capaian antara persepsi survei alumni dan hasil verifikasi wawancara evaluator yang perlu ditindaklanjuti secara terukur.`;
        }

        const prioritasCount = sel
          ? sel.surveiJauhLebihTinggi + sel.skorWawancaraRendah
          : 0;
        poin3 =
          prioritasCount > 0 && sel
            ? `Lakukan verifikasi lapangan dan pendampingan terfokus kepada ${sel.skorWawancaraRendah} peserta berskor wawancara rendah (< 51) serta ${sel.surveiJauhLebihTinggi} peserta dengan kesenjangan survei di atas wawancara (> 15 poin) agar kendala bukti implementasi segera teridentifikasi.`
            : `Pertahankan proses klarifikasi bukti implementasi bersama atasan langsung dan evaluator terutama bagi peserta yang status konfirmasinya masih belum tuntas.`;

        const temaKendala = kesimpulanCtx.topTemaKendalaNama;
        const temaKendalaJml = kesimpulanCtx.topTemaKendalaJumlah;
        const temaWaw = kesimpulanCtx.topTemaWawancaraNama;
        const temaWawJml = kesimpulanCtx.topTemaWawancaraJumlah;

        const rek2 = temaKendala
          ? `Susun langkah mitigasi konkret bersama perangkat daerah untuk menindaklanjuti hambatan utama di lapangan, khususnya tema "${temaKendala}" (${temaKendalaJml ?? 0} catatan survei)${temaWaw ? ` dan temuan wawancara "${temaWaw}" (${temaWawJml ?? 0} catatan)` : ''}.`
          : temaWaw
            ? `Tindak lanjuti temuan dominan catatan evaluator terkait "${temaWaw}" (${temaWawJml ?? 0} catatan) melalui koordinasi lintas unit kerja dan dukungan sumber daya operasional.`
            : `Perkuat dukungan instansi asal terkait ketersediaan SDM, sarana aplikasi, dan keberlanjutan penugasan pasca-mutasi agar aksi perubahan tetap berjalan.`;

        const rek3 = `Dokumentasikan praktik baik dari ${optWaw} peserta berkinerja optimal (rentang 76–100%) sebagai bahan pembelajaran dan referensi replikasi bagi angkatan pelatihan berikutnya.`;

        poin4 = `${rek2}\n${rek3}`;
      } else {
        poin1 = `Ringkasan capaian hasil wawancara dan survei alumni siap dianalisis menggunakan AI dari data peserta aktif.`;
        poin2 = '';
        poin3 = '';
        poin4 = '';
      }
      break;
    }
  }

  const teksLengkap = [poin1, poin2, poin3, poin4]
    .filter(Boolean)
    .map((p) => `• ${p}`)
    .join('\n');

  return {
    grafikKey,
    judul,
    poin1,
    poin2,
    poin3,
    poin4,
    teksLengkap,
    sumber: 'template',
  };
}

/**
 * Sanitasi pesan error AI agar tidak pernah membocorkan API key, query string,
 * atau stack trace mentah ke database AiJob maupun antarmuka pengguna.
 */
export function sanitizeAiErrorMessage(raw: unknown, fallback = 'Gagal memproses respons AI'): string {
  const str = String(raw || '').trim();
  if (!str) return fallback;
  const cleaned = str
    .replace(/([?&]key=)[^&\s"']+/gi, '$1[REDACTED]')
    .replace(/\b(?:AIza[0-9A-Za-z_-]{20,}|AQ\.[0-9A-Za-z._-]{12,})\b/g, '[REDACTED_KEY]')
    .replace(/\s+/g, ' ')
    .trim();
  return cleaned.length > 200 ? `${cleaned.slice(0, 197)}...` : cleaned;
}

/**
 * Lapis pengaman privasi (defense-in-depth) sebelum prompt dikirim ke Gemini:
 * memastikan pola NIP/NIK 16-18 digit atau alamat email tidak pernah terkirim keluar.
 */
export function sanitizeAiPromptText(prompt: string): string {
  return String(prompt || '')
    .replace(/\b\d{16,18}\b/g, '[REDACT_ID]')
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '[REDACT_EMAIL]');
}

const UNSUITABLE_MODEL_RE =
  /(?:deep-research|-tts\b|-image\b|nano-banana|lyria|robotics|computer-use|transcribe)/i;

export const DEFAULT_GEMINI_MODEL = 'models/gemini-3.5-flash-lite';

export const GEMINI_FALLBACK_MODELS = [
  'models/gemini-3.5-flash-lite',
  'models/gemini-3-flash-preview',
  'models/gemini-flash-lite-latest',
  'models/gemini-3.6-flash',
  'models/gemini-3.5-flash',
] as const;

/**
 * Menyusun urutan model Gemini yang cocok untuk keluaran JSON cepat & terstruktur.
 * Model yang tidak cocok (mis. deep-research, TTS, image, audio) otomatis dilewati
 * agar tidak memicu timeout sebelum jatuh ke model Flash yang stabil.
 */
export function resolveGeminiModelOrder(configuredModel?: string): string[] {
  const normalized = (configuredModel || '').trim();
  const candidates: string[] = [];

  if (normalized && !UNSUITABLE_MODEL_RE.test(normalized)) {
    candidates.push(normalized.startsWith('models/') ? normalized : `models/${normalized}`);
  }

  for (const fallback of GEMINI_FALLBACK_MODELS) {
    candidates.push(fallback);
  }

  return Array.from(new Set(candidates));
}

/**
 * PENGAMAN ANGKA (NUMBER SAFEGUARD - URD Bab 7.2)
 * Memeriksa apakah teks yang dihasilkan AI memuat 4 poin substantif,
 * 4 angka kunci (rentang 76-100 & 51-75 untuk dataA dan dataB),
 * serta tidak mengklaim jumlah orang melebihi total responden valid.
 */
export function verifikasiHasilAI(
  teks: string,
  rekap: RekapGrafikData,
  maxAllowedTotal?: number
): boolean {
  if (!teks || typeof teks !== 'string') return false;
  if (/(lorem ipsum|placeholder|\bTODO\b|\bN\/A\b)/i.test(teks)) return false;

  const sections = teks.includes('• ')
    ? teks
        .split(/\r?\n(?=• )/)
        .map((s) => s.replace(/^•\s*/, '').trim())
    : teks
        .split(/\r?\n/)
        .map((s) => s.trim())
        .filter(Boolean);

  if (sections.length !== 4 || sections.some((s) => s.length < 10)) {
    return false;
  }

  const checkKeyNumberIn = (target: string, val: number): boolean => {
    if (val === 0) {
      return /\b0\b|tidak ada|nihil|nol/i.test(target);
    }
    return new RegExp(`\\b${val}\\b`).test(target);
  };

  const optA = rekap.dataA[4] ?? 0;
  const optB = rekap.dataB[4] ?? 0;
  const domA = rekap.dataA[3] ?? 0;
  const domB = rekap.dataB[3] ?? 0;
  const lowA = rekap.dataA[2] ?? 0;
  const lowB = rekap.dataB[2] ?? 0;
  const veryLowA = rekap.dataA[1] ?? 0;
  const veryLowB = rekap.dataB[1] ?? 0;

  if (
    !checkKeyNumberIn(teks, optA) ||
    !checkKeyNumberIn(teks, optB) ||
    !checkKeyNumberIn(teks, domA) ||
    !checkKeyNumberIn(teks, domB)
  ) {
    return false;
  }

  // Verifikasi rentang rendah (26-50) dan sangat rendah (1-25) pada poin ke-4
  const poin4Text = sections[3] || '';
  if (lowA > 0 && !checkKeyNumberIn(poin4Text, lowA)) {
    return false;
  }
  if (lowB > 0 && !checkKeyNumberIn(poin4Text, lowB)) {
    return false;
  }
  if (veryLowA > 0 || veryLowB > 0) {
    if (!/1[\s–-]25/.test(poin4Text)) {
      return false;
    }
    if (veryLowA > 0 && !checkKeyNumberIn(poin4Text, veryLowA)) {
      return false;
    }
    if (veryLowB > 0 && !checkKeyNumberIn(poin4Text, veryLowB)) {
      return false;
    }
  }

  const maxTotal = Math.max(
    rekap.totalA ?? 0,
    rekap.totalB ?? 0,
    typeof maxAllowedTotal === 'number' ? maxAllowedTotal : 0
  );
  if (maxTotal > 0) {
    const countPattern =
      /(?:^|[^\d.,\-–%])\b(\d+)\s+(?:orang|peserta|responden|alumni)\b/gi;
    const contextIgnorePattern =
      /\b(?:tahun|angkatan|periode|skala|skor|nilai|rentang|kategori|bab|slide|grafik|pkp)\s*$/i;

    for (const match of Array.from(teks.matchAll(countPattern))) {
      const fullIndex = match.index ?? 0;
      const before = teks.slice(Math.max(0, fullIndex - 24), fullIndex);
      if (contextIgnorePattern.test(before)) continue;
      const num = Number(match[1]);
      if (!Number.isNaN(num) && num > maxTotal) {
        return false;
      }
    }
  }

  return true;
}

const OVERPROMISE_RE =
  /(?:\b(?:pasti|dijamin|dipastikan)\s+(?:akan\s+)?(?:meningkat|naik|berhasil|optimal|tercapai|tuntas|membaik)|\bmenjamin\s+(?:peningkatan|kenaikan|keberhasilan|capaian|kinerja)|\btercapai\s+100%|\bseluruh\s+peserta\s+pasti\b)/i;

const PII_LEAK_RE =
  /(?:\b\d{16,18}\b|[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,})/i;

/**
 * PENGAMAN NARASI KESIMPULAN & REKOMENDASI AI (Batch 3 Hardening)
 * Memastikan:
 * 1. Struktur 4 poin terisi substantif & minimal 2 rekomendasi tindak lanjut konkret (poin3 + poin4).
 * 2. Tidak memuat placeholder, janji hasil pasti (overpromise), atau kebocoran NIP/email.
 * 3. Menambatkan angka totalPeserta + minimal 1 angka kunci aktual dari rekap/selisih/tema,
 *    serta menolak klaim jumlah peserta melebihi totalPeserta.
 */
export function verifikasiKesimpulanAI(
  teks: string,
  kesimpulanCtx?: KesimpulanContext
): boolean {
  if (!teks || typeof teks !== 'string') return false;

  const sections = teks.includes('• ')
    ? teks
        .split(/\r?\n(?=• )/)
        .map((s) => s.replace(/^•\s*/, '').trim())
    : teks
        .split(/\r?\n/)
        .map((s) => s.trim())
        .filter(Boolean);

  if (sections.length !== 4 || sections.some((s) => s.length < 10)) {
    return false;
  }

  // Validasi rekomendasi konkret pada poin3 & poin4
  const rekomendasiItems = [
    sections[2],
    ...sections[3].split(/\r?\n/),
  ]
    .map((line) => line.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, '').trim())
    .filter(Boolean);

  if (rekomendasiItems.length < 2 || rekomendasiItems.some((r) => r.length < 20)) {
    return false;
  }

  if (/(lorem ipsum|placeholder|\bTODO\b|\bN\/A\b)/i.test(teks)) {
    return false;
  }

  if (OVERPROMISE_RE.test(teks)) {
    return false;
  }

  if (PII_LEAK_RE.test(teks)) {
    return false;
  }

  const totalPeserta = kesimpulanCtx?.totalPeserta;
  if (typeof totalPeserta === 'number' && totalPeserta > 0) {
    // Wajib menyebut total peserta aktual agar kesimpulan tertambat ke dataset aktif
    if (!new RegExp(`\\b${totalPeserta}\\b`).test(teks)) {
      return false;
    }

    // Minimal 1 angka kunci tambahan (dari grafik5 / pola selisih / tema terbuka) harus dirujuk akurat
    const anchorCandidates = new Set<number>();
    const g5 = kesimpulanCtx?.rekapMap?.grafik5;
    if (g5) {
      if (typeof g5.dataA?.[4] === 'number' && g5.dataA[4] > 0) anchorCandidates.add(g5.dataA[4]);
      if (typeof g5.dataB?.[4] === 'number' && g5.dataB[4] > 0) anchorCandidates.add(g5.dataB[4]);
      if (typeof g5.dataB?.[3] === 'number' && g5.dataB[3] > 0) anchorCandidates.add(g5.dataB[3]);
    }
    const sel = kesimpulanCtx?.selisihStats;
    if (sel) {
      if (sel.surveiJauhLebihTinggi > 0) anchorCandidates.add(sel.surveiJauhLebihTinggi);
      if (sel.wawancaraJauhLebihTinggi > 0) anchorCandidates.add(sel.wawancaraJauhLebihTinggi);
      if (sel.skorWawancaraRendah > 0) anchorCandidates.add(sel.skorWawancaraRendah);
      if (sel.wawancaraKosong > 0) anchorCandidates.add(sel.wawancaraKosong);
      if (sel.selaras > 0) anchorCandidates.add(sel.selaras);
    }
    if (typeof kesimpulanCtx?.topTemaKendalaJumlah === 'number' && kesimpulanCtx.topTemaKendalaJumlah > 0) {
      anchorCandidates.add(kesimpulanCtx.topTemaKendalaJumlah);
    }
    if (typeof kesimpulanCtx?.topTemaWawancaraJumlah === 'number' && kesimpulanCtx.topTemaWawancaraJumlah > 0) {
      anchorCandidates.add(kesimpulanCtx.topTemaWawancaraJumlah);
    }
    const ev = kesimpulanCtx?.evidenceStats;
    if (ev) {
      if (ev.sudahUnggah > 0) anchorCandidates.add(ev.sudahUnggah);
      if (ev.belumUnggah > 0) anchorCandidates.add(ev.belumUnggah);
    }
    // Hapus totalPeserta dari kandidat tambahan agar benar-benar memeriksa angka kedua
    anchorCandidates.delete(totalPeserta);

    if (anchorCandidates.size > 0) {
      const hasAnyAnchor = Array.from(anchorCandidates).some((n) =>
        new RegExp(`\\b${n}\\b`).test(teks)
      );
      if (!hasAnyAnchor) {
        return false;
      }
    }

    // Tolak jika terdapat klaim jumlah orang/peserta/alumni melebihi totalPeserta
    // (khusus "responden" survei boleh hingga 2 * totalPeserta karena mencakup alumni + atasan)
    const countPattern =
      /(?:^|[^\d.,\-–%])\b(\d+)\s+(orang|peserta|responden|alumni)\b/gi;
    const contextIgnorePattern =
      /\b(?:tahun|angkatan|periode|skala|skor|nilai|rentang|kategori|bab|slide|grafik|pkp)\s*$/i;

    for (const match of Array.from(teks.matchAll(countPattern))) {
      const fullIndex = match.index ?? 0;
      const before = teks.slice(Math.max(0, fullIndex - 24), fullIndex);
      if (contextIgnorePattern.test(before)) continue;
      const num = Number(match[1]);
      const unit = String(match[2] || '').toLowerCase();
      const maxAllowed = unit === 'responden' ? totalPeserta * 2 : totalPeserta;
      if (!Number.isNaN(num) && num > maxAllowed) {
        return false;
      }
    }
  }

  return true;
}

const TECHNICAL_JARGON_RE =
  /\b(?:batch\s*2|l\s*>\s*m|m\s*-\s*l|rataSurveiL|rataWawancaraM)\b/i;

/**
 * Verifikasi kalimat `catatanKonfirmasi` hasil AI agar cocok dengan angka aktual
 * di ringkasan konfirmasi database, tanpa halusinasi dan tanpa kebocoran PII.
 */
export function verifikasiCatatanKonfirmasiAI(
  text: string,
  konfirmasiSummary?: string
): boolean {
  const clean = String(text || '').trim();
  if (clean.length < 20 || clean.length > 520) return false;
  if (/(lorem ipsum|placeholder|\bTODO\b|\bN\/A\b)/i.test(clean)) return false;
  if (OVERPROMISE_RE.test(clean) || PII_LEAK_RE.test(clean)) return false;

  if (konfirmasiSummary) {
    const totalMatch = /Total\s+(\d+)\s+peserta/i.exec(konfirmasiSummary);
    const maxTotal = totalMatch ? Number(totalMatch[1]) : 0;
    const countMatches = Array.from(
      konfirmasiSummary.matchAll(/YA\s+(\d+)\s+peserta,\s*TIDAK\s+(\d+)\s+peserta,\s*Belum Konfirmasi\s+(\d+)\s+peserta/gi)
    );
    for (const m of countMatches) {
      const ya = Number(m[1]);
      const tidak = Number(m[2]);
      const belum = Number(m[3]);
      if (ya > 0 && !new RegExp(`\\b${ya}\\b`).test(clean)) return false;
      if (tidak > 0 && !new RegExp(`\\b${tidak}\\b`).test(clean)) return false;
      if (belum > 0 && !new RegExp(`\\b${belum}\\b`).test(clean)) return false;
    }
    if (maxTotal > 0) {
      for (const m of Array.from(clean.matchAll(/\b(\d+)\s+(?:orang|peserta)\b/gi))) {
        const num = Number(m[1]);
        if (!Number.isNaN(num) && num > maxTotal) return false;
      }
    }
  }
  return true;
}

/**
 * Verifikasi kalimat `ringkasanKonteks` hasil AI pada Slide 6 agar memakai bahasa yang mudah dimengerti
 * (tanpa kode teknis L/M atau Batch 2) dan tetap tertambat pada angka aktual kegiatan.
 */
export function verifikasiRingkasanKonteksAI(
  text: string,
  kesimpulanCtx?: KesimpulanContext
): boolean {
  const clean = String(text || '').trim();
  if (clean.length < 30 || clean.length > 560) return false;
  if (/(lorem ipsum|placeholder|\bTODO\b|\bN\/A\b)/i.test(clean)) return false;
  if (OVERPROMISE_RE.test(clean) || PII_LEAK_RE.test(clean)) return false;
  if (TECHNICAL_JARGON_RE.test(clean)) return false;

  const totalPeserta = kesimpulanCtx?.totalPeserta;
  if (typeof totalPeserta === 'number' && totalPeserta > 0) {
    const anchors = new Set<number>([totalPeserta]);
    const sel = kesimpulanCtx?.selisihStats;
    if (sel) {
      if (sel.surveiJauhLebihTinggi > 0) anchors.add(sel.surveiJauhLebihTinggi);
      if (sel.skorWawancaraRendah > 0) anchors.add(sel.skorWawancaraRendah);
    }
    const ev = kesimpulanCtx?.evidenceStats;
    if (ev && ev.sudahUnggah > 0) anchors.add(ev.sudahUnggah);

    let matchedAnchors = 0;
    for (const n of Array.from(anchors)) {
      if (new RegExp(`\\b${n}\\b`).test(clean)) matchedAnchors += 1;
    }
    if (matchedAnchors < Math.min(2, anchors.size)) {
      return false;
    }

    for (const m of Array.from(clean.matchAll(/\b(\d+)\s+(?:orang|peserta)\b/gi))) {
      const num = Number(m[1]);
      if (!Number.isNaN(num) && num > totalPeserta) return false;
    }
  }
  return true;
}

/**
 * Helper tahan banting untuk mem-parsing respons JSON dari model Google Gemini.
 * Menangani markdown code fences (```json ... ```), objek terbungkus array, dan teks pengantar
 * tanpa melempar SyntaxError tak tertangani.
 */
export function parseAiJsonResponse(rawText: string): any {
  if (!rawText || typeof rawText !== 'string') return null;
  let text = rawText.trim();
  if (text.startsWith('```')) {
    text = text.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
  }
  const firstBrace = text.indexOf('{');
  const lastBrace = text.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
    text = text.slice(firstBrace, lastBrace + 1);
  }
  try {
    const parsed = JSON.parse(text);
    if (Array.isArray(parsed) && parsed.length > 0 && typeof parsed[0] === 'object') {
      return parsed[0];
    }
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

interface AiProviderConfig {
  geminiApiKey?: string;
  geminiModel?: string;
}

export interface AiExecutionMeta {
  item: PembahasanItem;
  modelUsed: string | null;
  rateLimited: boolean;
  errorMessage?: string;
}

const GEMINI_REQUEST_TIMEOUT_MS = 15_000;
const GEMINI_KESIMPULAN_TIMEOUT_MS = 25_000;

interface RawAiAttemptResult {
  item: PembahasanItem | null;
  modelUsed: string | null;
  rateLimited: boolean;
  errorMessage?: string;
}

function cleanAiPointText(raw: unknown): string {
  return String(raw || '')
    .split(/\r?\n/)
    .map((line) => line.replace(/^\s*(?:•|-|\*)\s+/, '').trim())
    .filter(Boolean)
    .join('\n')
    .trim();
}

/**
 * Helper terpadu memanggil Google Gemini API via header x-goog-api-key dan memvalidasi JSON 4 poin.
 */
async function requestAiPembahasan(
  prompt: string,
  grafikKey: string,
  judul: string,
  config: AiProviderConfig,
  validate?: (teksLengkap: string) => boolean,
  extraValidators?: {
    validateCatatanKonfirmasi?: (text: string) => boolean;
    validateRingkasanKonteks?: (text: string) => boolean;
  }
): Promise<RawAiAttemptResult> {
  const safePrompt = sanitizeAiPromptText(prompt);
  const timeoutMs =
    grafikKey === 'kesimpulan'
      ? GEMINI_KESIMPULAN_TIMEOUT_MS
      : GEMINI_REQUEST_TIMEOUT_MS;

  const formatResult = (parsed: any): PembahasanItem | null => {
    if (!parsed?.poin1 || !parsed?.poin2 || !parsed?.poin3 || !parsed?.poin4) {
      return null;
    }
    const poin1 = cleanAiPointText(parsed.poin1);
    const poin2 = cleanAiPointText(parsed.poin2);
    const poin3 = cleanAiPointText(parsed.poin3);
    const poin4 = cleanAiPointText(parsed.poin4);
    if (!poin1 || !poin2 || !poin3 || !poin4) return null;

    const teksLengkap = [poin1, poin2, poin3, poin4].map((p) => `• ${p}`).join('\n');

    if (validate && !validate(teksLengkap)) {
      return null;
    }

    const rawKonfirmasi = cleanAiPointText(parsed.catatanKonfirmasi);
    const catatanKonfirmasi =
      rawKonfirmasi &&
      (!extraValidators?.validateCatatanKonfirmasi ||
        extraValidators.validateCatatanKonfirmasi(rawKonfirmasi))
        ? rawKonfirmasi
        : null;

    const rawKonteks = cleanAiPointText(parsed.ringkasanKonteks);
    const ringkasanKonteks =
      rawKonteks &&
      (!extraValidators?.validateRingkasanKonteks ||
        extraValidators.validateRingkasanKonteks(rawKonteks))
        ? rawKonteks
        : null;

    return {
      grafikKey,
      judul,
      poin1,
      poin2,
      poin3,
      poin4,
      teksLengkap,
      catatanKonfirmasi,
      ringkasanKonteks,
      sumber: 'ai',
    };
  };

  let hitRateLimit = false;
  let lastError: string | undefined;

  const apiKey = config.geminiApiKey?.trim();
  if (apiKey) {
    const modelsToTry = resolveGeminiModelOrder(config.geminiModel);

    for (const m of modelsToTry) {
      const controller = new AbortController();
      const timeoutHandle = setTimeout(() => controller.abort(), timeoutMs);
      try {
        const url = `https://generativelanguage.googleapis.com/v1beta/${m}:generateContent`;
        const response = await fetch(url, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': apiKey,
          },
          signal: controller.signal,
          body: JSON.stringify({
            contents: [{ parts: [{ text: safePrompt }] }],
            generationConfig: {
              temperature: 0.2,
              responseMimeType: 'application/json',
            },
          }),
        });

        if (response.ok) {
          const data = await response.json().catch(() => null);
          const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
          const result = formatResult(parseAiJsonResponse(rawText));
          if (result) {
            return {
              item: result,
              modelUsed: m,
              rateLimited: false,
            };
          }
          lastError = `Hasil Gemini (${m}) tidak lolos verifikasi angka/struktur`;
          console.warn(
            `Verifikasi hasil Gemini (${m}) untuk ${grafikKey} tidak sesuai, mencoba model fallback lain`
          );
        } else {
          if (response.status === 429 || response.status === 503) {
            hitRateLimit = true;
          }
          lastError = sanitizeAiErrorMessage(`Gemini API (${m}) status ${response.status}`);
          console.warn(`Gemini API (${m}) returned status ${response.status} untuk ${grafikKey}`);
        }
      } catch (err: any) {
        const isAbort = err?.name === 'AbortError';
        if (isAbort) hitRateLimit = true;
        lastError = isAbort
          ? `Batas waktu ${timeoutMs / 1000}d terlewati pada ${m}`
          : sanitizeAiErrorMessage(err?.message, `Gagal menghubungi Gemini API (${m})`);
        console.error(`Error memanggil Gemini API (${m}) untuk ${grafikKey}:`, lastError);
      } finally {
        clearTimeout(timeoutHandle);
      }
    }
  }

  return {
    item: null,
    modelUsed: null,
    rateLimited: hitRateLimit,
    errorMessage: lastError,
  };
}

/**
 * Menjalankan generasi pembahasan beserta metadata eksekusi (modelUsed & rateLimited)
 * untuk mendukung retry backoff pada queue worker.
 */
export async function buatPembahasanGrafikWithMeta(
  grafikKey: string,
  rekap?: RekapGrafikData,
  kesimpulanCtx?: KesimpulanContext,
  konfirmasiSummary?: string
): Promise<AiExecutionMeta> {
  const config: AiProviderConfig = {
    geminiApiKey: process.env.GEMINI_API_KEY,
    geminiModel: process.env.GEMINI_MODEL || DEFAULT_GEMINI_MODEL,
  };

  if (!config.geminiApiKey || config.geminiApiKey.trim() === '') {
    return {
      item: generatePembahasanTemplate(grafikKey, rekap, kesimpulanCtx),
      modelUsed: null,
      rateLimited: false,
      errorMessage: 'GEMINI_API_KEY kosong, memakai templat KP-05',
    };
  }

  // Khusus Slide Kesimpulan dan Rekomendasi (memakai ringkasan data aktual)
  if (grafikKey === 'kesimpulan') {
    const ringkasanTeks = kesimpulanCtx?.rekapMap
      ? Object.values(kesimpulanCtx.rekapMap)
          .map(
            (g) =>
              `- ${g.judul}\n  ${g.labelA} (N=${g.totalA}): [0: ${g.dataA[0]}, 1-25: ${g.dataA[1]}, 26-50: ${g.dataA[2]}, 51-75: ${g.dataA[3]}, 76-100: ${g.dataA[4]}]\n  ${g.labelB} (N=${g.totalB}): [0: ${g.dataB[0]}, 1-25: ${g.dataB[1]}, 26-50: ${g.dataB[2]}, 51-75: ${g.dataB[3]}, 76-100: ${g.dataB[4]}]`
          )
          .join('\n')
      : 'Ringkasan data terlampir pada database aktif.';

    const totalPesertaLabel =
      typeof kesimpulanCtx?.totalPeserta === 'number' && kesimpulanCtx.totalPeserta > 0
        ? ` — wajib cantumkan angka total ${kesimpulanCtx.totalPeserta} peserta`
        : '';

    const selisihContextBlock = kesimpulanCtx?.extraSelisihSummary
      ? `\nPola Selisih Survei (L) vs Wawancara (M) (Agregat Anonim):\n${kesimpulanCtx.extraSelisihSummary}\n`
      : '';

    const surveyContextBlock = kesimpulanCtx?.extraSurveySummary
      ? `\nRingkasan Hasil Survei Keseluruhan (Alumni vs Atasan):\n${kesimpulanCtx.extraSurveySummary}\n`
      : '';

    const konfirmasiContextBlock = kesimpulanCtx?.extraKonfirmasiSummary
      ? `\nRekapitulasi Status Konfirmasi Wawancara 5 Kriteria (Data Aktual Database):\n${kesimpulanCtx.extraKonfirmasiSummary}\n`
      : '';

    const evidenceContextBlock = kesimpulanCtx?.extraEvidenceSummary
      ? `\nRekapitulasi Kelengkapan Dokumen Evidence Peserta (Agregat Anonim):\n${kesimpulanCtx.extraEvidenceSummary}\n`
      : '';

    const temaTerbukaBlock = kesimpulanCtx?.extraTemaTerbukaSummary
      ? `\nTema Dominan Jawaban Terbuka & Catatan Evaluator (Terverifikasi Anonim):\n${kesimpulanCtx.extraTemaTerbukaSummary}\n`
      : '';

    const promptKesimpulan = `Anda adalah analis evaluasi pasca pelatihan di BPSDM Provinsi Jawa Barat.
Berikut adalah data rekapitulasi agregat anonim dari ${kesimpulanCtx?.totalPeserta ?? 'seluruh'} peserta terdaftar:
${ringkasanTeks}${selisihContextBlock}${surveyContextBlock}${konfirmasiContextBlock}${evidenceContextBlock}${temaTerbukaBlock}

ATURAN WAJIB:
- Seluruh angka yang disebut WAJIB persis sama dengan data di atas (jangan mengarang angka di luar data dan jangan menyebut nama/NIP).
- Bila jumlah responden survei (N) berbeda dengan jumlah peserta berpasangan lengkap, bedakan dengan jelas rata-rata survei seluruh peserta dan rata-rata survei pada peserta berpasangan lengkap sehingga perhitungan selisih (M − L) konsisten secara aritmetika.
- DILARANG membuat janji hasil pasti (jangan pakai frasa "pasti meningkat", "dijamin berhasil", "dipastikan optimal", "menjamin kenaikan", atau "tercapai 100%"). Gunakan bahasa rekomendasi kebijakan yang realistis dan berbasis bukti.

Susunlah narasi resmi Slide 6 (Kesimpulan & Rekomendasi):
- "poin1": Paragraf kesimpulan umum tentang capaian implementasi aksi perubahan peserta berdasarkan distribusi grafik survei, wawancara, dan kelengkapan unggah dokumen evidence aktual${totalPesertaLabel}.
- "poin2": Paragraf analisis kesenjangan antara Survei (L) dan Wawancara (M) (merujuk jumlah selisih besar, skor wawancara rendah/kosong, dinamika mutasi, serta status konfirmasi wawancara aktual).
- "poin3": Rekomendasi tindak lanjut 1 yang konkret bagi kelompok prioritas (peserta dengan selisih L vs M tinggi, skor wawancara < 51, belum mengunggah evidence, atau status konfirmasi belum tuntas), tanpa nomor di awal kalimat.
- "poin4": Dua rekomendasi tindak lanjut tambahan yang dipisahkan tepat oleh satu baris baru (\\n) tanpa nomor urut di awal kalimat:
  Baris 1: Rekomendasi penanganan kendala dominan lapangan (merujuk tema kendala/catatan wawancara bila tersedia).
  Baris 2: Rekomendasi penguatan keberlanjutan, pendampingan pasca-mutasi, atau replikasi bagi kelompok capaian optimal (76–100%).
- "catatanKonfirmasi": 1 kalimat bahasa Indonesia yang natural dan mudah dimengerti merangkum status konfirmasi wawancara aktual (jumlah YA, TIDAK, dan Belum Konfirmasi dari total peserta, tanpa perhitungan persentase).
- "ringkasanKonteks": 1–2 kalimat bahasa Indonesia sehari-hari yang mudah dipahami pembaca awam menjelaskan dasar penyusunan rekomendasi (bandingkan rata-rata survei mandiri dan hasil wawancara, sebutkan jumlah peserta yang berbeda jauh, jumlah skor wawancara di bawah 51, kelengkapan unggah dokumen bukti, serta jumlah tema kendala/catatan evaluator yang dipakai). DILARANG memakai kode teknis seperti "L", "M", "L > M", "M - L", atau "Batch 2".

Format balasan wajib JSON:
{
  "poin1": "...",
  "poin2": "...",
  "poin3": "...",
  "poin4": "...",
  "catatanKonfirmasi": "...",
  "ringkasanKonteks": "..."
}`;

    const aiAttempt = await requestAiPembahasan(
      promptKesimpulan,
      'kesimpulan',
      'Kesimpulan dan Rekomendasi',
      config,
      (teksLengkap) => verifikasiKesimpulanAI(teksLengkap, kesimpulanCtx),
      {
        validateCatatanKonfirmasi: (text) =>
          verifikasiCatatanKonfirmasiAI(text, kesimpulanCtx?.extraKonfirmasiSummary),
        validateRingkasanKonteks: (text) =>
          verifikasiRingkasanKonteksAI(text, kesimpulanCtx),
      }
    );
    return {
      item: aiAttempt.item || generatePembahasanTemplate('kesimpulan', undefined, kesimpulanCtx),
      modelUsed: aiAttempt.modelUsed,
      rateLimited: aiAttempt.rateLimited,
      errorMessage: aiAttempt.errorMessage,
    };
  }

  // Untuk Grafik 1 s.d. 5
  if (!rekap) {
    return {
      item: generatePembahasanTemplate(grafikKey),
      modelUsed: null,
      rateLimited: false,
      errorMessage: 'Data rekap grafik tidak ditemukan',
    };
  }

  const konfirmasiBlock = konfirmasiSummary
    ? `\nCatatan Data Status Konfirmasi Wawancara Terkait (Data Aktual Database):\n${konfirmasiSummary}\n(Jangan mengarang angka di luar data di atas.)\n`
    : '';

  const hasVeryLow = (rekap.dataA[1] ?? 0) > 0 || (rekap.dataB[1] ?? 0) > 0;
  const poin4Rule = `Poin 4: Rentang Rendah (26-50) — wajib sebutkan angka eksplisit ${rekap.dataA[2]} (${rekap.labelA}) dan ${rekap.dataB[2]} (${rekap.labelB})${
    hasVeryLow
      ? `, serta wajib sebutkan pula rentang 1-25 dengan angka eksplisit ${rekap.dataA[1]} (${rekap.labelA}) dan ${rekap.dataB[1]} (${rekap.labelB})`
      : ''
  }. Hindari frasa kualitatif yang tidak sesuai proporsi (misalnya jangan menyebut "sangat minim" jika ada 5 peserta atau lebih pada rentang rendah).`;

  const promptGrafik = `Anda adalah analis evaluasi pasca pelatihan di BPSDM Provinsi Jawa Barat.
Tugas Anda adalah menulis narasi Pembahasan 4 poin gaya slide ekspose resmi untuk grafik berikut:

Judul: "${rekap.judul}"
Data ${rekap.labelA}: [Rentang 0: ${rekap.dataA[0]}, Rentang 1-25: ${rekap.dataA[1]}, Rentang 26-50: ${rekap.dataA[2]}, Rentang 51-75: ${rekap.dataA[3]}, Rentang 76-100: ${rekap.dataA[4]}]
Data ${rekap.labelB}: [Rentang 0: ${rekap.dataB[0]}, Rentang 1-25: ${rekap.dataB[1]}, Rentang 26-50: ${rekap.dataB[2]}, Rentang 51-75: ${rekap.dataB[3]}, Rentang 76-100: ${rekap.dataB[4]}]
${konfirmasiBlock}
Wajib susun tepat 4 poin ringkas (maksimal 2 kalimat per poin), berurutan, dan akurat:
Poin 1: Konsentrasi penilaian secara umum.
Poin 2: Rentang Optimal (76-100) — wajib sebutkan angka ${rekap.dataA[4]} dan ${rekap.dataB[4]}.
Poin 3: Rentang Dominan (51-75) — wajib sebutkan angka ${rekap.dataA[3]} dan ${rekap.dataB[3]}.
${poin4Rule}${
    konfirmasiSummary
      ? '\nPENTING: JANGAN mengulang rincian status konfirmasi wawancara (YA/TIDAK/Belum Konfirmasi) di dalam poin1–poin4 karena status konfirmasi ditampilkan pada kotak terpisah.\nTambahkan field "catatanKonfirmasi": 1 kalimat bahasa Indonesia yang natural dan mudah dimengerti merangkum angka aktual YA, TIDAK, dan Belum Konfirmasi dari data konfirmasi di atas (tanpa perhitungan persentase dan tanpa mengarang angka).'
      : ''
  }

Format balasan wajib JSON:
{
  "poin1": "...",
  "poin2": "...",
  "poin3": "...",
  "poin4": "..."${konfirmasiSummary ? ',\n  "catatanKonfirmasi": "..."' : ''}
}`;

  const konfirmasiTotalMatch = konfirmasiSummary
    ? /Total\s+(\d+)\s+peserta/i.exec(konfirmasiSummary)
    : null;
  const maxAllowedForGrafik = Math.max(
    rekap.totalA ?? 0,
    rekap.totalB ?? 0,
    konfirmasiTotalMatch ? Number(konfirmasiTotalMatch[1]) : 0
  );

  const aiAttempt = await requestAiPembahasan(
    promptGrafik,
    grafikKey,
    rekap.judul,
    config,
    (teksLengkap) => verifikasiHasilAI(teksLengkap, rekap, maxAllowedForGrafik),
    konfirmasiSummary
      ? {
          validateCatatanKonfirmasi: (text) =>
            verifikasiCatatanKonfirmasiAI(text, konfirmasiSummary),
        }
      : undefined
  );
  return {
    item: aiAttempt.item || generatePembahasanTemplate(grafikKey, rekap),
    modelUsed: aiAttempt.modelUsed,
    rateLimited: aiAttempt.rateLimited,
    errorMessage: aiAttempt.errorMessage,
  };
}

/**
 * GENERATOR PEMBAHASAN AI / FALLBACK TEMPLATE
 * Menggunakan Google Gemini API (GEMINI_API_KEY, default model deep-research-preview-04-2026)
 * dengan fallback internal sesama model Gemini bila terkena batas kuota.
 * Jika tidak ada kunci API atau verifikasi gagal, otomatis menggunakan templat resmi (KP-05).
 */
export async function buatPembahasanGrafik(
  grafikKey: string,
  rekap?: RekapGrafikData,
  kesimpulanCtx?: KesimpulanContext,
  konfirmasiSummary?: string
): Promise<PembahasanItem> {
  const { item } = await buatPembahasanGrafikWithMeta(
    grafikKey,
    rekap,
    kesimpulanCtx,
    konfirmasiSummary
  );
  return item;
}
