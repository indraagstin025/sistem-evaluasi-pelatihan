**USER REQUIREMENTS  
DOCUMENT**

**( URD )**

━━━━━━━━━━━━━━━━━━━━━━━━━━━━

**SISTEM EVALUASI  
PASCA PELATIHAN**

Ekspose Evaluasi Pasca Pelatihan Kepemimpinan Administrator (PKA),  
Pelatihan Kepemimpinan Pengawas (PKP), dan  
Pelatihan Kepemimpinan Nasional (PKN)

**Badan Pengembangan Sumber Daya Manusia (BPSDM)  
Provinsi Jawa Barat**

**DOKUMEN RESMI**

**2026**

**Informasi Dokumen**

| **Atribut**       | **Keterangan**                                                                                                                               |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| Nama Sistem       | Sistem Evaluasi Pasca Pelatihan                                                                                                              |
| Jenis Dokumen     | User Requirement Document (URD) — Spesifikasi Kebutuhan Pengguna dan Ruang Lingkup Sistem                                                    |
| Versi             | 1.1                                                                                                                                          |
| Tahun             | 2026                                                                                                                                         |
| Penyusun          | Indra Agustin                                                                                                                                |
| Instansi Pengguna | Badan Pengembangan Sumber Daya Manusia (BPSDM) Provinsi Jawa Barat                                                                           |
| Cakupan Program   | Evaluasi Pasca Pelatihan Kepemimpinan Administrator (PKA), Pelatihan Kepemimpinan Pengawas (PKP), dan Pelatihan Kepemimpinan Nasional (PKN). |

**Panduan Membaca Dokumen:** Dokumen ini merupakan spesifikasi perancangan kebutuhan pengguna (User Requirement Document) untuk pembangunan Sistem Evaluasi Pasca Pelatihan di BPSDM Provinsi Jawa Barat. Struktur dokumen meliputi pendahuluan dan tujuan sistem (Bab 1), gambaran umum alur kerja dan peran pengguna (Bab 2), batasan teknis, asumsi, dan tata kelola data (Bab 3), spesifikasi kebutuhan fungsional (Bab 4), kebutuhan data (Bab 5), aturan perhitungan deterministik (Bab 6), mekanisme Penjelasan Berbantuan AI (Bab 7), kebutuhan non-fungsional (Bab 8), matriks ruang lingkup (Bab 9), kriteria penerimaan (Bab 10), serta lembar persetujuan dokumen (Bab 11).

**Daftar Isi**

**1\. Pendahuluan 3**

**2\. Gambaran Umum Sistem 6**

**3\. Batasan, Asumsi, dan Tata Kelola Data 8**

**4\. Kebutuhan Fungsional 9**

**5\. Kebutuhan Data 14**

**6\. Aturan Perhitungan 16**

**7\. Penjelasan Berbantuan AI 19**

**8\. Kebutuhan Non-Fungsional 21**

**9\. Matriks Ruang Lingkup 22**

**10\. Kriteria Penerimaan 24**

**11\. Persetujuan Dokumen 26**

Lampiran A — Contoh Perhitungan Lengkap 27

Lampiran B — Pemetaan Kuesioner Survei 28

Lampiran C — Daftar Berkas Masukan dan Acuan 29

**1\. Pendahuluan**

**1.1 Latar Belakang**

Evaluasi pasca pelatihan di Badan Pengembangan Sumber Daya Manusia (BPSDM) Provinsi Jawa Barat bertujuan mengukur perubahan perilaku alumni setelah menyelesaikan pelatihan serta menilai capaian Aksi Perubahan (Proper) di unit kerja masing-masing. Penilaian mengintegrasikan dua instrumen yang berbeda sifat, yakni survei yang diisi alumni beserta atasannya dan wawancara lapangan oleh tim evaluator. Hasil komparasi kedua instrumen tersebut disajikan dalam forum ekspose hari kedua berupa lima grafik batang beserta satu salindia kesimpulan dan rekomendasi tindak lanjut lengkap dengan uraian pembahasannya.

Pada proses yang berjalan secara manual menggunakan Microsoft Excel dan penyalinan ulang ke salindia PowerPoint, pengerjaan rentan terhadap kesalahan penyalinan dan berpotensi memunculkan ketidakkonsistenan nilai bagi peserta yang sama antarberkas. Selain itu, karena rekap pada salindia disusun sebagai teks statis, pembaruan pada berkas sumber tidak secara otomatis tercermin pada dokumen paparan.

Sistem Evaluasi Pasca Pelatihan dirancang sebagai aplikasi berbasis web untuk mengotomatisasi keseluruhan siklus evaluasi tersebut secara terstruktur, konsisten, dan dapat ditelusuri. Ruang lingkup perancangan mencakup pengelolaan kegiatan oleh Super Admin, impor data Excel, pembagian tim evaluator, unggah dokumen Inovasi/Proper oleh peserta melalui tautan publik (Link Public), pengisian nilai wawancara oleh Evaluator pada menu Pantau Wawancara, Rekapitulasi Keberlanjutan, hingga penyajian Ekspose (Ekspose Data 13 kolom maupun Paparan Slide dengan pembahasan berbantuan AI serta ekspor PowerPoint .pptx dan laporan PDF). Dokumen ini merumuskan seluruh kebutuhan pengguna tersebut secara tertulis dengan aturan perhitungan pada Bab 6 sebagai inti sistem.

**1.2 Ringkasan Alur Kerja Sistem**

Satu siklus kegiatan evaluasi pada sistem dirancang berjalan secara berurutan sebagai berikut. Super Admin membuat kegiatan baru (memuat Nama Kegiatan, Jenis Pelatihan, Penyelenggara, Lokasi, Tanggal Mulai, dan Tanggal Selesai), lalu mengimpor dua berkas Excel sumber (Olah Data dan Form Penilaian) yang bersifat baca-saja (read-only). Sistem membagi peserta ke dalam tim evaluator dengan komposisi sepuluh peserta per evaluator serta menyiapkan akun Evaluator secara otomatis. Peserta mengakses Link Public tanpa login untuk memilih kegiatan, memverifikasi NIP/NIK, serta mengunggah dokumen Inovasi/Proper beserta rincian Judul, Jangka Menengah (dilengkapi bukti foto bila statusnya Sudah Dilaksanakan), Jangka Panjang, dan Kondisi Proper Saat Ini. Super Admin dan Evaluator mengelola pemantauan sekaligus pengisian nilai wawancara lima kriteria beserta status konfirmasi melalui menu terpadu Pantau Wawancara (termasuk tautan rapat daring per tim dan unduh laporan PDF individu per peserta). Selanjutnya, sistem menghitung perbandingan secara otomatis mengacu pada Bab 6, menampilkan dasbor Ringkasan Kegiatan (Kartu Nilai Utama Evaluasi, Panduan Alur Pengelolaan Kegiatan, Ringkasan Grafik Ekspose, serta peringatan data kosong/selisih), Rekapitulasi Keberlanjutan lengkap dengan ekspor PDF, ringkasan Hasil Survei (keseluruhan untuk Super Admin dan cakupan tim untuk Evaluator), halaman Perbandingan, serta menyajikan hasil akhir pada halaman Ekspose (tab Ekspose Data untuk Admin dan Evaluator tim; tab Paparan Slide 6 salindia beserta pembahasan AI, analisis tema jawaban terbuka, serta ekspor .pptx dan PDF keseluruhan khusus Super Admin).

**1.3 Tujuan Dokumen**

- Merumuskan kebutuhan pengguna Sistem Evaluasi Pasca Pelatihan secara tertulis, jelas, dan terstruktur sebagai acuan perancangan.
- Menetapkan batas ruang lingkup sistem secara tegas guna menjaga fokus pengembangan.
- Menjadi rujukan bersama antara pengembang dan pihak instansi dalam meninjau rancangan dan hasil implementasi.
- Menjadi dasar penetapan kriteria penerimaan sistem sebagaimana dirinci pada Bab 10.

**1.4 Tujuan Sistem**

- Menyelenggarakan siklus kegiatan evaluasi pasca pelatihan secara terpadu dari pembuatan kegiatan hingga penyajian Ekspose dengan pembatasan hak akses berbasis peran.
- Menghitung komparasi hasil survei dan wawancara secara otomatis, deterministik, konsisten, dan dapat ditelusuri kembali ke rumus acuan.
- Menghasilkan lima grafik ekspose beserta salindia kesimpulan dan rekomendasi tindak lanjut (total enam salindia paparan), tabel rekap, serta keluaran presentasi .pptx dan laporan PDF resmi yang selaras dengan acuan instansi.
- Menyusun narasi Pembahasan untuk setiap salindia dengan dukungan AI berdasarkan angka agregat hasil perhitungan sistem yang terverifikasi serta analisis tema jawaban terbuka bebas data identitas.
- Menangani data yang belum tersedia secara transparan sebagai status KOSONG agar tidak terbaca sebagai nilai nol.
- Menjaga integritas data impor agar tidak dapat diubah, dihapus, atau ditimpa langsung dari antarmuka aplikasi.

**1.5 Definisi dan Singkatan**

