# Laporan Analisis Kesesuaian Proyek Terhadap URD Versi 1.4

- **Proyek:** Sistem Evaluasi Pasca Pelatihan (BPSDM Provinsi Jawa Barat)
- **Acuan Spesifikasi:** [URD Sistem Evaluasi Pasca Pelatihan v1.4 Final](urd-sistem-evaluasi-pasca-pelatihan-v1.4.md)
- **Branch / Commit Saat Analisis:** `main` (`e87be8e`)
- **Tanggal Analisis:** 30 November 2026

---

## 1. Ringkasan Eksekutif

Berdasarkan audit langsung terhadap kode sumber (`app/`, `components/`, `lib/`, `prisma/`, `middleware.ts`), pengujian unit pada fungsi perhitungan inti, serta pemeriksaan data aktual pada basis data Neon PostgreSQL, **aplikasi yang terbangun sudah sesuai dengan ruang lingkup URD v1.4 Final**.

Seluruh alur utama dari pembuatan kegiatan, penguncian data impor Excel (`Olah Data` & `Form Penilaian`), pembagian tim 10 peserta per evaluator, Portal Publik Unggah Inovasi/Proper 3 langkah, penilaian wawancara 5 kriteria per pegawai, pemantauan wawancara, ringkasan grafik dan jawaban, hingga Slide Ekspose khusus Super Admin lengkap dengan pengaman AI (`verifikasiHasilAI` dan fallback templat) telah terwujud di dalam sistem.

Di samping ruang lingkup inti URD v1.4, sistem juga dilengkapi beberapa fitur penguatan produksi (ekspor PowerPoint `.pptx`, AI Analisis Tema Jawaban Terbuka, antrean AI asinkron `AiJob`, serta modal konfirmasi apabila masih ada peserta yang nilainya kosong). Di sisi lain, terdapat beberapa nuansa implementasi dan kondisi basis data saat analisis yang perlu dicatat untuk keperluan uji penerimaan (Bab 10 URD).

---

## 2. Matriks Kesesuaian Kebutuhan Fungsional (`UR-F-01` s.d. `UR-F-17`)

### 2.1 Kebutuhan Inti Perhitungan (Warisan v1.2)

| Kode | Kebutuhan URD v1.4 | Status | Bukti Implementasi di Kode |
| :--- | :--- | :--- | :--- |
| **UR-F-01** | Impor berkas Excel `Olah Data` membaca jawaban survei, jabatan, dan instansi peserta. | **Sesuai** | `lib/excel-importer.ts` (`executeExcelImport`), `lib/excel-survey-parser.ts` (`parseJawabanSheetRows`) mengekstrak profil mutasi jabatan/instansi dan seluruh butir survei Alumni & Atasan. |
| **UR-F-02** | Impor opsional `Form Penilaian` untuk `Teknik Komunikasi` dan `Total Form`; bila tidak dilampirkan harus `KOSONG`, bukan perkiraan. | **Sesuai (lebih fleksibel)** | `lib/import-komunikasi.ts` membaca 5 nilai kriteria beserta deskripsi dari tiap sheet peserta. `ImportExcelModal.tsx` & `detectWorkbookType` mengenali dan menukar urutan berkas secara otomatis. Jika `Form Penilaian` tidak dilampirkan (`hasFormSheets = false`), `w_komunikasi` dan `totalForm` disimpan `null`. |
| **UR-F-03** | Perhitungan sisi server untuk `L`, `M`, `Total Form` berbobot, `Selisih`, dan rentang nilai sesuai Bab 6. | **Sesuai** | `lib/hitung.ts` (`hitungRataSurveiL`, `hitungRataWawancaraM`, `hitungTotalForm`, `tentukanRentang`, `tentukanRentangItemSurvei`, `hitungRingkasanNilai`, `hitungHasil`). |
| **UR-F-04** | Tabel perbandingan per peserta dengan kolom `L`, `M`, `Total Form`, dan `Selisih`. | **Sesuai** | `components/kegiatan/KegiatanPerbandinganClient.tsx`, `components/kegiatan/KegiatanRingkasanClient.tsx`, serta `GET /api/ekspose` menampilkan keempat angka hasil perhitungan server tersebut. |
| **UR-F-05** | Rekap per rentang dan tampilan 5 grafik batang ekspose beserta tabel rekapnya (Grafik 1 s.d. 5). | **Sesuai** | `lib/pembahasan-server.ts` (`getRekapGrafikMap`) dan `components/kegiatan/KegiatanEksposeClient.tsx` menampilkan 5 grafik batang horizontal (`#ED7D31` & `#4472C4`) dan tabel rekap frekuensi `76-100`, `51-75`, `26-50`, `1-25`, `0`. |
| **UR-F-06** | Pembahasan AI 4 poin gaya slide dari rekap agregat (tanpa nama/NIP), verifikasi 4 angka kunci, fallback templat, simpan ke DB, dan edit manual. | **Sesuai** | `lib/ai.ts` (`buatPembahasanGrafikWithMeta`, `verifikasiHasilAI`, `generatePembahasanTemplate`, `sanitizeAiPromptText`), `app/api/ai/pembahasan/route.ts`, dan editor manual per slide di `KegiatanEksposeClient.tsx`. |

