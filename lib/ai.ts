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
  rataWawancaraM: number | null;
  rataSurveiPasangan: number | null;
  rataWawancaraPasangan: number | null;
  rataSelisih: number | null; // M - L
  surveiJauhLebihTinggi: number; // L - M > 15
  wawancaraJauhLebihTinggi: number; // M - L > 15
  selaras: number; // |M - L| <= 15
  skorWawancaraRendah: number; // M < 51
  wawancaraKosong: number;
}

export interface EvidenceAgregatSummary {
  totalPeserta: number;
  jumlahSimulasi: number;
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

// Seri dan rentang diikat ke indeks rekap oleh aplikasi.
export function faktaGrafik(g: RekapGrafikData) {
  const [a, b] = /menengah/i.test(g.labelA)
    ? ['jangka menengah', 'jangka panjang'] : ['survei', 'wawancara'];
  const baris = (i: number, label: string) =>
    `${label} — ${a} ${g.dataA[i]} peserta, ${b} ${g.dataB[i]} peserta.`;
  const tambahan = [1, 0].filter(i => g.dataA[i] || g.dataB[i])
    .map(i => baris(i, i ? '1–25' : '0'));
  return {
    poin2: baris(4, 'Rentang optimal (76–100)'),
    poin3: baris(3, 'Rentang “Dominan” (51–75)'),
    poin4: [baris(2, 'Rentang rendah (26–50)'), ...tambahan].join(' '),
  };
}

export function generatePembahasanTemplate(
  grafikKey: string,
  rekap?: RekapGrafikData,
  kesimpulanCtx?: KesimpulanContext
): PembahasanItem {
  const angka = (n: number | null) => n === null ? '—' : n.toFixed(2).replace('.', ',');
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
    case 'grafik2':
    case 'grafik3':
    case 'grafik4':
    case 'grafik5': {
      if (!rekap) throw new Error('Rekap belum tersedia');
      const puncak = (d: number[]) => {
        const max = Math.max(...d);
        return max ? ['0', '1–25', '26–50', '51–75', '76–100'].filter((_, i) => d[i] === max).join(' dan ') : 'belum ada nilai';
      };
      poin1 = `Konsentrasi penilaian berdasarkan frekuensi tertinggi untuk ${rekap.labelA.toLowerCase()} pada ${puncak(rekap.dataA)} dan ${rekap.labelB.toLowerCase()} pada ${puncak(rekap.dataB)}.`;
      ({ poin2, poin3, poin4 } = faktaGrafik(rekap));
      break;
    }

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
            ? ` Dokumen tanpa penanda simulasi ${ev.sudahUnggah}, simulasi ${ev.jumlahSimulasi}, tanpa dokumen ${ev.belumUnggah}.`
            : '';

        poin1 = g5
          ? `Dari ${total} peserta terdaftar, capaian keseluruhan rentang optimal (76–100%) tercatat sebanyak ${optWaw} peserta pada penilaian wawancara dan ${optSurvei} peserta pada hasil survei.${evSuffix}`
          : `Evaluasi pasca pelatihan telah mencakup ${total} peserta terdaftar berdasarkan data survei dan wawancara yang tersimpan di sistem.${evSuffix}`;

        if (sel) {
          poin2 = sel.totalBerpasangan
            ? `Pada ${sel.totalBerpasangan} pasangan, rata-rata survei ${angka(sel.rataSurveiPasangan)}, wawancara ${angka(sel.rataWawancaraPasangan)}, dan selisih wawancara dikurangi survei ${angka(sel.rataSelisih)} poin. Sebanyak ${sel.selaras} pasangan berada dalam batas ±15 poin yang digunakan aplikasi.`
            : 'Belum ada peserta dengan nilai survei dan wawancara lengkap untuk dibandingkan.';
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

        const rek3 = !optWaw ? 'Tinjau kembali hambatan capaian bersama evaluator dan alumni.' : `Dokumentasikan praktik baik dari ${optWaw} peserta berkinerja optimal (rentang 76–100%) sebagai bahan pembelajaran dan referensi replikasi bagi angkatan pelatihan berikutnya.`;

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
 * Poin faktual harus sama dengan kalimat dari rekap, termasuk seri dan rentang.
 * Poin interpretasi AI tidak boleh menambahkan angka atau status.
 */
export function verifikasiHasilAI(teks: string, rekap: RekapGrafikData, maxAllowedTotal?: number): boolean {
  if (!teks || typeof teks !== 'string' || PII_LEAK_RE.test(teks) || OVERPROMISE_RE.test(teks)) return false;
  if (/lorem ipsum|placeholder|\bTODO\b|\bN\/A\b/i.test(teks)) return false;
  for (const [d, total] of [[rekap.dataA, rekap.totalA], [rekap.dataB, rekap.totalB]] as const) {
    if (d.length !== 5 || d.some(n => !Number.isInteger(n) || n < 0) ||
        d.reduce((sum, n) => sum + n, 0) !== total || total > (maxAllowedTotal ?? Infinity)) return false;
  }
  const p = teks.split(/\r?\n/).map(line => line.replace(/^•\s*/, '').trim());
  const f = faktaGrafik(rekap);
  return p.length === 4 && p[0].length >= 10 && p[0].length <= 220 &&
    !/\d|konfirmasi|persen/i.test(p[0]) && p[1] === f.poin2 && p[2] === f.poin3 && p[3] === f.poin4;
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
  fakta?: Partial<Pick<PembahasanItem, 'poin1' | 'poin2' | 'poin3' | 'poin4'>>
): Promise<RawAiAttemptResult> {
  const safePrompt = sanitizeAiPromptText(prompt);
  const timeoutMs =
    grafikKey === 'kesimpulan'
      ? GEMINI_KESIMPULAN_TIMEOUT_MS
      : GEMINI_REQUEST_TIMEOUT_MS;

  const formatResult = (parsed: any): PembahasanItem | null => {
    // Data rekap selalu mengalahkan properti tambahan dari model.
    parsed = { ...parsed, ...fakta };
    if (grafikKey === 'kesimpulan' && /\d|persen/i.test([parsed.poin3, parsed.poin4].join(' '))) return null;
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

    const catatanKonfirmasi = null;
    const ringkasanKonteks = null;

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

  if (rekap && !rekap.totalA && !rekap.totalB) {
    return { item: generatePembahasanTemplate(grafikKey, rekap), modelUsed:null, rateLimited:false };
  }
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

    const selisihContextBlock = kesimpulanCtx?.extraSelisihSummary
      ? `\nPola Selisih Survei (L) vs Wawancara (M) (Agregat Anonim):\n${kesimpulanCtx.extraSelisihSummary}\n`
      : '';

    const surveyContextBlock = kesimpulanCtx?.extraSurveySummary
      ? `\nRingkasan Hasil Survei Keseluruhan (Alumni vs Atasan):\n${kesimpulanCtx.extraSurveySummary}\n`
      : '';

    const evidenceContextBlock = kesimpulanCtx?.extraEvidenceSummary
      ? `\nRekapitulasi Kelengkapan Dokumen Evidence Peserta (Agregat Anonim):\n${kesimpulanCtx.extraEvidenceSummary}\n`
      : '';

    const temaTerbukaBlock = kesimpulanCtx?.extraTemaTerbukaSummary
      ? `\nTema Dominan Jawaban Terbuka & Catatan Evaluator (Terverifikasi Anonim):\n${kesimpulanCtx.extraTemaTerbukaSummary}\n`
      : '';

    const promptKesimpulan = `Anda adalah analis evaluasi pasca pelatihan di BPSDM Provinsi Jawa Barat.
Berikut adalah data rekapitulasi agregat anonim dari ${kesimpulanCtx?.totalPeserta ?? 'seluruh'} peserta terdaftar:
${ringkasanTeks}${selisihContextBlock}${surveyContextBlock}${evidenceContextBlock}${temaTerbukaBlock}

ATURAN WAJIB:
- Seluruh angka yang disebut WAJIB persis sama dengan data di atas (jangan mengarang angka di luar data dan jangan menyebut nama/NIP).
- DILARANG membuat janji hasil pasti (jangan pakai frasa "pasti meningkat", "dijamin berhasil", "dipastikan optimal", "menjamin kenaikan", atau "tercapai 100%"). Gunakan bahasa rekomendasi kebijakan yang realistis dan berbasis bukti.

Susun rekomendasi singkat dan spesifik berdasarkan data yang tersedia. Hindari klaim angka, persentase, identitas atau status konfirmasi. Jangan menduga penyebab perbedaan nilai.
Jawab hanya JSON {"poin3":"Satu langkah verifikasi untuk kelompok prioritas","poin4":"Satu langkah pendampingan\\nSatu langkah tindak lanjut"}. Setiap langkah maksimal 150 karakter.`;
    const fakta = generatePembahasanTemplate('kesimpulan', undefined, kesimpulanCtx);
    const aiAttempt = await requestAiPembahasan(
      promptKesimpulan, 'kesimpulan', fakta.judul, config,
      teks => verifikasiKesimpulanAI(teks, kesimpulanCtx),
      { poin1: fakta.poin1, poin2: fakta.poin2 }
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

  const promptGrafik = `Tuliskan satu kalimat singkat berbahasa Indonesia tentang konsentrasi penilaian pada grafik "${rekap.judul}".
Rentang berurutan adalah 0, 1–25, 26–50, 51–75, 76–100.
${rekap.labelA} = ${JSON.stringify(rekap.dataA)}
${rekap.labelB} = ${JSON.stringify(rekap.dataB)}
Hanya interpretasi kualitatif, tanpa angka, persentase, dugaan penyebab atau status konfirmasi. Maksimal 200 karakter. Balas JSON {"poin1":"..."}. Poin faktual disusun oleh sistem.`;
  const aiAttempt = await requestAiPembahasan(
    promptGrafik, grafikKey, rekap.judul, config,
    teks => verifikasiHasilAI(teks, rekap), faktaGrafik(rekap)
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
 * Menggunakan Google Gemini API (GEMINI_API_KEY, model sesuai konfigurasi)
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