| **Istilah / Singkatan**    | **Definisi Operasional**                                                                                                                                                                                        |
| -------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| PKA                        | Pelatihan Kepemimpinan Administrator.                                                                                                                                                                           |
| PKP                        | Pelatihan Kepemimpinan Pengawas.                                                                                                                                                                                |
| PKN                        | Pelatihan Kepemimpinan Nasional.                                                                                                                                                                                |
| Alumni                     | Peserta yang telah menyelesaikan program pelatihan dan menjadi subjek evaluasi pasca pelatihan.                                                                                                                 |
| Aksi Perubahan (Proper)    | Rancangan perubahan yang disusun peserta selama pelatihan dan dinilai ketercapaiannya pada evaluasi pasca pelatihan.                                                                                            |
| Survei                     | Kuesioner Evaluasi Pasca Pelatihan yang diisi alumni dan atasan alumni, mencakup aspek perubahan perilaku dan hasil Aksi Perubahan (sumber: berkas Olah Data).                                                  |
| Wawancara                  | Penilaian lapangan oleh tim evaluator terhadap Aksi Perubahan pada skala 0–100 (sumber: berkas Form Penilaian dan/atau input Evaluator pada aplikasi).                                                          |
| Ekspose                    | Pemaparan hasil evaluasi pasca pelatihan yang mencakup tab Ekspose Data (tabel komparasi 13 kolom) dan Paparan Slide (lima grafik batang serta satu salindia kesimpulan dan rekomendasi beserta pembahasannya). |
| Rekapitulasi Keberlanjutan | Rekap proporsi status konfirmasi keberlanjutan (YA, TIDAK, Belum dikonfirmasi) dan sebaran persentase untuk lima kriteria wawancara peserta.                                                                    |
| Kegiatan                   | Satu entitas pelaksanaan evaluasi pasca pelatihan (misalnya PKP Angkatan VII Tahun 2023 Kabupaten Bogor) yang dibuat Super Admin sebagai wadah peserta, data, tim, dan hasil.                                   |
| Tim (Pembagian Tim)        | Kelompok peserta yang ditugaskan kepada satu evaluator dengan standar 10 peserta per tim; kelebihan peserta yang tidak habis dibagi 10 didistribusikan ke tim awal (berisi 11 peserta).                         |
| L                          | Nilai rata-rata survei peserta, diperoleh dari rata-rata tiga skor hasil Aksi Perubahan dikalikan 25 sehingga berskala 0–100.                                                                                   |
| M                          | Nilai rata-rata wawancara peserta, diperoleh dari rata-rata tiga kriteria wawancara yang berpasangan dengan survei tanpa pembobotan.                                                                            |
| Total Form                 | Nilai akhir berbobot pada Form Penilaian yang menggabungkan kelima kriteria wawancara; berbeda secara konseptual dan matematis dari M.                                                                          |
| Pembahasan                 | Narasi analisis empat poin yang menyertai setiap grafik ekspose, disusun dengan dukungan AI dari angka rekap terverifikasi.                                                                                     |
| KOSONG                     | Status data yang belum tersedia; tidak diperlakukan sebagai nilai nol dan dikecualikan dari perhitungan rekap.                                                                                                  |

**2\. Gambaran Umum Sistem**

**2.1 Alur Kerja Sistem**

Proses bisnis pada Sistem Evaluasi Pasca Pelatihan dirancang melalui delapan tahapan berurutan sebagaimana dirangkum pada tabel berikut.

| **Tahap**                        | **Aktivitas / Proses**                                                                                                                                                                                                                                | **Pelaku**                                  |
| -------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------- |
| 1 — Buat Kegiatan                | Super Admin membuat kegiatan evaluasi baru melalui enam kolom isian wajib (Bab 4, UR-F-08), kemudian kegiatan ditampilkan pada Daftar Kegiatan.                                                                                                       | Super Admin                                 |
| 2 — Input Data                   | Super Admin mengimpor dua berkas Excel sumber (Olah Data dan Form Penilaian) ke dalam kegiatan. Data hasil impor bersifat baca-saja dan tidak dapat diubah di dalam sistem.                                                                           | Super Admin                                 |
| 3 — Pembagian Tim                | Sistem membagi peserta ke dalam tim evaluator dengan standar 10 peserta per evaluator (contoh: 30 peserta membentuk 3 tim; 31 peserta menghasilkan satu tim berisi 11 peserta) serta menautkan atau membuatkan akun Evaluator.                        | Sistem (otomatis) atas perintah Super Admin |
| 4 — Unggah Inovasi (Link Public) | Peserta mengakses Link Public tanpa login, memilih kegiatan, memverifikasi NIP/NIK, lalu mengunggah dokumen Inovasi/Proper beserta Judul, Jangka Menengah (termasuk bukti foto bila Sudah Dilaksanakan), Jangka Panjang, dan Kondisi Proper Saat Ini. | Peserta (tanpa login melalui Link Public)   |
| 5 — Pantau Wawancara & Penilaian | Super Admin dan Evaluator memantau progres unggahan Proper, tautan meeting daring tim, mengunduh PDF individu peserta, serta mengisi atau memperbarui nilai lima kriteria wawancara beserta bukti dan status konfirmasi per peserta.                  | Super Admin & Evaluator (sesuai tim)        |
| 6 — Ringkasan & Perbandingan     | Sistem menjalankan rumus komparasi Bab 6 secara otomatis, menyusun perbandingan L, M, Total Form, dan selisih per peserta pada menu Perbandingan, serta menampilkan dasbor Ringkasan Kegiatan dan lima grafik ringkas Ekspose.                        | Sistem (otomatis) & Super Admin             |
| 7 — Rekapitulasi & Hasil Survei  | Sistem merangkum Rekapitulasi Keberlanjutan (YA/TIDAK/Belum dikonfirmasi beserta ekspor PDF) dan Hasil Survei Alumni vs Atasan (keseluruhan serta analisis tema terbuka untuk Super Admin; cakupan tim khusus untuk Evaluator).                       | Super Admin & Evaluator (sesuai tim)        |
| 8 — Ekspose                      | Sistem menyajikan tab Ekspose Data 13 kolom (keseluruhan bagi Super Admin; khusus tim bagi Evaluator) serta tab Paparan Slide (lima grafik, salindia kesimpulan, pembahasan AI, dan ekspor .pptx/PDF keseluruhan) khusus Super Admin.                 | Super Admin & Evaluator (Ekspose Data Tim)  |

Keluaran utama yang digunakan pada forum pemaparan ekspose adalah enam salindia paparan (lima grafik batang beserta satu salindia kesimpulan dan rekomendasi) yang seluruh narasi pembahasannya ditarik dari satu sumber perhitungan terpadu dan dapat diekspor langsung menjadi berkas PowerPoint (.pptx) maupun laporan PDF.

**2.2 Pengguna dan Pemangku Kepentingan**

Sistem menerapkan autentikasi berbasis Email, NIP, Username tim, atau Nama Evaluator beserta Kata Sandi serta pembatasan hak akses berbasis peran. Akun Super Admin disediakan pada saat instalasi awal; akun Evaluator dibuat otomatis saat impor/pembagian tim atau secara manual oleh Super Admin dengan sandi awal yang wajib diganti saat masuk pertama; pengelolaan, pratinjau sandi dari vault terenkripsi, dan reset sandi dikelola oleh Super Admin melalui menu Kelola Evaluator. Selain dua peran terautentikasi tersebut, peserta mengakses fitur unggah dokumen melalui Link Public tanpa login.

| **Pihak**                | **Kedudukan**      | **Tanggung Jawab Utama**                                                                                                                                                                                                                    |
| ------------------------ | ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Super Admin              | Pengelola Kegiatan | Membuat kegiatan evaluasi, mengimpor dua berkas Excel, menjalankan pembagian tim, mengelola akun Evaluator, memantau progres wawancara, meninjau hasil survei & keberlanjutan, serta mengelola dan mengekspor Ekspose.                      |
| Evaluator (Tim Assessor) | Penilai Wawancara  | Memantau peserta binaannya melalui Pantau Wawancara, mengisi nilai wawancara beserta bukti dan status konfirmasi per peserta, mengunduh PDF peserta tim, serta meninjau Rekapitulasi Keberlanjutan, Hasil Survei Tim, dan Ekspose Data Tim. |
| Peserta / Alumni         | Subjek Evaluasi    | Mengunggah dokumen Inovasi/Proper melalui Link Public (pilih kegiatan, verifikasi NIP/NIK, lengkapi formulir inovasi, unggah berkas). Pengisian survei dilakukan di luar sistem dan masuk melalui berkas Olah Data.                         |
| Atasan Alumni            | Responden Survei   | Mengisi kuesioner survei penilaian terhadap peserta di luar sistem; data masuk melalui berkas Olah Data dan tidak diinput langsung ke aplikasi.                                                                                             |

**3\. Batasan, Asumsi, dan Tata Kelola Data**

**3.1 Batasan Teknis**

| **Aspek**                 | **Ketentuan Perancangan**                                                                                                                                                                                                                                                                                                                                                                           |
| ------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Tumpukan Teknologi        | Aplikasi web dibangun menggunakan Next.js (App Router) dan TypeScript, Prisma ORM sebagai penghubung basis data, visualisasi grafik antarmuka serta Chart.js untuk salindia ekspose, pptxgenjs untuk ekspor PowerPoint (.pptx), serta modul generator PDF 1.4 murni Node.js tanpa ketergantungan eksternal dengan tampilan penuh warna putih (_light mode_) dan tipografi tabel Inter tabular-nums. |
| Basis Data                | Skema Prisma dirancang portabel untuk mendukung PostgreSQL (Neon PostgreSQL dengan ekstensi pg_trgm) pada lingkungan produksi serta SQLite pada lingkungan pengembangan lokal.                                                                                                                                                                                                                      |
| Lingkungan Operasional    | Sistem dirancang berjalan sebagai aplikasi web responsif (desktop hingga seluler) yang dapat diakses melalui peramban modern pada lingkungan lokal maupun peladen (hosting) produksi yang ditetapkan instansi.                                                                                                                                                                                      |
| Autentikasi dan Otorisasi | Login menggunakan Email, NIP, Username, atau Nama Evaluator beserta Kata Sandi dengan pembatasan peran Super Admin dan Evaluator serta isolasi data per tim. Link Public tidak memerlukan login dan menggunakan verifikasi NIP/NIK untuk pencocokan peserta.                                                                                                                                        |
| Kunci Layanan AI          | Kunci API Gemini disimpan pada berkas variabel lingkungan (.env) sebagai GEMINI_API_KEY dan tidak diperkenankan disimpan pada kode sumber maupun repositori.                                                                                                                                                                                                                                        |