### 2.2 Kebutuhan Alur Aplikasi (Penjelasan 17 November & Keputusan Final v1.4)

| Kode | Kebutuhan URD v1.4 | Status | Bukti Implementasi di Kode |
| :--- | :--- | :--- | :--- |
| **UR-F-07** | Login & peran (`SUPER_ADMIN` dan `EVALUATOR`), Super Admin dibuat saat instalasi, akun Evaluator dibuat Super Admin (wajib ganti sandi awal, reset oleh Super Admin). | **Sesuai** | `prisma/seed.ts`, `app/api/auth/login/route.ts`, `app/login/page.tsx`, `app/ganti-sandi/page.tsx`, `middleware.ts`, `lib/auth.ts`, `app/api/users/route.ts`, dan `app/api/users/[id]/reset-password/route.ts`. |
| **UR-F-08** | Buat Kegiatan oleh Super Admin (5 isian wajib: Nama, Penyelenggara, Lokasi, Tanggal Mulai, Tanggal Selesai). | **Sesuai** | `app/api/kegiatan/route.ts` memvalidasi kelima isian wajib tersebut; `components/kegiatan/KegiatanListClient.tsx` menambahkan pemilih `Jenis Pelatihan` (`PKP`, `PKA`, `PKN`) untuk mendukung `IT-02`. |
| **UR-F-09** | Daftar Kegiatan sebagai pintu masuk ke halaman detail kegiatan. | **Sesuai** | `app/kegiatan/page.tsx` & `lib/queries/kegiatan.ts` menampilkan seluruh kegiatan untuk `SUPER_ADMIN` dan hanya kegiatan yang diampu untuk `EVALUATOR`. |
| **UR-F-10** | Input Data Excel oleh Super Admin; data impor tidak boleh diubah di dalam sistem. | **Sesuai** | `app/kegiatan/[id]/input-data/page.tsx`, `app/api/peserta/import/route.ts`. Endpoint `POST/DELETE /api/peserta`, `PUT/DELETE /api/peserta/[id]`, dan `POST /api/peserta/[id]/survey` menolak modifikasi dengan HTTP `403`. |
| **UR-F-11** | Pembagian Tim 10 peserta per evaluator; 3 mode (dari Excel, otomatis 10/tim, acak); kelebihan masuk ke tim awal. | **Sesuai** | `lib/pembagian-tim.ts` (`bagiTimDariExcelAtauAuto`, `bagiTimOtomatis10`, `bagiTimAcakOtomatis`, `hitungAlokasiTimAuto10`) & `app/kegiatan/[id]/pembagian-tim/page.tsx`. |
| **UR-F-12** | Link Public Unggah Inovasi/Proper 3 langkah tanpa login, verifikasi NIP/NIK, formulir Proper + foto bukti jika sudah dilaksanakan, penggantian berkas lama. | **Sesuai (batas 3 MB sesuai catatan URD)** | `app/unggah-inovasi/page.tsx`, `app/pasca-pelatihan/unggah-inovasi/page.tsx`, `components/UnggahInovasiWizard.tsx`, `lib/public-peserta.ts`, `app/api/public/*`. Berkas lama dihapus melalui `staleFileIds`. Batas `3 MB` per berkas tercatat resmi sebagai penyimpangan disengaja di URD v1.4. |
| **UR-F-13** | Evaluator melihat hasil survei & daftar pegawainya, melihat evidence peserta, mengubah/mengisi nilai wawancara `0-100`, `Hasil wawancara & bukti`, dan `Status konfirmasi`. | **Sesuai dengan catatan** | `app/kegiatan/[id]/wawancara/page.tsx`, `components/kegiatan/PesertaWawancaraTable.tsx`, `app/kegiatan/[id]/wawancara/[pesertaId]/page.tsx`, `app/api/peserta/[id]/wawancara/route.ts`. *(Lihat Bagian 6 butir 1 & 2 untuk nuansa tampilan survei & syarat status Selesai).* |
| **UR-F-14** | Pantau Wawancara memuat List Peserta, Link Wawancara Peserta (tautan internal per peserta + tautan meeting per tim bila diisi), dan Pembagian Tim. | **Sesuai** | `app/kegiatan/[id]/pantau-wawancara/page.tsx` & `app/api/kegiatan/[id]/pantau-wawancara/route.ts`. Tautan meeting hanya ditampilkan apabila sudah diisi oleh Super Admin. |
| **UR-F-15** | Di dalam Kegiatan tampil Ringkasan Grafik (5 grafik versi kecil) dan Jawaban (tabel perbandingan 3 item per peserta). | **Sesuai** | `components/kegiatan/KegiatanRingkasanClient.tsx` merender `ChartEksposeOverview` dan `Tabel Perbandingan 3 Butir per Peserta`. |
| **UR-F-16** | Halaman Hasil Survey keseluruhan per kelompok kuesioner (termasuk rata-rata per pertanyaan 30 item perubahan perilaku, Bab 6.7). | **Sesuai** | `app/kegiatan/[id]/hasil-survei/page.tsx` & `lib/survey-summary.ts` (`getHasilSurveyKegiatan`) merangkum 5 tab kuesioner Alumni vs Atasan serta mutasi jabatan. |
| **UR-F-17** | Expose menyajikan keseluruhan hasil kegiatan; tab Expose hanya untuk Super Admin. | **Sesuai** | `middleware.ts`, `app/kegiatan/[id]/ekspose/page.tsx`, `components/kegiatan/KegiatanEksposeClient.tsx` membatasi akses hanya untuk `SUPER_ADMIN` dan menyatukan 5 grafik, pembahasan, status konfirmasi, serta Slide 6 Kesimpulan & Rekomendasi (berbahan ringkasan survei, selisih, evidence, & tema terbuka). |

