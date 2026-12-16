# Panduan Navigasi Pengujian Black-Box (KP-03, KP-05, KP-06, dan KP-15)

Panduan ini disusun langkah demi langkah sesuai label menu, tab, dan tombol aktual pada aplikasi web Sistem Evaluasi Pasca Pelatihan.

---

## Persiapan Awal (Sebelum Mulai Uji)

1. Pastikan aplikasi berjalan lokal (`npm run dev`), lalu buka browser ke `http://localhost:3000/login`.
2. Siapkan dua berkas Excel asli di komputer Anda:
   - `Olah Data Level 3_4 PKP Bogor Angk 7 th 2023, 29-30 Okt 2025 REV.xlsx`
   - `Form Penilaian PKP Angk VII th 2023 Bogor, 29-30 Okt 2025.xlsx`
3. Pada halaman `/login`:
   - Masukkan email dan kata sandi akun **Super Admin**.
   - Klik tombol **`Masuk ke aplikasi`**.
   - Anda akan diarahkan ke halaman **Daftar Kegiatan** (`/kegiatan`).

---

## Skenario 1: KP-03 (50 Frekuensi Berbasis Form Penilaian & Pencatatan Selisih Antarberkas)

### A. Membuat Kegiatan Uji & Mengimpor 2 Berkas Excel

1. Di halaman **Daftar Kegiatan** (`/kegiatan`), klik tombol **`Tambah kegiatan`** (atau **`Tambah kegiatan pertama`** jika daftar kosong).
2. Isi seluruh 5 kolom wajib:
   - **Nama Kegiatan:** mis. `Uji Black-Box PKP Bogor Angk VII`
   - **Jenis Pelatihan:** pilih `PKP - Pelatihan Kepemimpinan Pengawas`
   - **Penyelenggara:** `BPSDM Provinsi Jawa Barat`
   - **Lokasi:** `Kabupaten Bogor`
   - **Tanggal Mulai** & **Tanggal Selesai:** `2025-10-29` dan `2025-10-30`
3. Simpan kegiatan, lalu klik kartu kegiatan yang baru dibuat untuk masuk ke halaman **Ringkasan** (`/kegiatan/[id]`).
4. Pada menu navigasi kegiatan, klik **`Input Data`** (`/kegiatan/[id]/input-data`).
5. Klik tombol **`Impor / Perbarui dari Excel`**.
6. Pada modal **`Impor File Excel`**:
   - Klik area unggah (`Tarik file Excel ke sini...`) dan pilih **kedua berkas sekaligus** (`Olah Data` + `Form Penilaian`).
   - Pastikan sistem otomatis menandai keduanya sebagai **`Survei (Olah Data)`** dan **`Form Penilaian Wawancara`**, serta muncul banner hijau **`Kedua file lengkap`**.
   - Klik tombol **`Mulai Impor`** (jika mengimpor ulang pada kegiatan berisi data, klik **`Ya, Impor & Perbarui`**).

### B. Verifikasi Pencatatan Selisih Antarberkas

1. Masih di halaman **`Input Data`**, gulir ke bawah ke kotak kuning bertajuk selisih antara file Form Penilaian dan sheet Ekspose (caption tabel: *Daftar selisih nilai antara file Form Penilaian dan sheet Ekspose*).
2. Periksa juga menu **`Ringkasan`** (`/kegiatan/[id]`) untuk memastikan jumlah peringatan selisih yang sama muncul pada ringkasan kegiatan.
3. **Checklist hasil yang diharapkan:**
   - Jumlah peserta terimpor = **`30`**.
   - Jumlah perbedaan yang tercatat = **`28` selisih pada `8` peserta**.
   - Cek minimal 4 baris kunci:
     - `Iji Hataji` (Jangka Panjang): Form Penilaian **`95`** vs Ekspose **`100`**
     - `Ratna Hariyani` (Jangka Menengah): Form Penilaian **`30`** vs Ekspose **`60`**
     - `Riza Juangsah Rahmat` (Manfaat): Form Penilaian **`50`** vs Ekspose **`60`**
     - `Supendi` (Manfaat): Form Penilaian **`15`** vs Ekspose **`60`**

### C. Verifikasi 50 Sel Frekuensi Keluaran Aplikasi