**3.2 Asumsi**

- Kedua berkas Excel masukan (Olah Data dan Form Penilaian) telah disiapkan dan terisi sebelum proses impor; sistem membaca serta membandingkan data tanpa memvalidasi kebenaran substansi jawaban di luar sistem.
- Data uji acuan yang digunakan pada tahap pengujian awal adalah data PKP Angkatan VII Tahun 2023 Kabupaten Bogor sebanyak 30 peserta.
- Sistem dirancang mendukung multi-kegiatan (PKA, PKP, dan PKN) dengan struktur impor berkas dan alur pengolahan yang seragam.
- Apabila terdapat perbedaan nilai wawancara antarberkas untuk peserta yang sama, berkas Form Penilaian ditetapkan sebagai sumber kebenaran utama dan setiap selisih ditampilkan sebagai daftar peringatan agar dapat ditelusuri.
- Pembagian tim mengikuti standar 10 peserta per evaluator; apabila jumlah peserta tidak habis dibagi 10, kelebihan peserta didistribusikan secara deterministik ke tim awal (misalnya 31 peserta menjadi 11, 10, 10; 32 peserta menjadi 11, 11, 10).

**3.3 Aturan Data dan Kerahasiaan**

- **Status Nomor Induk Pegawai (NIP):** NIP merupakan data publik di lingkungan aparatur sehingga diizinkan digunakan di dalam pengelolaan data sistem.
- **Pembatasan Tampilan NIP:** NIP ditampilkan pada antarmuka kerja internal (Daftar Peserta, Pantau Wawancara, Perbandingan, dan tab Ekspose Data beserta laporan PDF Ekspose), namun disembunyikan sepenuhnya dari Paparan Slide Ekspose (6 salindia), berkas .pptx, serta layanan AI eksternal.
- **Keamanan Kredensial Evaluator (_Password Vault_):** Kata sandi awal maupun hasil reset akun Evaluator di-hash untuk autentikasi dan salinannya disimpan terenkripsi (_password vault_) agar hanya Super Admin yang dapat melihat, menyalin, atau mereset melalui halaman Kelola Evaluator.
- **Verifikasi pada Link Public:** NIP/NIK pada Link Public hanya digunakan untuk pencocokan identitas peserta; nama dan status dokumen tampil otomatis setelah verifikasi berhasil, dan unggahan baru otomatis menggantikan dokumen lama.
- **Sanitasi Data ke AI:** Layanan AI hanya menerima angka rekap agregat per rentang nilai; nama peserta dan NIP dilarang dikirim ke layanan eksternal AI.
- **Ketertelusuran Sumber Nilai:** Setiap nilai survei dan wawancara menyimpan atribut sumber asalnya (Form, Ekspose, atau Jawaban) guna menjamin ketertelusuran audit.
- **Integritas Data Impor:** Data hasil impor Excel bersifat baca-saja di dalam aplikasi; perbaikan kesalahan sumber dilakukan pada berkas Excel sebelum diimpor ulang. Nilai wawancara yang diinput Evaluator tampil dan dapat diperbarui melalui formulir per peserta.

**4\. Kebutuhan Fungsional**

Kebutuhan fungsional sistem dikelompokkan ke dalam dua kategori utama, yaitu kebutuhan inti perhitungan (UR-F-01 hingga UR-F-06) dan kebutuhan alur operasional aplikasi (UR-F-07 hingga UR-F-20), ditambah rincian fitur pendukung pada Subbab 4.3.

**4.1 Kebutuhan Inti Perhitungan**

| **Kode**    | **Tahap**     | **Deskripsi Kebutuhan**                                                                                                                                                                                                                                                                                                                                                                                                                                                              | **Prioritas** |
| ----------- | ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------- |
| **UR-F-01** | Input Data    | Sistem harus mampu mengimpor berkas Excel Olah Data yang memuat jawaban survei peserta beserta jabatan (pelatihan dan saat ini) serta instansi.                                                                                                                                                                                                                                                                                                                                      | Wajib         |
| **UR-F-02** | Input Data    | Sistem harus menerima berkas opsional kedua berupa Form Penilaian sebagai sumber nilai Teknik Komunikasi (sel H33 tiap lembar; nilai total pada J34). Sistem mengenali dan menukar urutan berkas otomatis saat dua berkas diunggah bersamaan. Olah Data wajib tersedia sebagai data induk; impor ditolak bila hanya Form Penilaian yang diunggah. Jika Form Penilaian tidak dilampirkan, nilai Teknik Komunikasi dan Total Form wajib berstatus KOSONG tanpa perkiraan.              | Wajib         |
| **UR-F-03** | Perbandingan  | Sistem harus menghitung nilai L, M, Total Form berbobot, selisih (M − L), serta kategori rentang L dan M untuk setiap peserta di sisi server secara konsisten mengikuti rumus pada Bab 6.                                                                                                                                                                                                                                                                                            | Wajib         |
| **UR-F-04** | Perbandingan  | Sistem harus menyajikan tabel perbandingan per peserta memuat kolom Jabatan & Instansi, Nilai Survei (L), Nilai Wawancara (M), Total Form (ditampilkan dengan label 'Nilai Akhir Berbobot' pada antarmuka), Selisih, serta status kelengkapan pada menu Perbandingan dan Ekspose Data sebagai keluaran langsung UR-F-03.                                                                                                                                                             | Wajib         |
| **UR-F-05** | Perbandingan  | Sistem harus menyusun rekap jumlah peserta per rentang nilai dan menampilkan lima grafik batang beserta tabel rekapnya secara seragam dengan salindia 5 hingga 9 presentasi ekspose, ditambah salindia ke-6 Kesimpulan dan Rekomendasi Tindak Lanjut.                                                                                                                                                                                                                                | Wajib         |
| **UR-F-06** | Penjelasan AI | Sistem harus mengirimkan angka rekap agregat per rentang (tanpa nama dan tanpa NIP) ke layanan AI untuk menghasilkan narasi Pembahasan empat poin bergaya salindia ekspose pada enam salindia (lima grafik + salindia kesimpulan). Keluaran AI diverifikasi terhadap empat angka kunci; jika gagal, sistem beralih ke templat deterministik. Pembahasan disimpan, dapat disunting manual, mendukung antrean pembuatan asinkron (AiJob), serta dibatasi pada kelengkapan data >= 80%. | Wajib         |

**4.2 Kebutuhan Alur Operasional Aplikasi**