---

## 3. Kesesuaian Kebutuhan Non-Fungsional (`UR-N-01` s.d. `UR-N-08`) & Aturan Data

| Kode | Kebutuhan URD v1.4 | Status | Hasil Pemeriksaan |
| :--- | :--- | :--- | :--- |
| **UR-N-01** | Ketepatan seluruh hasil hitung terhadap rumus Bab 6. | **Sesuai** | Seluruh rumus pada `lib/hitung.ts` cocok persis secara deterministik. |
| **UR-N-02** | Kejujuran data: nilai kosong tidak menjadi nol dan tidak dihitung dalam rekap wawancara. | **Sesuai** | Nilai kosong disimpan `null` pada `Wawancara.nilai` dan `HasilEkspose`, serta dikecualikan dari `hitungDistribusiRentang`. |
| **UR-N-03** | Perlindungan data AI: hanya agregat anonim tanpa nama/NIP. | **Sesuai** | `lib/ai.ts` & `lib/ai-jawaban-terbuka.ts` menyaring teks lewat `sanitizeAiPromptText` & `scrubTeksUntukAi`, serta menolak output jika mendeteksi pola PII (`PII_LEAK_RE`). |
| **UR-N-04** | Keberlangsungan tanpa AI: tetap berjalan dengan templat bila API key kosong/gagal. | **Sesuai** | `buatPembahasanGrafikWithMeta` & `generatePembahasanTemplate` otomatis mengisi templat apabila `GEMINI_API_KEY` kosong atau validasi gagal. |
| **UR-N-05** | Keterlacakan sumber nilai (`Form`, `Ekspose`, `Jawaban`, dll.). | **Sesuai** | Kolom `Survey.sumber`, `Wawancara.sumber`, dan tabel `SelisihImport` mencatat asal angka dan perubahan antara `Form`, `Ekspose`, `Jawaban`, `Evaluator`, `Super Admin`, maupun `KOSONG`. |
| **UR-N-06** | Pembatasan peran di menu dan data. | **Sesuai** | Ditegakkan berlapis di `middleware.ts`, Server Component, `canAccessKegiatan`, `canAccessPeserta`, dan `GET /api/files/[id]`. |
| **UR-N-07** | Data impor tidak dapat diubah/dihapus dari dalam aplikasi. | **Sesuai** | Semua rute CRUD peserta & survei manual dikunci `HTTP 403`; perubahan hanya melalui impor ulang Excel atau penghapusan kegiatan. |
| **UR-N-08** | Pembagian tim deterministik 10/tim; kelebihan ke tim awal. | **Sesuai** | Fungsi `hitungAlokasiTimAuto10` menghasilkan distribusi identik dari daftar terurut berdasarkan nama dan ID. |
| **Bab 3.3** | NIP tidak ditampilkan pada halaman Ekspose. | **Sesuai** | `GET /api/ekspose` (line 59-95) tidak memetakan properti `nip`, dan UI Ekspose maupun generator `.pptx` tidak memuat NIP. |

