export interface WorkflowStepDef {
  step: number;
  label: string;
  shortLabel: string;
  hint: string;
  path: string;
  exact?: boolean;
}

export const ADMIN_KEGIATAN_STEPS: WorkflowStepDef[] = [
  {
    step: 1,
    label: 'Ringkasan',
    shortLabel: 'Ringkasan kegiatan',
    hint: 'Ringkasan capaian evaluasi, panduan alur 4 tahap, daftar nilai yang belum lengkap, serta selisih impor.',
    path: '',
    exact: true,
  },
  {
    step: 2,
    label: 'Rekapitulasi Keberlanjutan',
    shortLabel: 'Rekapitulasi keberlanjutan',
    hint: 'Tinjau rekapitulasi konfirmasi keberlanjutan (YA / TIDAK / Belum dikonfirmasi) dan sebaran persentase 5 kriteria.',
    path: '/rekapitulasi-keberlanjutan',
  },
  {
    step: 3,
    label: 'Hasil Survei',
    shortLabel: 'Hasil survei keseluruhan',
    hint: 'Tinjau rekapitulasi survei Alumni dan Atasan per dimensi dan indikator pertanyaan.',
    path: '/hasil-survei',
  },
  {
    step: 4,
    label: 'Pantau Wawancara',
    shortLabel: 'Pantau wawancara',
    hint: 'Pantau progres unggahan Proper, kelengkapan nilai tiap tim, isi form penilaian 5 kriteria, unduh PDF peserta, dan kelola tautan meeting.',
    path: '/pantau-wawancara',
  },
  {
    step: 5,
    label: 'Slide Ekspose',
    shortLabel: 'Ekspose data',
    hint: 'Susun pembahasan AI, tinjau grafik paparan, dan unduh presentasi PowerPoint (PPTX) resmi.',
    path: '/ekspose',
  },
  {
    step: 6,
    label: 'Pembagian Tim',
    shortLabel: 'Tim wawancara',
    hint: 'Bagi peserta ke tim evaluator, acak otomatis, atau tautkan akun evaluator & tautan meeting.',
    path: '/pembagian-tim',
  },
  {
    step: 7,
    label: 'Input Data',
    shortLabel: 'Impor olah data',
    hint: 'Impor file Excel Olah Data Survei dan Form Penilaian Wawancara sebagai data dasar kegiatan.',
    path: '/input-data',
  },
  {
    step: 8,
    label: 'Perbandingan',
    shortLabel: 'Perbandingan',
    hint: 'Bandingkan skor rata-rata Survei (L) terhadap Wawancara (M) dan selisih per peserta.',
    path: '/perbandingan',
  },
];

export const EVALUATOR_KEGIATAN_STEPS: WorkflowStepDef[] = [
  {
    step: 1,
    label: 'Rekapitulasi Keberlanjutan',
    shortLabel: 'Rekapitulasi keberlanjutan',
    hint: 'Ringkasan konfirmasi keberlanjutan (YA / TIDAK / Belum dikonfirmasi) dan sebaran nilai peserta yang ditugaskan ke tim Anda.',
    path: '/rekapitulasi-keberlanjutan',
  },
  {
    step: 2,
    label: 'Hasil Survei Tim',
    shortLabel: 'Hasil survei tim',
    hint: 'Statistik 3 indikator survei, grafik capaian, dan status pengisian alumni serta atasan khusus peserta tim Anda.',
    path: '/hasil-survei',
  },
  {
    step: 3,
    label: 'Pantau Wawancara',
    shortLabel: 'Pantau wawancara',
    hint: 'Pantau progres wawancara, periksa dokumen Proper, isi penilaian 5 kriteria, tandai selesai, dan unduh PDF peserta tim Anda.',
    path: '/pantau-wawancara',
  },
  {
    step: 4,
    label: 'Ekspose Data',
    shortLabel: 'Ekspose data',
    hint: 'Tabel 13 kolom perbandingan hasil survei dan hasil wawancara khusus peserta yang ditugaskan kepada tim Anda.',
    path: '/ekspose',
  },
];

export function getKegiatanWorkflowSteps(
  kegiatanId: string,
  role: 'SUPER_ADMIN' | 'EVALUATOR'
): Array<WorkflowStepDef & { href: string }> {
  const base = `/kegiatan/${kegiatanId}`;
  const defs = role === 'SUPER_ADMIN' ? ADMIN_KEGIATAN_STEPS : EVALUATOR_KEGIATAN_STEPS;
  return defs.map((item) => ({
    ...item,
    href: `${base}${item.path}`,
  }));
}