| **Kode**    | **Tahap**                            | **Deskripsi Kebutuhan**                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | **Prioritas** |
| ----------- | ------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------- |
| **UR-F-07** | Autentikasi dan Peran                | Sistem harus menyediakan login berbasis Email, NIP, Username tim, atau Nama Evaluator beserta Kata Sandi dengan pembatasan peran (Super Admin dan Evaluator). Setiap peran hanya dapat mengakses menu dan data sesuai kewenangannya. Akun Super Admin dibuat saat instalasi; akun Evaluator dibuat otomatis saat impor/pembagian tim atau manual oleh Super Admin dengan sandi awal yang wajib diganti saat login pertama (mustChangePassword), dilengkapi vault sandi terenkripsi bagi Super Admin untuk melihat, menyalin, mereset, atau menonaktifkan akun.                                                                                                    | Wajib         |
| **UR-F-08** | Buat Kegiatan                        | Super Admin harus dapat membuat kegiatan evaluasi baru melalui formulir berisi enam atribut wajib: Nama Kegiatan, Jenis Pelatihan (PKP, PKA, atau PKN), Penyelenggara, Lokasi, Tanggal Mulai, dan Tanggal Selesai.                                                                                                                                                                                                                                                                                                                                                                                                                                                | Wajib         |
| **UR-F-09** | Daftar Kegiatan                      | Sistem harus menampilkan Daftar Kegiatan. Memilih satu kegiatan mengarahkan Super Admin ke dasbor Ringkasan Kegiatan dan mengarahkan Evaluator langsung ke Pantau Wawancara sesuai cakupan timnya.                                                                                                                                                                                                                                                                                                                                                                                                                                                                | Wajib         |
| **UR-F-10** | Input Data                           | Super Admin harus dapat mengimpor berkas Olah Data dan Form Penilaian ke kegiatan terpilih. Setelah proses impor selesai, data impor dikunci agar tidak dapat diubah dari dalam sistem; selisih antara Form Penilaian dan lembar Ekspose ditampilkan dalam daftar peringatan pada Input Data.                                                                                                                                                                                                                                                                                                                                                                     | Wajib         |
| **UR-F-11** | Pembagian Tim                        | Sistem harus membagi peserta ke tim evaluator dengan standar 10 peserta per tim, mendukung tiga mode pembagian: mengikuti kolom Excel, otomatis 10 peserta per tim, dan acak; kelebihan peserta didistribusikan ke tim awal, serta menautkan atau membuatkan akun Evaluator bagi tiap tim.                                                                                                                                                                                                                                                                                                                                                                        | Wajib         |
| **UR-F-12** | Link Public — Unggah Inovasi/Proper  | Sistem harus menyediakan halaman publik tanpa login dalam tiga tahap: (1) Pilih Kegiatan, (2) Verifikasi NIP/NIK (nama dan status dokumen tampil otomatis), dan (3) Unggah Dokumen Inovasi/Proper (PDF, Word, PowerPoint, Excel, ZIP, atau RAR maksimal 3 MB; berkas gambar PNG/JPG ditolak pada kolom dokumen Proper). Formulir memuat Judul Inovasi/Proper, Jangka Menengah (milestone serta bukti foto maksimal 3 MB khusus status 'Sudah Dilaksanakan'), Jangka Panjang, dan Kondisi Proper Saat Ini. Dokumen lama otomatis terganti setelah unggahan baru berhasil.                                                                                          | Wajib         |
| **UR-F-13** | Wawancara — Pengisian Nilai          | Super Admin dan Evaluator harus dapat membuka formulir penilaian per peserta (dengan isolasi peserta tim bagi Evaluator), melihat kartu skor Survei (L) sekaligus tabel Jawaban Survei skala 1–4 & konversi 100 untuk tiga butir Aksi Perubahan (L4_01..L4_03), pratinjau bukti Inovasi/Proper (termasuk foto bukti), mengisi/memperbarui nilai wawancara skala 0–100 untuk lima kriteria, mengisi 'Hasil wawancara & bukti', serta memilih Status Konfirmasi (Belum Konfirmasi, YA, TIDAK). Status peserta dinyatakan Selesai apabila Proper terunggah serta ditandai selesai atau empat kriteria inti (menengah, jangkaPanjang, seluruhTujuan, manfaat) terisi. | Wajib         |
| **UR-F-14** | Pantau Wawancara                     | Sistem harus menyediakan satu menu terpadu Pantau Wawancara (/pantau-wawancara; rute lama /wawancara otomatis diarahkan ke halaman ini) memuat tabel peserta (Jabatan & Instansi, Tim, nilai Survei L, Wawancara M, Akhir Berbobot, sisa kriteria belum diisi, status Proper/Selesai), filter Tim & Status (termasuk 'Ada Nilai Kosong'), tombol 'Buka Form' ke formulir wawancara, tombol 'Unduh PDF' laporan individu per peserta, serta editor tautan rapat daring Zoom/Meet tim (Admin) dan pintasan + empat kartu statistik tim (Evaluator).                                                                                                                 | Wajib         |
| **UR-F-15** | Ringkasan Kegiatan (Dasbor)          | Di dalam halaman Ringkasan Kegiatan (Super Admin), sistem harus menampilkan kartu Nilai Utama Evaluasi beserta tiga kartu metrik ringkas, diikuti Panduan Alur Pengelolaan Kegiatan (4 tahap), Ringkasan Grafik untuk Ekspose (5 grafik ringkas), banner status kelengkapan wawancara menuju Pantau Wawancara, serta banner ringkas peringatan selisih impor Excel menuju Impor Olah Data (tanpa duplikasi tabel daftar peserta yang sudah tersedia di Ekspose Data/Perbandingan).                                                                                                                                                                                | Wajib         |
| **UR-F-16** | Hasil Survei (Keseluruhan & Tim)     | Sistem harus menyajikan halaman Hasil Survei sesuai peran: bagi Super Admin menampilkan Hasil Survei Keseluruhan dalam lima kelompok kuesioner perbandingan Alumni vs Atasan (Perubahan Perilaku Bab 6.7, Dampak & Kontribusi, Hasil Aksi Perubahan, Faktor Dukungan, Faktor Kendala), sebaran instansi, metode pelaksanaan, audit mutasi jabatan, dan AI analisis tema jawaban terbuka; bagi Evaluator menampilkan Hasil Survei Tim (4 kartu statistik tim, grafik 3 indikator skala 1–4, serta status pengisian Alumni dan Atasan khusus peserta timnya).                                                                                                       | Wajib         |
| **UR-F-17** | Ekspose (Data & Paparan Slide)       | Sistem harus menyajikan halaman Ekspose sesuai peran: tab Ekspose Data (tabel 13 kolom lengkap disertai pencarian, filter, dan ekspor PDF) terbuka bagi Super Admin untuk seluruh peserta serta bagi Evaluator khusus peserta timnya; sedangkan tab Paparan Slide (lima grafik batang + salindia ke-6 Kesimpulan & Rekomendasi, Pembahasan AI, modal konfirmasi data belum lengkap, serta ekspor .pptx dan PDF keseluruhan) hanya dapat diakses oleh Super Admin.                                                                                                                                                                                                 | Wajib         |
| **UR-F-18** | Rekapitulasi Keberlanjutan           | Sistem harus menyediakan halaman Rekapitulasi Keberlanjutan yang menampilkan proporsi konfirmasi YA, TIDAK, dan Belum Dikonfirmasi untuk kelima kriteria wawancara, rata-rata persentase jawaban YA, sebaran kategori persentase YA (Kurang 0–25%, Cukup >25–50%, Baik >50–75%, Sangat Baik >75–100%), serta tombol Unduh PDF Rekapitulasi (cakupan penuh bagi Super Admin dan terisolasi per tim bagi Evaluator).                                                                                                                                                                                                                                                | Wajib         |
| **UR-F-19** | Ekspor .pptx dan Laporan PDF         | Sistem harus mampu mengekspor keluaran resmi berupa berkas presentasi PowerPoint asli (.pptx) 6 salindia Ekspose (Super Admin), laporan PDF Ekspose keseluruhan lanskap 13 kolom + paparan slide (Super Admin), laporan PDF Ekspose individu per peserta melalui Pantau Wawancara (Super Admin dan Evaluator tim), serta laporan PDF Rekapitulasi Keberlanjutan.                                                                                                                                                                                                                                                                                                  | Wajib         |
| **UR-F-20** | Antrean AI, Pengaman, & Tema Terbuka | Sistem harus menyediakan antrean pekerjaan AI asinkron (AiJob) untuk membangkitkan narasi enam salindia sekaligus (dapat dipantau progresnya dan dibatalkan), modal konfirmasi apabila masih ada data peserta yang kosong saat ekspor atau generasi AI (AI_MIN_COMPLETENESS_PCT = 80%), serta fitur AI Analisis Tema Jawaban Terbuka (_Kendala Survei_, _Faktor Dukungan_, _Catatan Wawancara_) dengan penyaringan data identitas pribadi (PII) di server.                                                                                                                                                                                                        | Tambahan      |

**4.3 Fitur Pendukung Tambahan**

Selain kebutuhan inti pada Subbab 4.1 dan 4.2, sistem dirancang menyediakan fitur pendukung berikut. Operasi tambah, ubah, dan hapus data peserta serta entri survei manual dinonaktifkan (mengembalikan HTTP 403) demi menjaga aturan baca-saja data impor (UR-F-10 dan UR-N-07).

| **Fitur Pendukung**                | **Fungsi**                                                                                                                                               | **Klasifikasi Ruang Lingkup**      |
| ---------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------- |
| Ringkasan Kegiatan (Dasbor)        | Menampilkan Nilai Utama Evaluasi, Panduan Alur 4 tahap, Ringkasan Grafik Ekspose, serta banner status data kosong dan selisih impor.                     | Pendukung                          |
| Data Peserta (Baca-Saja)           | Menampilkan daftar peserta hasil impor tanpa tombol tambah, ubah, atau hapus manual (diblokir HTTP 403). Perbaikan data dilakukan via impor ulang Excel. | Pembatasan Integritas              |
| Formulir Input Nilai Manual        | Memungkinkan Evaluator dan Super Admin mengisi atau memperbarui nilai wawancara per peserta pada formulir UR-F-13; entri survei manual diblokir.         | Terintegrasi dengan UR-F-13        |
| Ekspor CSV, .pptx, dan Laporan PDF | Mengekspor tabel perbandingan ke CSV, menghasilkan salindia .pptx resmi, PDF Ekspose keseluruhan/individu, serta PDF Rekapitulasi Keberlanjutan.         | Pendukung (UR-F-19)                |
| Penyimpanan 30 Pertanyaan Perilaku | Menyimpan jawaban 30 pertanyaan perubahan perilaku saat impor dan menghitung rata-rata per pertanyaan (Bab 6.7).                                         | Pendukung (di luar komparasi inti) |

**5\. Kebutuhan Data**

**5.1 Entitas Kegiatan dan Peserta**

| **Entitas Data**       | **Rincian Atribut**                                                                                                                                                                                                                                     | **Sumber Data**                                                                   |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| Kegiatan               | Nama Kegiatan, Jenis Pelatihan (PKP, PKA, atau PKN), Penyelenggara, Lokasi, Tanggal Mulai, dan Tanggal Selesai.                                                                                                                                         | Diinput Super Admin melalui UR-F-08.                                              |
| Peserta Kegiatan       | Nama peserta, jabatan pelatihan dan jabatan saat ini (mutasi jabatan), instansi, metode pelaksanaan, serta NIP/NIK untuk kebutuhan pencocokan identitas.                                                                                                | Diimpor dari berkas Olah Data (UR-F-01 / UR-F-10).                                |
| Tim Evaluator          | Pemetaan peserta ke evaluator dengan standar 10 peserta per tim (kelebihan didistribusikan ke tim awal).                                                                                                                                                | Dihasilkan sistem pada UR-F-11.                                                   |
| Dokumen Inovasi/Proper | Judul Inovasi/Proper, Jangka Menengah (milestone, status pelaksanaan, foto bukti khusus Sudah Dilaksanakan maks. 3 MB), Jangka Panjang, Kondisi Proper Saat Ini, serta berkas lampiran Proper (PDF, Word, PowerPoint, Excel, ZIP, atau RAR maks. 3 MB). | Diunggah peserta melalui Link Public (UR-F-12).                                   |
| Nilai Wawancara        | Lima kriteria wawancara per peserta (Target Jangka Menengah, Target Jangka Panjang, Seluruh Tujuan, Manfaat, dan Teknik Komunikasi) berskala 0–100, status konfirmasi keberlanjutan (BELUM_KONFIRMASI/YA/TIDAK), serta deskripsi bukti.                 | Diimpor dari Form Penilaian (UR-F-02) dan/atau diinput Evaluator/Admin (UR-F-13). |

**5.2 Berkas Masukan dan Acuan Keluaran**