---

## 4. Hasil Verifikasi Uji Logika & Kondisi Data Aktual

### 4.1 Verifikasi Fungsi Deterministik (`KP-02`, `KP-04`, `KP-08`)

Eksekusi langsung terhadap `lib/hitung.ts` dan `lib/pembagian-tim.ts` menghasilkan keluaran berikut:

1. **Uji `KP-02` (Input survei `3, 3, 3`; wawancara menengah `92`, panjang `88`, tujuan `93`, manfaat `94`, komunikasi `90`):**
   - `rataSurveiL`: `75`
   - `rataWawancaraM`: `91.66666666666667` (`91,67`)
   - `totalForm`: `91.8`
   - `selisih`: `16.66666666666667` (`16,67`)
   - `rangeSurvei`: `'51-75'`, `rangeWawancara`: `'76-100'`
2. **Uji `KP-04` (Wawancara kosong dengan survei `3, 4, 3`, serta uji skor survei `1` dan nilai `0`):**
   - `rataSurveiL`: `83.33333333333334`, `rataWawancaraM`: `null`, `totalForm`: `null`, `selisih`: `null`, `rangeWawancara`: `null`
   - `tentukanRentangItemSurvei(1)` menghasilkan `'1-25'`; `tentukanRentang(0)` menghasilkan `'0'`.
3. **Uji `KP-08` & `IT-12` (`hitungAlokasiTimAuto10`):**
   - `30 peserta` -> `[10, 10, 10]`
   - `31 peserta` -> `[11, 10, 10]`
   - `32 peserta` -> `[11, 11, 10]`

### 4.2 Pemeriksaan Database Neon Aktif (`PKP Angkatan VII Kabupaten Bogor`)

Pemeriksaan langsung pada kegiatan `cmwozfpia0001qtppcacqte7z` tanggal 30 November 2026:

- **Peserta & Tim:** `30` peserta terbagi ke `3` tim @ `10` peserta (`Pak Angga`, `Pak Asep Riyanto`, `Pak Tugiman`), dengan `1` akun `SUPER_ADMIN` dan `3` akun `EVALUATOR`.
- **Audit Selisih (`IT-01`):** Tercatat `28` selisih nilai wawancara antara `Form Penilaian` dan sheet `ekspose` pada `8` peserta (`SelisihImport`).
- **Rekap 5 Grafik (`getRekapGrafikMap`) pada urutan `[0, 1-25, 26-50, 51-75, 76-100]`:**
  - **Grafik 1** (Menengah vs Panjang, wawancara `total=29`): Menengah `[0, 0, 7, 11, 11]`, Panjang `[0, 0, 7, 12, 10]`
  - **Grafik 2** (Jangka Panjang): Survei (`total=30`) `[0, 0, 5, 19, 6]` (**cocok persis Bab 6.6**), Wawancara (`total=29`) `[0, 0, 7, 12, 10]`
  - **Grafik 3** (Seluruh Tujuan): Survei (`total=30`) `[0, 0, 4, 20, 6]` (**cocok persis Bab 6.6**), Wawancara (`total=29`) `[0, 0, 7, 9, 13]`
  - **Grafik 4** (Manfaat): Survei (`total=30`) `[0, 0, 1, 19, 10]` (**cocok persis Bab 6.6**), Wawancara (`total=29`) `[0, 1, 7, 6, 15]`
  - **Grafik 5** (Keseluruhan `L` vs `M`): Survei (`total=30`) `[0, 0, 1, 17, 12]` (**cocok persis Bab 6.6**), Wawancara (`total=29`) `[0, 1, 6, 15, 7]`
- **Konfigurasi AI:** `GEMINI_API_KEY` terdeteksi tersedia pada `.env`.

---

## 5. Fitur Tambahan di Luar Ruang Lingkup Inti URD v1.4

Beberapa kapabilitas berikut telah dibangun dan melengkapi aplikasi melebihi kebutuhan minimum URD v1.4:

1. **Ekspor Presentasi PowerPoint (`.pptx`) Asli** lewat `lib/pptx-ekspose.ts` dan `GET /api/ekspose/pptx` menggunakan `pptxgenjs`.
2. **AI Analisis Tema Jawaban Terbuka** lewat `lib/ai-jawaban-terbuka.ts`, `/api/kegiatan/[id]/analisis-terbuka`, dan `AnalisisTerbukaCard.tsx` untuk mengelompokkan isian bebas *Kendala Survei*, *Dukungan Survei*, dan *Catatan Evaluator Wawancara* dengan sanitasi PII.
3. **Antrean Pekerjaan AI Asinkron (`AiJob`)** untuk generasi berurutan 6 slide Ekspose beserta *retry* saat terkena batas kuota dan pembatalan antrean.
4. **Modal Konfirmasi Ekspose Data Belum Lengkap** (`components/kegiatan/IncompleteEksposeModal.tsx`) yang menahan ekspor PPTX/PDF/CSV maupun pembuatan AI sampai pengguna mengonfirmasi apabila masih ada peserta yang nilainya kosong, serta penguncian AI apabila kelengkapan data di bawah `80%` (`AI_MIN_COMPLETENESS_PCT = 80`).
5. **Pengelompokan Rute Legacy (`app/ekspose`, `app/input-nilai`, `app/perbandingan`, `app/peserta`)** yang aman dialihkan ke `/kegiatan`.

---

## 6. Catatan Perbedaan, Nuansa Implementasi, dan Kondisi Database Saat Ini

1. **Tafsir "Melihat Hasil Survey" bagi Evaluator (`UR-F-07`, `UR-F-13`, `KP-10`):**
   - Pada `middleware.ts` (`ADMIN_ONLY_KEGIATAN_SUBROUTES`) dan `GET /api/kegiatan/[id]/hasil-survei`, halaman `/kegiatan/[id]/hasil-survei` (ringkasan agregat 5 kelompok kuesioner) dibatasi hanya untuk `SUPER_ADMIN`, dan halaman ringkasan `/kegiatan/[id]` otomatis mengalihkan `EVALUATOR` ke `/kegiatan/[id]/wawancara`.
   - Evaluator melihat kolom skor **`Survei`** (`L`) di tabel `Peserta & pengisian wawancara` (`components/kegiatan/PesertaWawancaraTable.tsx`, sesuai tangkapan layar aplikasi asli pada Lampiran D URD) serta kartu `Survei (L)` di form wawancara peserta. Data 3 butir (`L4_01..L4_03`, `HK_33..HK_34`) ikut diambil oleh `GET /api/peserta/[id]`, tetapi belum dirender terpisah pada UI form wawancara. Bila evaluator diharapkan melihat rincian per butir atau halaman `/hasil-survei` baca-saja, diperlukan penyesuaian kecil pada UI/guard.
