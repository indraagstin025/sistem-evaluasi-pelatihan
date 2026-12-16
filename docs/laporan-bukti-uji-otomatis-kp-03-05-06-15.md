# Laporan Bukti Pengujian Otomatis: KP-03, KP-05, KP-06, dan KP-15

- **Tanggal & Waktu Eksekusi (UTC):** `2026-12-16T03:12:00.803Z` (`2026-12-16 10:12 WIB`)
- **Skrip Uji Otomatis:** [scripts/test-kp-verification.ts](file:///c:/Users/Indra/Documents/Documents/Semester%207/perbandingan-hasil/scripts/test-kp-verification.ts)
- **Bukti Mentah (JSON):** [docs/bukti-uji-otomatis-kp-03-05-06-15.json](file:///c:/Users/Indra/Documents/Documents/Semester%207/perbandingan-hasil/docs/bukti-uji-otomatis-kp-03-05-06-15.json)
- **Perintah Eksekusi:** `npx tsx --env-file=.env scripts/test-kp-verification.ts`
- **Lingkungan Uji:** Basis data Neon PostgreSQL nyata (pada `Kegiatan` uji sementara terisolasi yang dibersihkan penuh setelah selesai), dua berkas Excel asli (`Olah Data` + `Form Penilaian`), dan Google Gemini API langsung.
- **Ringkasan Hasil:** **4/4 PASS, 0 FAIL**

| Kode | Aspek yang Diverifikasi | Status | Durasi | Ringkasan Bukti |
| :---: | :--- | :---: | ---: | :--- |
| **KP-03** | 50 frekuensi keluaran aplikasi berbasis Form Penilaian + pencatatan selisih antarberkas | **PASS** | 5.413 ms | `50/50` sel frekuensi cocok 100% dengan Form Penilaian; `SelisihImport` mencatat tepat `28` selisih pada `8` peserta. |
| **KP-05** | Narasi Grafik 4 (Manfaat Aksi Perubahan) berbasis rekap Form Penilaian via Gemini Live | **PASS** | 9.046 ms | Gemini (`models/gemini-3-flash-preview`) menghasilkan 4 poin (`sumber='ai'`) menyebut ke-4 angka kunci Form Penilaian (`10`, `15`, `19`, `6`) tanpa angka lama ekspose (`13`). |
| **KP-06** | Penerimaan narasi sesuai + penggantian otomatis ke templat cadangan saat 1 angka kunci keliru | **PASS** | 6 ms | Narasi valid diterima (`sumber='ai'`); kesalahan 1 angka kunci (`6 -> 13`, `15 -> 14`, atau klaim `35 > 30` peserta) ditolak `verifikasiHasilAI` dan otomatis diganti templat cadangan (`sumber='template'`). |
| **KP-15** | Ambang 80%, antrean `AiJob`, pembatalan, pembersihan identitas (PII), & pengelompokan tema | **PASS** | 29.470 ms | Ambang 80% (`70%` diblokir HTTP `400`, `80%` diizinkan); antrean 6 job -> deduplikasi `0` duplikat -> 1 diproses `done` -> 5 dibatalkan; PII scrubbing menghapus 100% identitas & `0` kebocoran pada 169 catatan nyata; pengelompokan tema menghasilkan 6 tema terverifikasi (`sumber='ai'`) dari 56 catatan. |

---

## 1. Bukti KP-03: 50 Frekuensi Berbasis Form Penilaian & Pencatatan Selisih Antarberkas

Setelah `executeExcelImport` mengimpor pasangan berkas `Olah Data` dan `Form Penilaian` (`30` peserta), keluaran `getRekapGrafikMap` (sumber data langsung endpoint `GET /api/ekspose`) diverifikasi pada seluruh **50 sel frekuensi** (`5 grafik x 2 seri x 5 rentang`):

| Grafik | Seri | `0` | `1-25` | `26-50` | `51-75` | `76-100` | Total |
| :--- | :--- | ---: | ---: | ---: | ---: | ---: | ---: |
| Grafik 1 | Jangka Menengah (Wawancara) | 0 | 0 | 7 | 11 | 11 | 29 |
| Grafik 1 | Jangka Panjang (Wawancara) | 0 | 0 | 7 | 12 | 10 | 29 |
| Grafik 2 | Survei (Jangka Panjang) | 0 | 0 | 5 | 19 | 6 | 30 |
| Grafik 2 | Wawancara (Jangka Panjang) | 0 | 0 | 7 | 12 | 10 | 29 |
| Grafik 3 | Survei (Seluruh Tujuan) | 0 | 0 | 4 | 20 | 6 | 30 |
| Grafik 3 | Wawancara (Seluruh Tujuan) | 0 | 0 | 7 | 9 | 13 | 29 |
| Grafik 4 | Survei (Manfaat) | 0 | 0 | 1 | 19 | 10 | 30 |
| Grafik 4 | Wawancara (Manfaat) | 0 | 1 | 7 | 6 | 15 | 29 |
| Grafik 5 | Rata-Rata Survei (`L`) | 0 | 0 | 1 | 17 | 12 | 30 |
| Grafik 5 | Rata-Rata Wawancara (`M`) | 0 | 1 | 6 | 15 | 7 | 29 |

**Audit tabel `SelisihImport` di basis data:**
- Tercatat tepat **28 baris selisih** pada **8 peserta**.
- Contoh verifikasi langsung di DB:
  - `Iji Hataji` (Jangka Panjang): `nilaiForm = 95` vs `nilaiEkspose = 100`
  - `Ratna Hariyani` (Jangka Menengah): `nilaiForm = 30` vs `nilaiEkspose = 60`
  - `Riza Juangsah Rahmat` (Manfaat): `nilaiForm = 50` vs `nilaiEkspose = 60`
  - `Supendi` (Manfaat): `nilaiForm = 15` vs `nilaiEkspose = 60`

---

## 2. Bukti KP-05: Uji Narasi Grafik 4 Berbasis Rekap Form Penilaian (Gemini Live)

Pengujian memanggil `buatPembahasanGrafikWithMeta('grafik4', rekapMap.grafik4)` langsung ke Google Gemini API menggunakan rekap Form Penilaian (`Survei: [0, 0, 1, 19, 10]`, `Wawancara: [0, 1, 7, 6, 15]`):

- **Status & Model:** `sumber = "ai"`, `modelUsed = "models/gemini-3-flash-preview"` (terjadi fallback model otomatis setelah model utama mengembalikan HTTP `503`).
- **Hasil Verifikasi Pengaman Angka (`verifikasiHasilAI`):** `true` (seluruh 4 angka kunci `10`, `15`, `19`, `6` hadir; angka lembar ekspose lama `13` tidak muncul).
- **Keluaran Aktual 4 Poin dari Gemini:**
  1. *"Secara umum, penilaian manfaat Aksi Perubahan terkonsentrasi pada kategori tinggi hingga sangat tinggi, yang menunjukkan bahwa program ini memberikan dampak positif yang signifikan bagi organisasi."*
  2. *"Pada rentang optimal (76-100), hasil wawancara menunjukkan persepsi manfaat yang lebih kuat dengan 15 responden, dibandingkan dengan hasil survei yang mencatat sebanyak 10 responden."*
  3. *"Rentang 51-75 menjadi area paling dominan pada data survei dengan frekuensi mencapai 19 responden, sementara pada data wawancara hanya terdapat 6 responden di rentang tersebut."*
  4. *"Penilaian pada rentang rendah (26-50) tercatat sangat minim baik pada survei maupun wawancara, mengindikasikan konsistensi pandangan bahwa Aksi Perubahan memiliki nilai guna di atas rata-rata."*

---

## 3. Bukti KP-06: Penerimaan Narasi Valid & Penggantian Otomatis Saat 1 Angka Kunci Keliru

1. **Verifikasi langsung `verifikasiHasilAI` terhadap rekap Grafik 4 (`10`, `15`, `19`, `6`; maks total `30`):**
   - Narasi valid (memuat `10`, `15`, `19`, `6`): **DITERIMA** (`true`).
   - 1 angka kunci salah (`6` diubah menjadi `13`): **DITOLAK** (`false`).
   - 1 angka kunci salah (`15` diubah menjadi `14`): **DITOLAK** (`false`).
   - Klaim jumlah peserta melebihi total responden (`35 peserta` > `30`): **DITOLAK** (`false`).
2. **Uji pipeline `buatPembahasanGrafikWithMeta` (fault-injection respons Gemini):**
   - Saat respons berisi 4 angka kunci valid: diterima dengan `sumber = "ai"`.
   - Saat respons berisi 1 angka kunci keliru (`6 -> 13`): seluruh percobaan model ditolak (`"Hasil Gemini (...) tidak lolos verifikasi angka/struktur"`), lalu sistem otomatis mengganti dengan templat cadangan resmi (`sumber = "template"`) yang lolos `verifikasiHasilAI` dan menampilkan angka tepat (`15` wawancara vs `10` survei pada `76-100%`; `19` survei dan `6` wawancara pada `51-75%`; `1` survei dan `7` wawancara pada `26-50%`).

---

## 4. Bukti KP-15: Ambang 80%, Antrean, Pembatalan, Pembersihan Identitas (PII), & Pengelompokan Tema

1. **Respons pada Ambang 80%:**
   - Evaluasi deterministik `evaluateAiDataReadiness`: `0% -> blocked`, `76,7% (23/30) -> blocked`, `80,0% (24/30) -> warning`, `96,7% (29/30) -> warning`, `100% (30/30) -> ready`.
   - Uji basis data langsung pada `Kegiatan` sementara (10 peserta):
     - Wawancara `7/10 (70%)`: `getAiDataReadiness` -> `blocked`; `enqueueAiJobs` menolak dengan `ok = false`, `status = 400`, pesan memuat syarat minimal `80%`.
     - Wawancara `8/10 (80%)`: `getAiDataReadiness` -> `warning`; `enqueueAiJobs` mengizinkan dengan `ok = true`.
2. **Antrean (`AiJob`) dan Pembatalan:**
   - `enqueueAiJobs(kegiatanId, 'all')` membuat tepat **6 job** berstatus `queued`.
   - Deduplikasi: pemanggilan `enqueueAiJobs(..., 'all')` kedua saat masih antre menghasilkan `createdJobs = 0` dan `skippedKeys = 6`.
   - `processNextAiJob` mengklaim dan memproses tepat 1 job (`grafik1` -> `status = "done"`, `modelUsed = "models/gemini-3.5-flash-lite"`, `remainingCount = 5`).
   - `cancelQueuedJobs` membatalkan tepat **5 job tersisa** (`cancelledCount = 5`, `queuedCount = 0`, tercatat di DB sebagai `status = "failed"`, `lastError = "Dibatalkan oleh pengguna"`).
3. **Pembersihan Identitas (PII Scrubbing):**
   - Uji fungsi `scrubTeksUntukAi`:
     - **Sebelum:** `"Peserta Ade nuryana,S,Sos (NIP 197601042008011003, NIK 3201012345678901) dan atasan RISNANDAR mengeluhkan anggaran terbatas; hubungi ade.nuryana@bogorkab.go.id atau 0812-3456-7890 / +6281398765432."`
     - **Sesudah:** `"Peserta [PESERTA] (NIP [REDACT_ID], NIK [REDACT_ID]) dan atasan [PESERTA] mengeluhkan anggaran terbatas; hubungi [REDACT_EMAIL] atau [REDACT_TELP] / [REDACT_TELP]."`
   - Audit menyeluruh terhadap **169 catatan teks terbuka nyata** (`kendala_survei` + `deskripsi_wawancara`): **0 kebocoran** NIP/NIK/email/nomor HP.
4. **Pengelompokan Tema (`AnalisisTerbuka`):**
   - Uji tolak halusinasi: referensi token palsu `T999` ditolak (`verifikasiDanNormalisasiTema -> ok: false`).
   - Uji langsung `analisisJawabanTerbukaDenganAi(kegiatanId, 'kendala_survei')` terhadap **56 catatan nyata**: menghasilkan **6 tema terverifikasi** (`sumber = "ai"`, `modelUsed = "models/gemini-3-flash-preview"`), tersimpan di tabel `AnalisisTerbuka`, dengan seluruh `recordId` tervalidasi ke data nyata:
     1. Tidak Ada Kendala atau Berjalan Lancar (`19` catatan, `12` peserta)
     2. Keterbatasan Sarana, Prasarana, dan Sistem Teknologi (`12` catatan, `9` peserta)
     3. Kualitas dan Kuantitas Sumber Daya Manusia (`8` catatan, `7` peserta)
     4. Dinamika Organisasi dan Faktor Eksternal (`7` catatan, `5` peserta)
     5. Keterbatasan Anggaran dan Manajemen Waktu (`5` catatan, `4` peserta)
     6. Sosialisasi dan Dukungan Stakeholder Eksternal (`5` catatan, `4` peserta)