| **Berkas**                        | **Cakupan Data yang Dibaca Sistem**                                                                                                                                                     |
| --------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| (a) Berkas Olah Data (.xlsx)      | Lembar Jawaban memuat skor survei; lembar OlahData memuat rata-rata perubahan perilaku; lembar Ekspose memuat nilai wawancara versi ekspose, skor survei, rentang, serta nilai L dan M. |
| (b) Berkas Form Penilaian (.xlsx) | Memuat lembar kerja per peserta yang masing-masing berisi lima nilai kriteria wawancara beserta deskripsi, Nilai Akhir per kriteria, Nilai Total, dan nilai Teknik Komunikasi.          |
| Acuan Format Keluaran (.pptx)     | Salindia 5 hingga 9 pada berkas presentasi ekspose menjadi acuan tata letak lima grafik batang beserta narasi pembahasannya.                                                            |

Kedua berkas Excel masukan disiapkan di luar sistem oleh pengelola BPSDM. Sistem bertugas membaca dan mengolahnya tanpa menyediakan fitur pembuatan berkas mentah; setelah diimpor, data tidak dapat diubah di dalam sistem (UR-F-10).

**5.3 Keluaran Perhitungan**

| **Keluaran**                                  | **Komponen Data**                                                                                                                                                    | **Pemanfaatan**                                                                                                           |
| --------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| 1\. Perbandingan per Peserta                  | Nilai L, M, Total Form, selisih (M − L), serta rentang L dan M yang seluruhnya dihitung otomatis oleh server.                                                        | Tabel perbandingan peserta (UR-F-04) dan pratinjau Evaluator.                                                             |
| 2\. Rekap Lima Grafik                         | Distribusi jumlah peserta pada lima rentang nilai (0, 1–25, 26–50, 51–75, 76–100) untuk survei dan wawancara pada kelima grafik.                                     | Lima grafik ekspose (UR-F-05), Ringkasan Grafik (UR-F-15), dan masukan AI (UR-F-06).                                      |
| 3\. Narasi Pembahasan                         | Teks analisis empat poin per salindia (lima grafik + salindia kesimpulan & rekomendasi) disertai metadata sumber pembuatannya (AI, templat, atau suntingan manual).  | Penjelasan pendamping grafik pada Paparan Slide Ekspose serta ekspor .pptx/PDF (tersimpan agar tidak memanggil ulang AI). |
| 4\. Rekapitulasi Keberlanjutan & Tema Terbuka | Rekap status konfirmasi YA/TIDAK/Belum dikonfirmasi + sebaran persentase pada 5 kriteria, serta klaster tema jawaban terbuka (Kendala, Dukungan, Catatan Wawancara). | Halaman Rekapitulasi Keberlanjutan + PDF (UR-F-18) serta Hasil Survei & Slide 6 Kesimpulan (UR-F-16, UR-F-20).            |

Kuesioner survei terdiri atas 47 item bernomor, namun hanya tiga item hasil Aksi Perubahan yang dibandingkan langsung dengan wawancara karena memiliki pasangan kriteria yang identik: target jangka panjang, ketercapaian seluruh tujuan, dan manfaat Aksi Perubahan (pemetaan lengkap pada Lampiran B).

**6\. Aturan Perhitungan**

Bab ini menetapkan aturan perhitungan komparatif (Tahap 6 pada Bab 2.1) menggunakan metode kuantitatif deskriptif komparatif. Seluruh rumus bersifat deterministik—masukan yang identik selalu menghasilkan keluaran yang sama persis tanpa melibatkan pembelajaran mesin atau estimasi AI.

**6.1 Konversi Skala Jawaban Survei**

Tahap pertama seluruh perhitungan adalah mengonversi jawaban survei berbentuk teks ke dalam skor numerik skala Likert empat tingkat sebagai berikut.

| **Jawaban Teks** | **Skor Numerik** |
| ---------------- | ---------------- |
| Sangat Sesuai    | 4                |
| Sesuai           | 3                |
| Kurang Sesuai    | 2                |
| Tidak Sesuai     | 1                |

**6.2 Nilai Rata-Rata Survei (L)**

Nilai L merupakan rata-rata tiga skor hasil Aksi Perubahan yang dikalikan 25 untuk menyetarakan skala survei (1–4) dengan skala wawancara (0–100). Konversi ini memetakan skor 4 menjadi 100, skor 3 menjadi 75, skor 2 menjadi 50, dan skor 1 menjadi 25.

**Rumus L:** L = (skor target jangka panjang + skor seluruh tujuan + skor manfaat) ÷ 3 × 25

**6.3 Nilai Rata-Rata Wawancara (M)**

Nilai M merupakan rata-rata aritmetika tanpa bobot dari tiga kriteria wawancara yang berpasangan dengan item survei, yaitu target jangka panjang, seluruh tujuan, dan manfaat. Nilai target jangka menengah dan Teknik Komunikasi tidak dimasukkan ke dalam M, namun tetap disimpan untuk perhitungan Total Form.

**Rumus M:** M = (nilai jangka panjang + nilai seluruh tujuan + nilai manfaat) ÷ 3

**6.4 Nilai Akhir Berbobot (Total Form)**

Total Form merupakan nilai akhir berbobot yang menggabungkan kelima kriteria wawancara pada Form Penilaian dan tidak boleh dipertukarkan dengan M. Bobot terbesar berada pada kriteria Manfaat Aksi Perubahan (30%) dan bobot terkecil pada Teknik Komunikasi (10%).

| **Kriteria Wawancara** | **Bobot** |
| ---------------------- | --------- |
| Target Jangka Menengah | 20%       |
| Target Jangka Panjang  | 20%       |
| Seluruh Tujuan         | 20%       |
| Manfaat Aksi Perubahan | 30%       |
| Teknik Komunikasi      | 10%       |

**Rumus Total Form:** Total Form = (menengah × 20%) + (jangka panjang × 20%) + (seluruh tujuan × 20%) + (manfaat × 30%) + (komunikasi × 10%)

Nilai rata-rata wawancara yang ditampilkan pada grafik ekspose adalah M, bukan Total Form. Perbedaan nilai antara keduanya bersifat wajar karena cakupan kriteria dan pembobotannya berbeda. Pada antarmuka aplikasi, Total Form ditampilkan dengan label 'Nilai Akhir Berbobot'.

**6.5 Selisih dan Pengelompokan Rentang Nilai**

Selisih dihitung sebagai M dikurangi L. Selisih bernilai positif menandakan penilaian evaluator lebih tinggi daripada penilaian diri peserta, sedangkan selisih negatif menunjukkan kondisi sebaliknya. Setiap nilai L dan M diklasifikasikan ke dalam lima rentang nilai berikut.

| **Rentang Nilai** | **Interpretasi Kategori**               |
| ----------------- | --------------------------------------- |
| 0                 | Nilai nol persis.                       |
| 1–25              | Sangat rendah (termasuk skor survei 1). |
| 26–50             | Rendah.                                 |
| 51–75             | Dominan atau menengah ke atas.          |
| 76–100            | Optimal atau tinggi.                    |

**Ketentuan Koreksi Rumus Rentang:** Pada berkas Excel acuan sebelumnya terdapat kekeliruan logika pada cabang terakhir rumus, yakni tertulis IF(C2=4, "1-25", 0) padahal seharusnya IF(C2=1, "1-25", 0) sehingga skor 1 terbaca sebagai 0. Sistem wajib menerapkan logika yang benar agar skor 1 masuk ke rentang 1–25.

**6.6 Rekap dan Lima Grafik Ekspose**

Sistem mengelompokkan jumlah peserta pada setiap rentang nilai untuk membentuk lima grafik batang ekspose:

- **Grafik 1 —** Perbandingan wawancara target jangka menengah terhadap target jangka panjang.
- **Grafik 2 —** Perbandingan survei terhadap wawancara pada aspek target jangka panjang.
- **Grafik 3 —** Perbandingan survei terhadap wawancara pada aspek ketercapaian seluruh tujuan.
- **Grafik 4 —** Perbandingan survei terhadap wawancara pada aspek manfaat Aksi Perubahan.
- **Grafik 5 —** Perbandingan nilai keseluruhan survei (L) terhadap wawancara (M).

Rekap acuan pengujian pada dataset contoh PKP 30 peserta (urutan rentang 0, 1–25, 26–50, 51–75, 76–100) ditetapkan sebagai tolok ukur kriteria penerimaan pada Bab 10:

| **Grafik**             | **Rekap Survei**    | **Rekap Wawancara (Form Penilaian)**                      |
| ---------------------- | ------------------- | --------------------------------------------------------- |
| 1 — Menengah / Panjang | —                   | Menengah \[0, 0, 7, 11, 11\]; Panjang \[0, 0, 7, 12, 10\] |
| 2 — Jangka Panjang     | \[0, 0, 5, 19, 6\]  | \[0, 0, 7, 12, 10\]                                       |
| 3 — Seluruh Tujuan     | \[0, 0, 4, 20, 6\]  | \[0, 0, 7, 9, 13\]                                        |
| 4 — Manfaat            | \[0, 0, 1, 19, 10\] | \[0, 1, 7, 6, 15\]                                        |
| 5 — Keseluruhan L / M  | \[0, 0, 1, 17, 12\] | \[0, 1, 6, 15, 7\]                                        |

Pada dataset acuan tersebut, total responden survei berjumlah 30 peserta sedangkan wawancara berjumlah 29 peserta karena satu peserta tidak memiliki nilai wawancara. Selisih jumlah responden ini valid dan wajib dipertahankan. Apabila ditemukan perbedaan nilai wawancara antara Form Penilaian dan lembar Ekspose, sistem memakai nilai Form Penilaian dan menyajikan selisihnya sebagai daftar peringatan.

**6.7 Perhitungan Aspek Perubahan Perilaku**