2. **Syarat Status "Selesai" di Form Wawancara vs Kondisi DB Saat Analisis:**
   - Pada `POST /api/peserta/[id]/wawancara` dan UI form wawancara, tombol **Simpan & Tandai Selesai** mensyaratkan dokumen `InovasiProper` sudah diunggah oleh peserta (bila belum ada Proper, pengguna hanya dapat menyimpan draf).
   - Pada snapshot database Neon per 30 November 2026 (`cmwozfpia0001qtppcacqte7z`), tercatat `0` entri `InovasiProper`, `0` baris `Pembahasan`, dan `2` entri `AnalisisTerbuka`. Karena itu, untuk pengujian alur `Selesai` (`UR-F-13`) atau demo Slide Ekspose dengan bukti terunggah, peserta perlu mengunggah lewat `/unggah-inovasi` (atau memakai skrip seeder bukti dummy) serta membuka halaman Ekspose / memicu tombol AI agar `Pembahasan` terisi di basis data.
3. **Basis Data PostgreSQL (Neon) vs Deskripsi SQLite v2 (Bab 3.1):**
   - `prisma/schema.prisma` menggunakan `provider = "postgresql"` dengan ekstensi `pg_trgm`, melanjutkan arah migrasi PostgreSQL yang disebut pada Bab 3.1 URD.
4. **Penguncian Ketat Fitur Pendukung Manual (`Bab 4.3` vs `UR-N-07`):**
   - Bab 4.3 sempat menyebut *"Data Peserta (tambah, ubah, hapus manual)"* sebagai fitur pendukung perbaikan kecil, namun sistem saat ini menonaktifkan seluruh CRUD peserta/survei manual (`403`) agar kepatuhan pada `UR-F-10` dan `UR-N-07` berlaku tanpa celah.
5. **Perbedaan Angka Contoh pada `KP-05` Akibat Keputusan `IT-01`:**
   - URD `KP-05` mencantumkan angka contoh `Grafik 4` berdasarkan lembar `ekspose` (*wawancara 15 vs survei 10 di 76-100; survei 19 vs wawancara 13 di 51-75; rendah 1 vs 1*). Karena sistem mengikuti `IT-01` (memakai `Form Penilaian`), angka Grafik 4 wawancara aktual menjadi `[0, 1, 7, 6, 15]` (rentang `76-100` tetap `15`, rentang `51-75` menjadi `6`, rentang `26-50` menjadi `7`, dan `1-25` menjadi `1`). `lib/ai.ts` membaca angka hasil hitung sistem secara dinamis sehingga tetap valid terhadap grafik aktual.
6. **Impor Berkas Tanpa Ketergantungan Urutan (`UR-F-02`):**
   - Berbeda dari catatan urutan manual *"pilih Form Penilaian dulu lalu Olah Data"*, `ImportExcelModal.tsx` dan `executeExcelImport` menerima 1 atau 2 file sekaligus dan melakukan deteksi + penukaran otomatis. Jika hanya `Form Penilaian` yang dipilih tanpa `Olah Data`, tombol impor menahannya karena `Olah Data` wajib ada sebagai data induk.

---

## 7. Rekomendasi Tindak Lanjut

1. **Verifikasi Kebutuhan Tampilan Survei untuk Evaluator:** Konfirmasi kepada pembimbing eksternal apakah kolom `Survei (L)` di tabel `Peserta & pengisian wawancara` sudah memadai untuk `KP-10`, atau apakah Evaluator juga perlu melihat rincian skor 3 butir (`L4_01..L4_03`) di halaman form wawancara maupun akses baca-saja ke `/hasil-survei`.
2. **Persiapan Data Uji Sebelum Presentasi / UAT (`KP-06` & `KP-09`):** Pastikan dokumen contoh `InovasiProper` (melalui `/unggah-inovasi` atau `scripts/seed-dummy-evidence.ts`) serta generasi `Pembahasan` 6 slide Ekspose dijalankan kembali pada basis data aktif apabila akan didemonstrasikan.
3. **Tindak Lanjut Non-Blokir URD:** Pengumpulan berkas contoh PKA/PKN untuk menguji impor lintas jenis pelatihan (`IT-02`) dan penetapan lingkungan *hosting* produksi final (Bab 9.2 URD).