1. Klik menu **`Slide Ekspose`** (`/kegiatan/[id]/ekspose`).
2. Gulir dari **Slide 1** sampai **Slide 5**, lalu cocokkan **tabel frekuensi di bawah setiap grafik** (`5 slide x 2 baris x 5 kolom = 50 angka`) dengan tabel kunci berikut:

| Slide | Baris Tabel pada Layar | `76-100` | `51-75` | `26-50` | `1-25` | `0` | Total |
| :---: | :--- | ---: | ---: | ---: | ---: | ---: | ---: |
| **Slide 1** | Jangka Panjang (Wawancara) | 10 | 12 | 7 | 0 | 0 | 29 |
| **Slide 1** | Jangka Menengah (Wawancara) | 11 | 11 | 7 | 0 | 0 | 29 |
| **Slide 2** | Wawancara (Jangka Panjang) | 10 | 12 | 7 | 0 | 0 | 29 |
| **Slide 2** | Survei (Jangka Panjang) | 6 | 19 | 5 | 0 | 0 | 30 |
| **Slide 3** | Wawancara (Seluruh Tujuan) | 13 | 9 | 7 | 0 | 0 | 29 |
| **Slide 3** | Survei (Seluruh Tujuan) | 6 | 20 | 4 | 0 | 0 | 30 |
| **Slide 4** | Wawancara (Manfaat) | 15 | 6 | 7 | 1 | 0 | 29 |
| **Slide 4** | Survei (Manfaat) | 10 | 19 | 1 | 0 | 0 | 30 |
| **Slide 5** | Rata-Rata Wawancara (`M`) | 7 | 15 | 6 | 1 | 0 | 29 |
| **Slide 5** | Rata-Rata Survei (`L`) | 12 | 17 | 1 | 0 | 0 | 30 |

3. **Bukti Screenshot:** (1) Modal impor sukses & tabel selisih di **`Input Data`**, (2) Tangkapan layar **Slide 1 sampai Slide 5** di **`Slide Ekspose`**.

---

## Skenario 2: KP-05 (Uji Narasi Grafik 4 Berbasis Rekap Form Penilaian)

1. Pastikan `.env` berisi `GEMINI_API_KEY` yang valid.
2. Pada halaman **`Slide Ekspose`** (`/kegiatan/[id]/ekspose`), gulir ke **Slide 4 (`Manfaat Aksi Perubahan`)**.
3. Di pojok kanan atas kotak biru **Pembahasan**, klik tombol ikon panah putar (**`Buat ulang pembahasan dengan AI`**).
4. Tunggu hingga proses selesai dan kotak Pembahasan diperbarui.
5. **Checklist hasil yang diharapkan:**
   - Label di kiri bawah kotak Pembahasan tertulis **`Sumber: AI (Gemini)`**.
   - Terdiri atas **4 poin narasi**.
   - Keempat angka kunci sesuai rekap **Form Penilaian** muncul di teks:
     - Rentang `76-100`: Survei **`10`** dan Wawancara **`15`**
     - Rentang `51-75`: Survei **`19`** dan Wawancara **`6`**
   - Tidak menyebut angka `13` (angka lama dari lembar ekspose Excel).
6. **Bukti Screenshot:** Satu layar penuh **Slide 4** (grafik + tabel + kotak Pembahasan + label `Sumber: AI (Gemini)`).

---

## Skenario 3: KP-06 (Penerimaan Narasi Valid & Penggantian ke Templat Cadangan)

### A. Bukti Penerimaan Narasi Sesuai (Black-Box UI)
- Sudah terbukti langsung pada **Skenario 2 (KP-05)**: respons Gemini yang menyebut ke-4 angka kunci tepat (`10`, `15`, `19`, `6`) langsung diterima sistem dan disimpan sebagai **`Sumber: AI (Gemini)`**.

### B. Bukti Penggantian Otomatis ke Templat Cadangan (Black-Box UI - Simulasi Kegagalan AI)
1. Buka berkas `.env` di proyek, kosongkan sementara nilai `GEMINI_API_KEY=` (simpan nilai aslinya dulu), lalu hentikan dan jalankan ulang `npm run dev`.
2. Kembali ke browser -> **`Slide Ekspose`** -> **Slide 4 (`Manfaat Aksi Perubahan`)**.
3. Klik tombol ikon panah putar (**`Buat ulang pembahasan dengan AI`**) di kotak Pembahasan Slide 4.
4. **Checklist hasil yang diharapkan:**
   - Sistem tidak menampilkan error mentah atau teks kosong.
   - Muncul pemberitahuan bahwa slide menggunakan templat resmi cadangan agar angka tetap akurat.
   - Label sumber berubah menjadi **`Sumber: Templat`**.
   - Keempat angka kunci pada templat tetap tepat (`15`, `10`, `19`, `6`).