Sebanyak 30 pertanyaan perubahan perilaku tidak dibandingkan per individu terhadap wawancara karena wawancara berfokus pada hasil Aksi Perubahan, bukan sikap perilaku (seperti taat hukum, integritas, berpikir kreatif, kerja tim, dan literasi digital). Kelompok pertanyaan ini dihitung sebagai rata-rata per pertanyaan dari seluruh peserta; misalnya, bila 18 peserta menjawab Sesuai (3) dan 12 menjawab Sangat Sesuai (4), maka rata-ratanya adalah (18 × 3 + 12 × 4) ÷ 30 = 3,4. Aspek ini berada di luar komparasi inti.

**6.8 Aturan Penanganan Data Kosong**

- Nilai yang belum tersedia dinyatakan berstatus KOSONG dan disimpan sebagai nilai null pada basis data, bukan angka nol.
- Peserta tanpa data wawancara memiliki nilai M dan Total Form berstatus KOSONG, namun nilai L tetap dihitung apabila data surveinya tersedia.
- Peserta dengan nilai wawancara kosong dikecualikan dari rekap distribusi wawancara.
- Sistem dilarang mengisi data kosong menggunakan nilai perkiraan, rata-rata peserta lain, maupun konstanta apa pun.

_Catatan konseptual: dalam literatur evaluasi pelatihan model Kirkpatrick, perubahan perilaku dikenal sebagai Level 3 (perilaku) dan hasil Aksi Perubahan sebagai Level 4 (hasil). Istilah operasional dipertahankan pada badan dokumen ini agar langsung selaras dengan terminologi kerja di BPSDM._

**7\. Penjelasan Berbantuan AI**

Bab ini mengatur mekanisme fitur Penjelasan AI yang bertugas menyusun narasi pembahasan berdasarkan hasil komparasi data yang telah dihitung secara deterministik oleh sistem.

**Prinsip Arsitektur AI:** Alur yang berlaku adalah HASIL PERBANDINGAN DATA → AI MENYUSUN NARASI PENJELASAN. AI tidak melakukan perhitungan numerik dan tidak membaca berkas Excel. Seluruh angka dihitung oleh sistem mengacu pada Bab 6; peran AI terbatas pada perumusan kalimat pembahasan yang terverifikasi serta pengelompokan tema jawaban terbuka bebas data identitas.

**7.1 Struktur Narasi Pembahasan**

Setiap narasi Pembahasan grafik tersusun atas empat poin baku yang mengikuti struktur salindia ekspose resmi (Grafik 1 s.d. 5), ditambah Salindia 6 berisi ringkasan kesimpulan dan hingga tiga poin rekomendasi tindak lanjut:

- **Poin 1 — Konsentrasi Penilaian:** Menyimpulkan kecenderungan konsentrasi penilaian kedua instrumen pada rentang nilai tinggi sesuai data rekap.
- **Poin 2 — Rentang Optimal (76–100):** Membandingkan jumlah peserta pada rentang tertinggi antara hasil survei dan wawancara.
- **Poin 3 — Rentang Dominan (51–75):** Membandingkan distribusi jumlah peserta pada rentang dominan dari kedua sumber.
- **Poin 4 — Rentang Rendah (26–50):** Mengidentifikasi jumlah peserta pada rentang rendah yang memerlukan perhatian lebih lanjut.

**7.2 Mekanisme Kerja dan Validasi Angka**

- **Masukan Terbatas:** Sistem hanya mengirimkan data rekap agregat per rentang dari grafik terkait; nama peserta dan NIP tidak pernah dikirim ke layanan AI. Pada analisis tema jawaban terbuka (_Kendala Survei_, _Faktor Dukungan_, dan _Catatan Wawancara_), teks dibersihkan dari pola identitas pribadi (PII) sebelum dan sesudah pemanggilan AI.
- **Model dan Konfigurasi:** Menggunakan model Google Gemini dengan kunci API yang dibaca dari berkas .env lokal. Apabila kunci tidak tersedia, sistem menonaktifkan pemanggilan AI dan menggunakan templat cadangan.
- **Verifikasi Deterministik:** Setiap teks keluaran AI untuk salindia grafik diperiksa otomatis terhadap empat angka kunci, yakni jumlah peserta pada rentang 76–100 dan 51–75 untuk survei maupun wawancara. Keempat angka tersebut wajib muncul persis di dalam teks.
- **Mekanisme Cadangan Otomatis & Pengaman Kelengkapan:** Apabila salah satu angka kunci gagal terverifikasi, hasil AI dibuang dan digantikan otomatis oleh templat berbasis angka rekap sehingga akurasi angka tetap terjamin. Pembangkitan AI juga mensyaratkan kelengkapan data minimum 80% (AI_MIN_COMPLETENESS_PCT = 80) dan menampilkan modal konfirmasi apabila masih ada data wawancara yang kosong saat ekspor atau pembangkitan AI.
- **Antrean Pekerjaan Asinkron (AiJob) & Penyimpanan Hasil:** Pembangkitan masal enam salindia berjalan secara bertahap melalui antrean pekerjaan asinkron (AiJob) yang dapat dipantau dan dibatalkan, lalu narasi tersimpan di basis data agar halaman Ekspose tidak memanggil layanan AI secara berulang saat dibuka.
- **Kebijakan Regenerasi & Bukti:** Narasi Pembahasan tidak diregenerasi otomatis setiap kali peserta mengunggah bukti; kelengkapan unggah pada Salindia 6 dihitung saat penyusunan pembahasan, sementara baris 'Ringkasan Dasar Rekomendasi' menampilkan hitungan langsung (live count).
- **Penyuntingan Manual:** Pengguna tetap dapat menyunting teks Pembahasan secara manual dan menyimpan perubahannya untuk ditampilkan pada Ekspose serta berkas ekspor .pptx / PDF.

**8\. Kebutuhan Non-Fungsional**

| **Kode & Aspek**                              | **Deskripsi Kebutuhan**                                                                                                                                                                                      | **Ukuran Keberhasilan**                                                                                                                                                                                                                                                                                                 |
| --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| UR-N-01 — Ketepatan Hitung                    | Seluruh keluaran perhitungan sistem wajib identik dengan rumus manual pada Bab 6 dan rekap acuan Bab 6.6.                                                                                                    | Rekap kelima grafik cocok 100% dengan Bab 6.6 tanpa selisih satu peserta pun (Bab 10).                                                                                                                                                                                                                                  |
| UR-N-02 — Transparansi Data Kosong            | Data yang belum tersedia tidak boleh dikonversi menjadi angka nol atau diganti nilai perkiraan.                                                                                                              | Peserta tanpa wawancara tampil KOSONG dan jumlah responden wawancara berkurang satu.                                                                                                                                                                                                                                    |
| UR-N-03 — Perlindungan Data pada AI & Paparan | Layanan eksternal AI serta Paparan Slide Ekspose / .pptx hanya menerima atau menampilkan data agregat hasil perbandingan tanpa atribut identitas; NIP dibatasi pada tampilan tabel kerja internal (Bab 3.3). | Tidak terdapat nama peserta maupun NIP pada muatan (payload) yang dikirim ke AI, tidak ada PII pada teks analisis tema terbuka, serta Paparan Slide / .pptx bebas dari nama dan NIP.                                                                                                                                    |
| UR-N-04 — Keberlangsungan Tanpa AI            | Sistem tetap menyajikan Ekspose secara lengkap meski layanan AI tidak tersedia atau kunci API belum dikonfigurasi.                                                                                           | Pembahasan terisi otomatis melalui templat deterministik dan tetap dapat disunting manual.                                                                                                                                                                                                                              |
| UR-N-05 — Ketertelusuran Data                 | Setiap nilai tersimpan wajib mencatat asal sumbernya agar setiap hasil hitung dapat diaudit kembali.                                                                                                         | Atribut sumber tercatat sebagai Form, Ekspose, atau Jawaban pada setiap nilai.                                                                                                                                                                                                                                          |
| UR-N-06 — Pembatasan Hak Akses                | Setiap peran pengguna hanya diizinkan mengakses menu dan data sesuai otorisasinya.                                                                                                                           | Uji peran membuktikan Evaluator tidak melihat menu Buat Kegiatan, Input Data, Pembagian Tim, Perbandingan, Paparan Slide/AI/PPTX, maupun Kelola Evaluator; rute Hasil Survei Tim, Pantau Wawancara, Rekapitulasi Keberlanjutan, dan Ekspose Data Tim terisolasi per tim; Link Public tidak dapat membuka kegiatan lain. |
| UR-N-07 — Integritas Data Impor               | Data hasil impor Excel bersifat baca-saja dan tidak dapat diubah, dihapus, atau ditimpa melalui aplikasi.                                                                                                    | Tidak tersedia tombol ubah/hapus pada data impor; percobaan modifikasi ditolak oleh sistem (HTTP 403).                                                                                                                                                                                                                  |
| UR-N-08 — Determinisme Pembagian Tim          | Pembagian tim menghasilkan komposisi yang konsisten untuk masukan yang sama: 10 peserta per evaluator dengan kelebihan pada tim awal.                                                                        | Uji 30 peserta membentuk 3 tim (10, 10, 10); uji 31 peserta membentuk 3 tim (11, 10, 10).                                                                                                                                                                                                                               |
| UR-N-09 — Standar Antarmuka & Aksesibilitas   | Antarmuka aplikasi wajib responsif, konsisten berwarna terang penuh (_light mode_), menggunakan tipografi tabel yang sejajar, dan mudah dibaca pada desktop maupun perangkat seluler.                        | Latar putih bersih #FFFFFF bebas mode gelap, tipografi tabel Inter tabular-nums, jarak menu sidebar seragam tanpa scrollbar horizontal/vertikal berlebih pada viewport 1280×720, 1440×900, dan 390×844 dengan 0 overflow horizontal serta struktur semantik tabel yang benar.                                           |

**9\. Matriks Ruang Lingkup**

