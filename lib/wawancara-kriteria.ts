/**
 * lib/wawancara-kriteria.ts
 * Definisi resmi 5 kriteria wawancara evaluasi pasca pelatihan (Form Penilaian BPSDM Jabar)
 * lengkap beserta bobot dan keterangan rentang nilai spesifik per kriteria.
 */

export type KriteriaWawancaraKey =
  | 'menengah'
  | 'jangkaPanjang'
  | 'seluruhTujuan'
  | 'manfaat'
  | 'komunikasi';

export interface KriteriaWawancaraMeta {
  no: number;
  key: KriteriaWawancaraKey;
  bobot: number;
  judul: string;
  petunjukPertanyaan: string;
  masukRataM: boolean;
  keteranganRentang: Array<{
    rentang: string;
    arti: string;
  }>;
}

export const WAWANCARA_KRITERIA: KriteriaWawancaraMeta[] = [
  {
    no: 1,
    key: 'menengah',
    bobot: 20,
    judul: 'Target Jangka Menengah',
    petunjukPertanyaan:
      'Apakah target jangka menengah peserta tercapai? Nilai berdasarkan bukti dari dokumen Proper (laporan Proyek Perubahan peserta) dan konfirmasi peserta.',
    masukRataM: false,
    keteranganRentang: [
      { rentang: 'Nilai <= 60', arti: 'Tidak ada target jangka menengah yang tercapai' },
      { rentang: 'Nilai 61-79', arti: 'Sebagian kecil target jangka menengah tercapai' },
      { rentang: 'Nilai 80-89', arti: 'Sebagian besar target jangka menengah tercapai' },
      { rentang: 'Nilai 90-100', arti: 'Seluruh target jangka menengah tercapai' },
    ],
  },
  {
    no: 2,
    key: 'jangkaPanjang',
    bobot: 20,
    judul: 'Target Jangka Panjang',
    petunjukPertanyaan:
      'Apakah target jangka panjang peserta tercapai? Nilai berdasarkan bukti dari dokumen Proper dan konfirmasi peserta.',
    masukRataM: true,
    keteranganRentang: [
      { rentang: 'Nilai <= 60', arti: 'Tidak ada target jangka panjang yang tercapai' },
      { rentang: 'Nilai 61-79', arti: 'Sebagian kecil target jangka panjang tercapai' },
      { rentang: 'Nilai 80-89', arti: 'Sebagian besar target jangka panjang tercapai' },
      { rentang: 'Nilai 90-100', arti: 'Seluruh target jangka panjang tercapai' },
    ],
  },
  {
    no: 3,
    key: 'seluruhTujuan',
    bobot: 20,
    judul: 'Ketercapaian Tujuan',
    petunjukPertanyaan:
      'Seberapa besar tujuan Aksi Perubahan tercapai? Semakin besar yang tercapai, semakin efektif Aksi Perubahan tersebut.',
    masukRataM: true,
    keteranganRentang: [
      { rentang: 'Nilai <= 60', arti: 'Tujuan Aksi Perubahan tidak tercapai, kurang efektif' },
      {
        rentang: 'Nilai 61-79',
        arti: 'Sebagian kecil tujuan Aksi Perubahan tercapai, kurang efektif',
      },
      {
        rentang: 'Nilai 80-89',
        arti: 'Sebagian besar tujuan Aksi Perubahan tercapai, cukup efektif',
      },
      { rentang: 'Nilai 90-100', arti: 'Seluruh tujuan Aksi Perubahan tercapai, efektif' },
    ],
  },
  {
    no: 4,
    key: 'manfaat',
    bobot: 30,
    judul: 'Manfaat Aksi Perubahan',
    petunjukPertanyaan:
      'Sejauh mana manfaat Aksi Perubahan dirasakan oleh unit kerja, perangkat daerah (dinas/badan pemerintah daerah), atau masyarakat yang dilayani?',
    masukRataM: true,
    keteranganRentang: [
      { rentang: 'Nilai <= 60', arti: 'Manfaat hanya dirasakan unit kerja' },
      { rentang: 'Nilai 61-79', arti: 'Manfaat dirasakan Perangkat Daerah' },
      {
        rentang: 'Nilai 80-89',
        arti: 'Manfaat dirasakan beberapa Perangkat Daerah / sebagian kecil masyarakat',
      },
      {
        rentang: 'Nilai 90-100',
        arti: 'Manfaat dirasakan sebagian besar Perangkat Daerah / sebagian besar masyarakat',
      },
    ],
  },
  {
    no: 5,
    key: 'komunikasi',
    bobot: 10,
    judul: 'Teknik Komunikasi',
    petunjukPertanyaan:
      'Kejelasan, ketepatan, dan kelengkapan informasi yang disampaikan peserta saat wawancara.',
    masukRataM: false,
    keteranganRentang: [
      { rentang: 'Nilai <= 60', arti: 'Informasi yang diberikan kurang tepat / kurang lengkap' },
      { rentang: 'Nilai 61-79', arti: 'Informasi yang diberikan cukup tepat / kurang lengkap' },
      { rentang: 'Nilai 80-89', arti: 'Informasi yang diberikan tepat / lengkap' },
      { rentang: 'Nilai 90-100', arti: 'Informasi yang diberikan sangat tepat / sangat lengkap' },
    ],
  },
];

export const KRITERIA_LABEL_MAP: Record<string, string> = {
  menengah: 'Target Jangka Menengah (20%)',
  jangkaPanjang: 'Target Jangka Panjang (20%)',
  seluruhTujuan: 'Ketercapaian Tujuan (20%)',
  manfaat: 'Manfaat Aksi Perubahan (30%)',
  komunikasi: 'Teknik Komunikasi (10%)',
};

export type StatusKonfirmasiWawancara = 'BELUM_KONFIRMASI' | 'YA' | 'TIDAK';

export const STATUS_KONFIRMASI_OPTIONS: ReadonlyArray<{
  value: StatusKonfirmasiWawancara;
  label: string;
}> = [
  { value: 'BELUM_KONFIRMASI', label: 'Belum Konfirmasi' },
  { value: 'YA', label: 'YA' },
  { value: 'TIDAK', label: 'TIDAK' },
];

export function normalizeStatusKonfirmasi(raw: unknown): StatusKonfirmasiWawancara {
  const upper = String(raw || '')
    .trim()
    .toUpperCase();
  if (upper === 'YA') return 'YA';
  if (upper === 'TIDAK') return 'TIDAK';
  return 'BELUM_KONFIRMASI';
}

export function formatStatusKonfirmasiLabel(status: StatusKonfirmasiWawancara): string {
  if (status === 'YA') return 'YA';
  if (status === 'TIDAK') return 'TIDAK';
  return 'Belum Konfirmasi';
}

export const EKSPOSE_SLIDE_KRITERIA_MAP: Record<
  'grafik1' | 'grafik2' | 'grafik3' | 'grafik4' | 'grafik5' | 'kesimpulan',
  KriteriaWawancaraKey[]
> = {
  grafik1: ['menengah', 'jangkaPanjang'],
  grafik2: ['jangkaPanjang'],
  grafik3: ['seluruhTujuan'],
  grafik4: ['manfaat'],
  grafik5: ['komunikasi', 'menengah', 'jangkaPanjang', 'seluruhTujuan', 'manfaat'],
  kesimpulan: ['menengah', 'jangkaPanjang', 'seluruhTujuan', 'manfaat', 'komunikasi'],
};