5. Kembalikan `GEMINI_API_KEY` asli di `.env` dan restart `npm run dev`.

### C. Catatan Khusus Kasus "1 Angka Kunci Keliru"
- Dari antarmuka browser biasa, server Google Gemini tidak dapat dipaksa sengaja membalas dengan tepat 1 angka salah.
- Untuk melengkapi bukti kasus penyimpangan 1 angka (`6 -> 13` atau `15 -> 14`), jalankan perintah berikut di terminal proyek lalu lampirkan output & file JSON-nya bersama screenshot di atas:
  ```powershell
  npx tsx --env-file=.env scripts/test-kp-verification.ts
  ```
  Bukti mentah tersimpan otomatis di `docs/bukti-uji-otomatis-kp-03-05-06-15.json` (bagian `KP-06`).

---

## Skenario 4: KP-15 (Ambang 80%, Antrean, Pembatalan, Pembersihan PII, & Pengelompokan Tema)

### A. Pengujian Ambang Kelengkapan 80% (Diblokir `< 80%` vs Diizinkan `>= 80%`)

1. Buat **Kegiatan Uji #2** di halaman **`Daftar Kegiatan`** (`/kegiatan`), lalu impor 2 berkas Excel seperti pada KP-03 (total 30 peserta, 29 wawancara = `96,7%`).
2. **Buat kondisi `< 80%` (`76,7%` = 23 dari 30 peserta):**
   - Buka menu **`Pantau Wawancara`** (`/kegiatan/[id]/pantau-wawancara`).
   - Buka halaman wawancara **6 peserta** yang memiliki nilai (klik tombol nilai/wawancara pada baris peserta -> `/kegiatan/[id]/wawancara/[pesertaId]`).
   - Pada masing-masing dari 6 peserta tersebut, kosongkan angka nilai kriterianya lalu klik **`Simpan Draf`**.
   - Sekarang wawancara terisi tinggal `23 / 30` peserta (`76,7%`, di bawah ambang `80%`).
3. Buka menu **`Slide Ekspose`** (`/kegiatan/[id]/ekspose`):
   - **Hasil yang diharapkan (`< 80%`):** Muncul peringatan kelengkapan data belum mencapai minimal **`80%`**; tombol **`Buat Semua dengan AI`** dan tombol buat ulang AI per slide **terblokir** (tidak bisa memasukkan antrean AI).
   - **Ambil Screenshot #1** (kondisi diblokir di bawah 80%).
4. **Naikkan kembali ke tepat `80,0%` (`24 / 30` peserta):**
   - Kembali ke **`Pantau Wawancara`**, buka 1 peserta yang tadi dikosongkan, isi kembali ke-5 nilainya (mis. `80`), lalu klik **`Simpan Draf`**.
   - Buka **`Slide Ekspose`** lagi:
   - **Hasil yang diharapkan (`80%`):** Blokir terbuka dan berganti status peringatan data hampir lengkap (`warning`, `80%` terisi). Klik **`Buat Semua dengan AI`** -> muncul modal konfirmasi kelengkapan data -> klik **`Ya, Buat Semua dengan AI`** -> antrean AI **berhasil dimulai**.
   - **Ambil Screenshot #2** (modal konfirmasi 80% & antrean mulai berjalan).

### B. Pengujian Antrean (`AiJob`) dan Pembatalan Antrean

1. Kembali ke **Kegiatan Uji #1** (`30` peserta, `96,7%`) -> buka menu **`Slide Ekspose`** (`/kegiatan/[id]/ekspose`).
2. Klik tombol **`Buat Semua dengan AI`** di bagian atas halaman.
3. Pada dialog konfirmasi **`Buat Ulang Semua Pembahasan dengan AI?`** (atau modal kelengkapan 96,7%), klik tombol **`Ya, Buat Semua`** (atau **`Ya, Buat Semua dengan AI`**).
4. **Amati saat antrean berjalan:**
   - Panel status antrean tampil di layar (menampilkan jumlah slide yang sedang diproses dan menunggu, misalnya `6` -> `5` -> `4` antrean).
   - Tombol **`Batalkan Antrean (...)`** muncul dan aktif.
   - **Ambil Screenshot #3** (status antrean sedang berjalan).