Bab ini menetapkan batasan ruang lingkup yang menjadi acuan dalam perancangan dan pengembangan sistem.

**9.1 Lingkup Inti Sistem**

| **Komponen Inti**                    | **Rincian Cakupan**                                                                                                                                                                                                         |
| ------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Autentikasi dan Peran                | Login Email/NIP/Username dengan peran Super Admin dan Evaluator (disertai vault sandi terenkripsi); akses peserta via Link Public tanpa login (UR-F-07).                                                                    |
| Buat dan Daftar Kegiatan             | Enam isian wajib pembuatan kegiatan serta Daftar Kegiatan sebagai pintu masuk operasional (UR-F-08, UR-F-09).                                                                                                               |
| Input Data Excel                     | Impor berkas Olah Data (survei) dan Form Penilaian (wawancara) dengan sifat baca-saja serta peringatan selisih antarberkas (UR-F-10, UR-F-01, UR-F-02).                                                                     |
| Pembagian Tim                        | Pembagian otomatis 10 peserta per evaluator beserta mode pendukungnya dan pembuatan akun Evaluator otomatis (UR-F-11).                                                                                                      |
| Link Public Unggah Inovasi/Proper    | Alur tiga langkah: Pilih Kegiatan, Verifikasi NIP/NIK, dan Unggah Dokumen beserta formulir inovasi & foto bukti Jangka Menengah (UR-F-12).                                                                                  |
| Penilaian Wawancara & Pantau Terpadu | Satu pintu Pantau Wawancara (pengalihan /wawancara -> /pantau-wawancara), filter tim & status, formulir penilaian 5 kriteria + status konfirmasi + bukti, tautan meeting per tim, dan unduh PDF peserta (UR-F-13, UR-F-14). |
| Ringkasan Kegiatan (Dasbor)          | Kartu Nilai Utama Evaluasi & metrik, Panduan Alur 4 tahap, Ringkasan Grafik Ekspose, serta banner data kosong & selisih impor (UR-F-15).                                                                                    |
| Rekapitulasi Keberlanjutan           | Proporsi konfirmasi YA/TIDAK/Belum dikonfirmasi dan sebaran persentase 5 kriteria untuk Admin (penuh) & Evaluator (tim), lengkap dengan PDF (UR-F-18).                                                                      |
| Perbandingan Survei–Wawancara        | Perhitungan otomatis L, M, Total Form berbobot, selisih, pengelompokan rentang, dan tabel perbandingan peserta (UR-F-03, UR-F-04, Bab 6).                                                                                   |
| Hasil Survei (Keseluruhan & Tim)     | Ringkasan kuesioner Alumni vs Atasan 5 kelompok, mutasi jabatan, & tema jawaban terbuka (Admin), serta Hasil Survei Tim untuk Evaluator (UR-F-16).                                                                          |
| Ekspose, .pptx, & Laporan PDF        | Tab Ekspose Data 13 kolom (Admin penuh & Evaluator tim), Paparan Slide 6 salindia (khusus Admin), serta ekspor .pptx dan laporan PDF resmi (UR-F-05, UR-F-17, UR-F-19).                                                     |
| Penjelasan & Analisis Berbantuan AI  | Narasi empat poin per grafik + salindia kesimpulan dari angka terverifikasi, antrean asinkron AiJob, modal pengaman data kosong (>= 80%), & klasterisasi tema jawaban terbuka anonim (UR-F-06, UR-F-20, Bab 7).             |

**Prasyarat Masukan:** Kedua berkas Excel (Olah Data dan Form Penilaian) merupakan prasyarat yang telah disiapkan sebelum sistem dioperasikan. Sistem tidak bertugas membuat kuesioner survei maupun menyelenggarakan wawancara lapangan; survei diisi di luar sistem oleh alumni dan atasan, sementara wawancara lapangan dilakukan tim evaluator.

**9.2 Batasan Cakupan dan Pengembangan Lanjutan**

| **Aspek**                              | **Ketentuan Ruang Lingkup**                                                                                                                                                                                                        |
| -------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Modul Pembelajaran Mesin (Clustering)  | Tidak termasuk dalam cakupan sistem saat ini; pengelompokan (clustering) pola selisih survei dan wawancara dicatat sebagai peluang pengembangan lanjutan.                                                                          |
| Cakupan Kuesioner pada Antarmuka       | Komparasi inti difokuskan pada tiga item hasil Aksi Perubahan. Sebanyak 30 pertanyaan perubahan perilaku disimpan dan dihitung rata-rata per pertanyaan (Bab 6.7), sedangkan faktor dukungan dan kendala menjadi bahan penjelasan. |
| Sumber Acuan Saat Terjadi Selisih      | Form Penilaian ditetapkan sebagai sumber resmi nilai wawancara disertai daftar peringatan untuk setiap selisih antarberkas.                                                                                                        |
| Dukungan Multi-Program (PKA, PKP, PKN) | Sistem mendukung pengelolaan banyak kegiatan lintas program pelatihan kepemimpinan dengan mekanisme impor yang sama.                                                                                                               |
| Infrastruktur Hosting Produksi         | Penetapan peladen produksi akhir disesuaikan dengan kebijakan infrastruktur TI instansi pada tahap implementasi.                                                                                                                   |

**9.3 Di Luar Ruang Lingkup**

- Pembuatan instrumen survei dan penyusunan daftar pertanyaan kuesioner.
- Pembuatan berkas mentah Olah Data dan Form Penilaian (keduanya diterima sebagai masukan).
- Input manual sebagai pengganti impor berkas Excel (formulir manual hanya untuk pengisian/pembaruan nilai wawancara pada UR-F-13).
- Pengembangan aplikasi seluler (mobile app).
- Integrasi atau pertukaran data otomatis dengan sistem informasi lain di BPSDM.
- Perubahan struktur kuesioner, kriteria wawancara, bobot penilaian, maupun rumus evaluasi yang berlaku.

**10\. Kriteria Penerimaan**

Sistem dinyatakan memenuhi syarat penerimaan untuk ruang lingkup Bab 9.1 apabila seluruh kriteria pengujian berikut terpenuhi:

| **Kode**  | **Tahap**            | **Kriteria Pengujian dan Hasil yang Diharapkan**                                                                                                                                                                                                                                                                                                                                                                                                              |
| --------- | -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **KP-01** | Input Data           | Impor gabungan Olah Data dan Form Penilaian memuat 30 peserta beserta jabatan dan instansi, dengan Total Form cocok terhadap Form Penilaian untuk peserta yang nilainya konsisten antarberkas. Impor tanpa Form Penilaian menghasilkan Total Form KOSONG tanpa perkiraan.                                                                                                                                                                                     |
| **KP-02** | Perbandingan         | Validasi satu peserta contoh cocok tepat: skor survei 3, 3, 3 dan wawancara jangka panjang 88, seluruh tujuan 93, manfaat 94 menghasilkan L = 75, M = 91,67, selisih = 16,67; dengan jangka menengah 92 dan komunikasi 90, Total Form = 91,8.                                                                                                                                                                                                                 |
| **KP-03** | Perbandingan         | Rekap lima grafik identik dengan acuan Bab 6.6 dengan 29 responden wawancara valid dan 30 responden survei. Cocok dengan salindia 5–9 untuk peserta bernilai konsisten, sementara peserta berselisih tercatat pada daftar peringatan.                                                                                                                                                                                                                         |
| **KP-04** | Perbandingan         | Data kosong ditangani secara transparan: peserta tanpa wawancara memiliki M dan Total Form KOSONG, tidak terhitung nol, dan dikecualikan dari rekap wawancara. Peserta berskor survei 1 masuk rentang 1–25.                                                                                                                                                                                                                                                   |
| **KP-05** | Penjelasan AI        | Narasi Pembahasan Grafik 4 memuat angka rekap akurat: rentang 76–100 (wawancara 15 vs survei 10), rentang 51–75 (survei 19 vs wawancara 6), rentang 26–50 (survei 1 vs wawancara 7), dan rentang 1–25 (survei 0 vs wawancara 1) berdasarkan Form Penilaian.                                                                                                                                                                                                    |
| **KP-06** | Penjelasan AI        | Pemanggilan API Gemini menghasilkan narasi Pembahasan empat poin yang lolos verifikasi keempat angka kunci, serta otomatis beralih ke templat jika verifikasi gagal atau layanan tidak tersedia.                                                                                                                                                                                                                                                              |
| **KP-07** | Buat Kegiatan        | Super Admin berhasil membuat kegiatan baru dengan enam isian wajib dan kegiatan langsung muncul pada Daftar Kegiatan.                                                                                                                                                                                                                                                                                                                                         |
| **KP-08** | Input Data & Tim     | Impor 30 peserta menghasilkan 3 tim berisi 10 peserta per evaluator; impor 31 peserta menghasilkan satu tim berisi 11 peserta. Data hasil impor terkunci dari pengubahan.                                                                                                                                                                                                                                                                                     |
| **KP-09** | Link Public          | Peserta berhasil menyelesaikan tiga tahap Link Public (Pilih Kegiatan, Verifikasi NIP/NIK, Unggah Dokumen maksimal 3 MB beserta isian inovasi); dokumen lama terganti setelah unggahan baru sukses.                                                                                                                                                                                                                                                           |
| **KP-10** | Evaluator            | Akun Evaluator login memakai Email/NIP/Username, diarahkan ke Pantau Wawancara timnya, hanya mengakses peserta binaannya pada Pantau Wawancara, Formulir Wawancara (termasuk tabel Jawaban Survei skala 1–4 & konversi 100), Hasil Survei Tim, Rekapitulasi Keberlanjutan Tim, Ekspose Data Tim, serta unduh PDF per peserta timnya; akses ke Input Data, Pembagian Tim, Perbandingan, Paparan Slide/AI/PPTX, PDF keseluruhan, dan Kelola Evaluator diblokir. |
| **KP-11** | Ekspose              | Halaman Ekspose menyajikan Ekspose Data 13 kolom serta Paparan Slide (lima grafik batang dan Salindia 6 Kesimpulan & Rekomendasi) dengan pembahasan yang bersumber dari satu perhitungan terpadu; NIP disembunyikan dari Paparan Slide dan .pptx, namun tampil pada tabel internal Ekspose Data.                                                                                                                                                              |
| **KP-12** | Keberlanjutan        | Halaman Rekapitulasi Keberlanjutan menghitung proporsi konfirmasi YA, TIDAK, dan Belum Dikonfirmasi serta sebaran persentase YA untuk kelima kriteria (sesuai cakupan penuh Admin maupun cakupan tim Evaluator) dan menghasilkan PDF Rekapitulasi yang akurat.                                                                                                                                                                                                |
| **KP-13** | Ekspor PPTX/PDF      | Super Admin berhasil mengunduh presentasi PowerPoint (.pptx) 6 salindia, PDF Ekspose keseluruhan lanskap, serta PDF individu per peserta di Pantau Wawancara sesuai hak akses perannya.                                                                                                                                                                                                                                                                       |
| **KP-14** | Ringkasan & Navigasi | Halaman Ringkasan Kegiatan menampilkan Nilai Utama Evaluasi diikuti Panduan Alur 4 tahap, Ringkasan Grafik Ekspose, serta banner status/selisih tanpa tabel duplikat; rute /wawancara mengalihkan ke /pantau-wawancara sambil menjaga parameter filter ?status, dengan jarak menu sidebar seragam tanpa scrollbar berlebih.                                                                                                                                   |
| **KP-15** | Antrean & Tema AI    | Pembuatan masal AI berjalan via antrean AiJob (dapat dibatalkan), menolak generasi AI saat kelengkapan < 80%, menampilkan modal konfirmasi data belum lengkap saat ekspor/AI, serta klasterisasi tema jawaban terbuka pada Hasil Survei beroperasi bebas PII.                                                                                                                                                                                                 |

