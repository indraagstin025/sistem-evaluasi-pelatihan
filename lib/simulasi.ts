export function kegiatanDemo(nama?: string | null) {
  return /^\[DEMO\](?:\s|$)/i.test(nama?.trim() || '');
}

export function dokumenSimulasi(nama?: string | null) {
  return /^dummy_/i.test(nama?.trim() || '');
}

export function ringkasDokumen(rows: Array<{
  dokumenNama: string | null; dokumenFileId: string | null;
  jangkaMenengahStatus: string; jangkaPanjangStatus: string;
}>, totalPeserta: number, demo = false) {
  const files = rows.filter(r => r.dokumenFileId);
  const biasa = files.filter(r => !demo && !dokumenSimulasi(r.dokumenNama));
  const jumlahSimulasi = files.length - biasa.length;
  const sudahUnggah = biasa.length;
  const belumUnggah = Math.max(0, totalPeserta - files.length);
  return {
    totalPeserta, jumlahSimulasi, sudahUnggah, belumUnggah,
    menengahSudah: biasa.filter(r => r.jangkaMenengahStatus === 'SUDAH_DILAKSANAKAN').length,
    panjangSudah: biasa.filter(r => r.jangkaPanjangStatus === 'SUDAH_DILAKSANAKAN').length,
    summaryText: `Dari ${totalPeserta} peserta, ${sudahUnggah} memiliki dokumen tanpa penanda simulasi, ${jumlahSimulasi} memiliki dokumen simulasi dan ${belumUnggah} tanpa dokumen. Keaslian dokumen belum diverifikasi.`,
  };
}