5. Saat masih ada sisa slide yang menunggu (mis. 4 atau 5 slide), klik tombol **`Batalkan Antrean (...)`**.
6. Pada dialog **`Batalkan Antrean Pembuatan AI?`**, klik **`Ya, Batalkan Antrean`**.
7. **Hasil yang diharapkan:**
   - Muncul notifikasi berapa antrean slide yang berhasil dibatalkan.
   - Slide yang sudah selesai tetap menyimpan hasil AI-nya, sedangkan sisa slide yang menunggu berhenti diproses dan panel antrean menghilang.
   - **Ambil Screenshot #4** (konfirmasi pembatalan & status berhenti).

### C. Pengujian Pembersihan Identitas (PII) & Pengelompokan Tema Jawaban Terbuka

1. **Siapkan contoh data beridentitas (opsional untuk membuktikan PII tidak muncul di tema):**
   - Buka **`Pantau Wawancara`** -> klik 1 peserta -> pada kolom **`Hasil wawancara & bukti`** kriteria pertama, tambahkan teks contoh:
     `Kendala koordinasi lintas bidang; hubungi Ade nuryana (NIP 197601042008011003, email uji.pii@bogorkab.go.id, HP 0812-3456-7890).`
   - Klik **`Simpan Draf`**.
2. Buka menu **`Hasil Survei`** (`/kegiatan/[id]/hasil-survei`).
3. Gulir ke bagian **`Ringkasan Jawaban Survei (Alumni dan Atasan)`**, lalu uji 3 tab yang memiliki analisis tema:
   - Klik tab **`Faktor Kendala`** -> pada kartu Analisis Tema, klik **`Analisis Tema dengan AI`** (atau **`Perbarui Analisis AI`**).
   - Klik tab **`Faktor Dukungan`** -> klik **`Analisis Tema dengan AI`**.
   - Klik tab **`Catatan Wawancara (... catatan)`** -> klik **`Analisis Tema dengan AI`**.
4. **Checklist hasil yang diharapkan:**
   - Tampil daftar kartu **tema terkelompok** lengkap dengan **nama tema**, **ringkasan**, **jumlah catatan**, **jumlah peserta unik**, dan **persentase**.
   - Jumlah catatan tiap tema sesuai dengan daftar catatan sumber di bawahnya.
   - Pada tab **`Catatan Wawancara`** maupun **`Faktor Kendala`**, **ringkasan tema tidak menampilkan** NIP (`197601042008011003`), email (`uji.pii@bogorkab.go.id`), nomor HP (`0812-3456-7890`), atau nama peserta.
5. **Bukti Screenshot:** (1) Hasil tema pada tab **`Faktor Kendala`**, (2) Hasil tema pada tab **`Catatan Wawancara`** yang bebas PII.

---

## Ringkasan Daftar Bukti Screenshot untuk Laporan Black-Box

| No | Kode | Halaman Aplikasi | Bukti Screenshot yang Wajib Diambil |
| :---: | :---: | :--- | :--- |
| 1 | **KP-03** | `/kegiatan/[id]/input-data` | Banner sukses impor 30 peserta & tabel 28 selisih (8 peserta) |
| 2 | **KP-03** | `/kegiatan/[id]/ekspose` | Slide 1 sampai Slide 5 (menampilkan 50 angka frekuensi) |
| 3 | **KP-05** | `/kegiatan/[id]/ekspose` | Slide 4 dengan 4 poin pembahasan (`10`, `15`, `19`, `6`) & label `Sumber: AI (Gemini)` |
| 4 | **KP-06** | `/kegiatan/[id]/ekspose` | Slide 4 fallback dengan label `Sumber: Templat` + lampiran log uji `test-kp-verification.ts` |
| 5 | **KP-15** | `/kegiatan/[id]/ekspose` | Status diblokir `< 80%` (`76,7%`) dan status diizinkan tepat `80%` |
| 6 | **KP-15** | `/kegiatan/[id]/ekspose` | Antrean berjalan (`Batalkan Antrean (...)`) dan notifikasi setelah dibatalkan |
| 7 | **KP-15** | `/kegiatan/[id]/hasil-survei` | Tab `Faktor Kendala` & `Catatan Wawancara` menampilkan kartu tema terkelompok bebas PII |
