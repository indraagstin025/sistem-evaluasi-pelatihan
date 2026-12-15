import { createHash } from 'node:crypto';
import { prisma } from './prisma';
import { generatePembahasanTemplate, type PembahasanItem, type KesimpulanContext, type RekapGrafikData } from './ai';
import { buildKesimpulanContext, getKonfirmasiWawancaraMap, getRekapGrafikMap,
  PEMBAHASAN_KEYS, type KonfirmasiWawancaraMap } from './pembahasan-server';
import { buildKonfirmasiNarasi } from './ekspose-config';
import { EKSPOSE_SLIDE_KRITERIA_MAP } from './wawancara-kriteria';

// Versi mencakup masukan yang relevan untuk slide, tanpa identitas peserta.
export function versiRekap(key: string, grafik: RekapGrafikData | undefined,
  konfirmasi: KonfirmasiWawancaraMap, konteks?: KesimpulanContext) {
  const keys = EKSPOSE_SLIDE_KRITERIA_MAP[key as keyof typeof EKSPOSE_SLIDE_KRITERIA_MAP];
  const input = [1, key, grafik, keys.map(k => konfirmasi[k]), konteks];
  return createHash('sha256').update(JSON.stringify(input)).digest('hex');
}

type ItemAktif = PembahasanItem & { versiRekap: string; perluTinjau: boolean; teksSebelumnya?: string };

export async function bacaRekapAktif(kegiatanId: string) {
  const [rekapMap, konfirmasiMap, saved] = await Promise.all([
    getRekapGrafikMap(kegiatanId), getKonfirmasiWawancaraMap(kegiatanId),
    prisma.pembahasan.findMany({ where: { kegiatanId } }),
  ]);
  const context = await buildKesimpulanContext(kegiatanId, { rekapMap, konfirmasiMap });
  const data: Record<string, ItemAktif> = {};
  for (const key of PEMBAHASAN_KEYS) {
    const grafik = key === 'kesimpulan' ? undefined : rekapMap[key];
    const ctx = key === 'kesimpulan' ? context : undefined;
    const versi = versiRekap(key, grafik, konfirmasiMap, ctx);
    const old = saved.find(row => row.grafikKey === key);
    const authored = old?.sumber === 'ai' || old?.sumber === 'manual';
    const perluTinjau = authored && old.versiRekap !== versi;
    // Jangan mengubah suntingan admin saat membaca. Tampilkan templat terkini jika versi lama.
    const item = authored && !perluTinjau
      ? { ...old, sumber: old.sumber as 'ai' | 'manual' }
      : generatePembahasanTemplate(key, grafik, ctx);
    data[key] = {
      ...item, versiRekap: versi, perluTinjau,
      teksSebelumnya: perluTinjau ? old?.teksLengkap : undefined,
      catatanKonfirmasi: buildKonfirmasiNarasi(konfirmasiMap, key).join(' '),
      ringkasanKonteks: null,
    };
  }
  return { data, rekapMap, konfirmasiMap, context };
}

export const PESAN_TINJAU = 'Data berubah atau pembahasan lama belum memiliki versi rekap. Tinjau dan simpan templat terbaru atau buat ulang slide yang ditandai sebelum mengekspor.';