Data tiruan (dummy) sebanyak 10 peserta digunakan sebagai bahan pengujian tambahan untuk KP-02 dan KP-04 guna memverifikasi ketepatan rumus tanpa menggunakan data asli.

**11\. Persetujuan Dokumen**

Dengan membubuhkan tanda tangan di bawah ini, para pihak menyatakan bahwa spesifikasi kebutuhan pengguna dan ruang lingkup pada dokumen ini—khususnya alur kerja pada Bab 2.1 dan matriks ruang lingkup pada Bab 9—telah ditelaah dan disetujui sebagai acuan resmi perancangan dan pengembangan Sistem Evaluasi Pasca Pelatihan. Setiap perubahan terhadap ruang lingkup yang telah disepakati akan dicatat sebagai revisi resmi pada dokumen ini.

| **Peran**  | **Nama**      | **Tanda Tangan** | **Tanggal** |
| ---------- | ------------- | ---------------- | ----------- |
| Penyusun   | Indra Agustin |                  |             |
| Menyetujui |               |                  |             |

Catatan Persetujuan: apabila terdapat ketentuan yang memerlukan penyesuaian lanjutan, cantumkan kode kebutuhan terkait pada ruang catatan di bawah ini agar perubahannya dapat ditelusuri.

**Lampiran A — Contoh Perhitungan Lengkap**

Lampiran ini menyajikan ilustrasi perhitungan langkah demi langkah menggunakan satu peserta dengan data lengkap agar seluruh rumus dapat diverifikasi menggunakan kalkulator standar. Angka berikut identik dengan tolok ukur kriteria penerimaan KP-02.

**A.1 Data Masukan Awal**

| **Sumber Data**                          | **Rincian Nilai**                                                                                |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------ |
| Survei (Tiga Item Hasil Aksi Perubahan)  | Target jangka panjang: Sesuai (3); Seluruh tujuan: Sesuai (3); Manfaat: Sesuai (3).              |
| Wawancara (Lima Kriteria Form Penilaian) | Jangka menengah: 92; Jangka panjang: 88; Seluruh tujuan: 93; Manfaat: 94; Teknik Komunikasi: 90. |

**A.2 Tahapan Perhitungan**

| **Langkah**              | **Operasi Perhitungan**                                                                          | **Hasil**      |
| ------------------------ | ------------------------------------------------------------------------------------------------ | -------------- |
| 1\. Konversi Skor Survei | Jawaban 'Sesuai' dikonversi menjadi skor 3 untuk ketiga item.                                    | 3, 3, 3        |
| 2\. Nilai Survei (L)     | (3 + 3 + 3) ÷ 3 × 25 = 3 × 25                                                                    | 75             |
| 3\. Nilai Wawancara (M)  | (88 + 93 + 94) ÷ 3 = 275 ÷ 3                                                                     | 91,67          |
| 4\. Total Form Berbobot  | (92 × 20%) + (88 × 20%) + (93 × 20%) + (94 × 30%) + (90 × 10%) = 18,4 + 17,6 + 18,6 + 28,2 + 9,0 | 91,8           |
| 5\. Selisih (M − L)      | 91,67 − 75                                                                                       | 16,67          |
| 6\. Kategori Rentang     | L = 75 masuk rentang 51–75; M = 91,67 masuk rentang 76–100.                                      | 51–75 / 76–100 |

Nilai M (91,67) dan Total Form (91,8) merupakan dua besaran yang berbeda secara matematis karena M hanya merata-ratakan tiga kriteria tanpa bobot, sedangkan Total Form menjumlahkan lima kriteria berbobot.

**A.3 Ilustrasi Selisih Negatif**

Pada data yang sama, terdapat peserta dengan skor survei sempurna (4, 4, 4) sehingga L = 100, sementara ketiga nilai wawancaranya berdasarkan sumber resmi Form Penilaian adalah 30, 30, dan 30 sehingga M = 30. Selisih yang diperoleh adalah 30 − 100 = −70, menandakan penilaian evaluator 70 poin lebih rendah daripada penilaian diri peserta (sebagai pembanding, pada lembar ekspose lama nilai peserta yang sama tercatat 60 dengan selisih −40; perbedaan antarberkas ini dicatat otomatis pada panel peringatan selisih). Pola kesenjangan seperti ini menjadi fokus analisis utama pada forum ekspose.

**A.4 Ilustrasi Penanganan Data Kosong**

Satu peserta pada data contoh memiliki nilai survei L = 83,33 namun tidak memiliki catatan nilai wawancara. Untuk peserta tersebut, M dan Total Form ditetapkan berstatus KOSONG. Peserta tetap dihitung pada rekap survei (total 30 peserta) tetapi dikecualikan dari rekap wawancara (total 29 peserta valid).

**Lampiran B — Pemetaan Kuesioner Survei**

Kuesioner survei memuat 47 item bernomor dengan pengelompokan dan perlakuan pemrosesan sebagai berikut:

| **Nomor Item** | **Kelompok Kuesioner**                                                | **Perlakuan di Dalam Sistem**                                                                             |
| -------------- | --------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| 1–2            | Informasi jabatan dan metode                                          | Disimpan sebagai atribut profil peserta; tidak dihitung.                                                  |
| 3–32           | Perubahan perilaku (30 pertanyaan sikap dan perilaku)                 | Disimpan dan dihitung rata-rata per pertanyaan dari seluruh peserta; tidak dibandingkan dengan wawancara. |
| 33–34          | Hasil dan kontribusi pelayanan                                        | Dilaporkan sebagai ringkasan hasil; tidak dibandingkan dengan wawancara.                                  |
| 35–37          | Hasil Aksi Perubahan (target jangka panjang, seluruh tujuan, manfaat) | Dibandingkan langsung dengan wawancara; ketiga item ini membentuk nilai L.                                |
| 38–43          | Faktor pendukung (6 pertanyaan: 5 skala Likert dan 1 isian terbuka)   | Digunakan sebagai bahan penjelasan dan analisis tema terbuka; tidak masuk perhitungan L dan M.            |
| 44–47          | Faktor kendala (4 pertanyaan: 3 skala Likert dan 1 isian terbuka)     | Digunakan sebagai bahan penjelasan dan analisis tema terbuka; tidak masuk perhitungan L dan M.            |

Secara garis besar, survei mengukur dua dimensi utama: perubahan perilaku peserta pasca pelatihan serta ketercapaian dan manfaat Aksi Perubahan. Dimensi yang dibandingkan langsung dengan wawancara adalah hasil Aksi Perubahan.

**Lampiran C — Daftar Berkas Masukan dan Acuan**

| **Nama Berkas / Rujukan**                                                   | **Peran dalam Perancangan Sistem**                                                                         |
| --------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| Form_Penilaian_PKP_Angk_VII_th_2023_Bogor_\_29-30_Okt_2025.xlsx             | Contoh berkas masukan Form Penilaian (sumber nilai wawancara dan Teknik Komunikasi per peserta).           |
| Olah_Data_Level_3_4_PKP_Bogor_Angk_7_th_2023_\_29-30_Okt_2025_REV.xlsx      | Contoh berkas masukan Olah Data (sumber jawaban survei, rata-rata perubahan perilaku, dan lembar ekspose). |
| Presentasi Hari Kedua Evaluasi Pasca Pelatihan Kabupaten Bogor 2025 (.pptx) | Acuan format keluaran ekspose pada salindia 5 hingga 9.                                                    |
| data-anonim-pkp-30-peserta-ekspose.csv                                      | Dataset anonim 30 peserta (tanpa nama dan NIP) untuk keperluan pengujian lintas lingkungan.                |
| uji-dummy-evaluasi-pasca-pelatihan.csv                                      | Dataset tiruan (dummy) 10 peserta untuk pengujian rumus tanpa memakai data asli.                           |