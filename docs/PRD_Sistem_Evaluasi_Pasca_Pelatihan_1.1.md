**PRODUCT REQUIREMENTS  
DOCUMENT**

**( PRD )**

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

| **Atribut**       | **Keterangan**                                                       |
| ----------------- | -------------------------------------------------------------------- |
| Nama Produk       | Sistem Evaluasi Pasca Pelatihan                                      |
| Jenis Dokumen     | Product Requirement Document (PRD) — Dokumen Persyaratan Produk      |
| Versi             | 1.1                                                                  |
| Tahun             | 2026                                                                 |
| Penyusun          | Indra Agustin                                                        |
| Instansi Pengguna | Badan Pengembangan Sumber Daya Manusia (BPSDM) Provinsi Jawa Barat   |
| Dokumen Acuan     | User Requirement Document (URD) Sistem Evaluasi Pasca Pelatihan v1.1 |

**Panduan Membaca Dokumen:** Dokumen ini menetapkan spesifikasi persyaratan produk (Product Requirement Document) untuk perancangan Sistem Evaluasi Pasca Pelatihan — mencakup masalah yang diselesaikan, target pengguna, fitur beserta prioritasnya, persyaratan fungsional dan non-fungsional, alur pengguna, serta batasan ruang lingkup. PRD melengkapi User Requirement Document (URD) dengan merujuk langsung pada kode kebutuhan URD (UR-F-01 hingga UR-F-20 dan UR-N-01 hingga UR-N-09). Apabila terdapat perbedaan interpretasi, ketentuan pada URD menjadi acuan utama.

**Daftar Isi**

**1\. Pendahuluan 3**

**2\. Gambaran Produk 4**

**3\. Tujuan dan Metrik Keberhasilan 5**

**4\. Daftar Fitur Produk 6**

**5\. Persyaratan Fungsional 8**

**6\. Persyaratan Non-Fungsional 10**

**7\. Alur Pengguna 11**

**8\. Asumsi, Batasan, dan Risiko 12**

**9\. Di Luar Ruang Lingkup 13**

**10\. Persetujuan Dokumen 14**

**1\. Pendahuluan**

**1.1 Tujuan Dokumen**

Dokumen Product Requirement Document (PRD) ini menetapkan persyaratan produk Sistem Evaluasi Pasca Pelatihan secara terstruktur: permasalahan yang diselesaikan, profil pengguna dan kebutuhannya, daftar fitur beserta prioritasnya, persyaratan fungsional dan non-fungsional, alur interaksi pengguna, serta batasan ruang lingkup produk. Dokumen ini menjadi rujukan ringkas dan operasional bagi tim pengembang serta penguji produk, melengkapi spesifikasi rinci pada URD Sistem Evaluasi Pasca Pelatihan.

**1.2 Ruang Lingkup Produk**

Produk yang dirancang merupakan aplikasi web evaluasi pasca pelatihan kepemimpinan (PKA, PKP, dan PKN) di BPSDM Provinsi Jawa Barat. Sistem mengomparasi hasil survei alumni dan atasan alumni terhadap hasil wawancara lapangan oleh tim evaluator, lalu menyajikan keluaran akhir dalam format Ekspose yang siap dipaparkan. Sistem mengolah dua berkas Excel masukan yang telah tersedia (Olah Data dan Form Penilaian) dan tidak menggantikan pengisian kuesioner survei di luar sistem. Dataset acuan yang digunakan pada pengujian awal adalah data PKP Angkatan VII Tahun 2023 Kabupaten Bogor sebanyak 30 peserta.

**1.3 Definisi dan Istilah**

| **Istilah**             | **Definisi Operasional**                                                                                                                                                       |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Survei (L)              | Nilai survei peserta, dihitung dari rata-rata tiga item Hasil Aksi Perubahan pada kuesioner (item 35, 36, dan 37) dikalikan 25 sehingga berskala 0–100.                        |
| Wawancara (M)           | Nilai wawancara peserta, dihitung dari rata-rata tiga kriteria wawancara yang berpasangan dengan survei (Target Jangka Panjang, Seluruh Tujuan, dan Manfaat) pada skala 0–100. |
| Total Form              | Nilai akhir berbobot dari kelima kriteria wawancara (bobot 20/20/20/30/10%); ditampilkan pada antarmuka aplikasi dengan label 'Nilai Akhir Berbobot'.                          |
| Selisih                 | Nilai wawancara dikurangi nilai survei (M − L) untuk masing-masing peserta.                                                                                                    |
| Rentang                 | Lima kategori pengelompokan nilai: 0, 1–25, 26–50, 51–75, dan 76–100.                                                                                                          |
| Proper / Aksi Perubahan | Aksi Perubahan yang dilaksanakan alumni pasca pelatihan; dokumen dan bukti pelaksanaannya diunggah peserta melalui Link Public.                                                |
| Ekspose                 | Sajian akhir hasil evaluasi terdiri atas tab Ekspose Data operasional dan tab Paparan Slide enam salindia (lima grafik perbandingan beserta Pembahasan, ditambah salindia Kesimpulan dan Rekomendasi). |
| Pembahasan              | Narasi analisis empat poin yang menyertai setiap grafik ekspose, disusun dengan dukungan AI (termasuk antrean asinkron AiJob) dari angka rekap terverifikasi atau templat cadangan. |
| Evaluator               | Penilai lapangan yang mengisi nilai wawancara, serta memantau progres, Hasil Survei, Rekapitulasi Keberlanjutan, dan Ekspose Data khusus tim binaannya (standar 10 peserta per tim). |
| Super Admin             | Pengelola sistem yang membuat kegiatan, mengimpor data Excel, mengelola akun evaluator dan tim, memantau wawancara, meninjau survei dan rekapitulasi keberlanjutan, serta menyusun dan mengekspor Ekspose. |
| Link Public             | Tautan publik tanpa login bagi peserta untuk memverifikasi identitas dan mengunggah dokumen Proper.                                                                            |
| KOSONG                  | Status data yang belum tersedia (misalnya peserta tanpa nilai wawancara); ditampilkan sebagai KOSONG dan tidak dihitung sebagai nol.                                           |

**1.4 Dokumen Rujukan**

- User Requirement Document (URD) Sistem Evaluasi Pasca Pelatihan v1.1 — acuan kebutuhan pengguna (Bab 4), aturan perhitungan deterministik (Bab 6), mekanisme AI (Bab 7), kebutuhan non-fungsional (Bab 8), matriks ruang lingkup (Bab 9), dan kriteria penerimaan (Bab 10).

**2\. Gambaran Produk**

**2.1 Permasalahan yang Diselesaikan**

Sebelum adanya sistem terpadu, pengolahan evaluasi pasca pelatihan dilakukan secara manual di Microsoft Excel dengan tiga persoalan utama:

- **Rumus Tersebar Tanpa Standar Terpusat:** Nilai survei, nilai wawancara, Total Form, selisih, dan kategori rentang tersebar pada rumus sel Excel tanpa satu dokumen aturan terpusat sehingga menyulitkan pemeriksaan konsistensi.
- **Duplikasi dan Inkonsistensi Antarberkas:** Nilai wawancara tercatat pada Form Penilaian sekaligus lembar ekspose; penyalinan manual di beberapa titik memicu ketidakkonsistenan data (pada data acuan ditemukan 28 selisih pada 8 peserta, misalnya perbedaan skor jangka panjang 95 berbanding 100 serta 30 berbanding 60).
- **Penyusunan Rekap dan Pembahasan Manual:** Lima grafik ekspose beserta narasi pembahasannya disusun ulang secara manual setiap kali ada pembaruan angka, membuka risiko salah salin sekaligus kesalahan pembacaan data kosong menjadi nilai nol.

**2.2 Visi dan Tujuan Produk**

Sistem Evaluasi Pasca Pelatihan dirancang sebagai aplikasi web terpadu yang mengimpor dua berkas Excel sumber, menjalankan perhitungan komparasi dengan satu rumus baku di sisi server, menyajikan tabel perbandingan per peserta dan lima grafik ekspose, serta mendukung penyusunan narasi Pembahasan berbantuan AI dengan verifikasi angka yang ketat. Dengan rancangan ini, hasil evaluasi menjadi konsisten, dapat ditelusuri kembali ke sumbernya, transparan terhadap data kosong, dan siap dipaparkan tanpa penyalinan manual.

**2.3 Pengguna dan Kebutuhan Utama**

| **Peran Pengguna** | **Kebutuhan Utama**                                                                                                                                                                                                                                                                                                         |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Super Admin        | Membuat kegiatan evaluasi (enam isian wajib); mengimpor dua berkas Excel dan meninjau panel peringatan selisih antarberkas; mengelola akun Evaluator (termasuk password vault terenkripsi) dan pembagian tim; memantau progres wawancara lintas tim beserta tautan rapat daring; meninjau hasil survei, rekapitulasi keberlanjutan, dan tabel perbandingan; serta menyusun dan mengekspor Ekspose (PPTX, PDF lanskap, PDF Rekapitulasi, PDF per peserta, dan CSV). |
| Evaluator          | Memantau peserta khusus dalam tim binaannya melalui menu terpadu Pantau Wawancara (termasuk kartu statistik tim dan unduh PDF laporan per peserta); meninjau bukti Proper serta tabel rincian Jawaban Survei (skala 1–4 dan konversi 100) di atas kolom nilai; mengisi nilai wawancara lima kriteria (0–100) beserta catatan hasil wawancara dan bukti; memilih Status Konfirmasi (Belum Konfirmasi, YA, TIDAK); menandai wawancara selesai (setelah Proper terunggah dan empat kriteria inti terisi atau disimpan selesai); serta mengakses Hasil Survei Tim, Rekapitulasi Keberlanjutan Tim, dan Ekspose Data Tim. |
| Peserta / Alumni   | Mengakses Link Public tanpa login untuk memilih kegiatan, memverifikasi NIP/NIK, mengisi Judul Inovasi/Proper, rencana Jangka Menengah dan Jangka Panjang beserta status dan foto bukti pelaksanaan ('Sudah Dilaksanakan'), Kondisi Proper Saat Ini, lalu mengunggah dokumen Proper.                                    |

**2.4 Konteks Operasional**

Produk dioperasikan di BPSDM Provinsi Jawa Barat untuk mendukung evaluasi pasca pelatihan kepemimpinan (PKA, PKP, dan PKN) dalam kerangka evaluasi Kirkpatrick: Level 3 (perubahan perilaku) dan Level 4 (hasil Aksi Perubahan). Dataset uji acuan menggunakan data PKP Angkatan VII Tahun 2023 Kabupaten Bogor (30 alumni dan 30 atasan alumni sebagai responden survei; 17 mengalami mutasi jabatan dan 13 tetap; 24 peserta metode Blended Learning dan 6 Klasikal dari 26 instansi). Dari 30 peserta, 29 memiliki nilai wawancara lengkap dan satu peserta tercatat berstatus KOSONG.

**3\. Tujuan dan Metrik Keberhasilan**

| **Kode & Tujuan**             | **Metrik Keberhasilan**                                                                                                                                  | **Target Pencapaian**                                                                                |
| ----------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| T1 — Akurasi Perhitungan      | Nilai survei, nilai wawancara, Total Form, selisih, dan rentang setiap peserta cocok dengan rumus Bab 6 URD; rekap lima grafik cocok dengan Bab 6.6 URD. | 30 dari 30 peserta akurat; rekap cocok 100% tanpa selisih satu peserta pun.                          |
| T2 — Transparansi Data Kosong | Peserta tanpa nilai wawancara ditampilkan sebagai KOSONG, bukan angka nol atau perkiraan.                                                                | Rekap wawancara N = 29; satu peserta tercatat berstatus KOSONG.                                      |
| T3 — Keterauditan Komparasi   | Setiap selisih nilai antarberkas tercatat pada panel peringatan lengkap dengan nilai sumbernya; Form Penilaian menjadi acuan resmi.                      | Seluruh selisih antarberkas (28 selisih pada 8 peserta di data acuan) tercatat dan dapat ditelusuri. |
| T4 — Ekspose Siap Papar       | Enam salindia ekspose (lima grafik beserta Pembahasan empat poin, ditambah salindia Kesimpulan dan Rekomendasi), tabel Ekspose Data, dan laporan PDF/CSV dapat diekspor. | Ekspor PPTX (6 salindia anonim), tiga PDF resmi (Ekspose lanskap, per peserta, dan Rekapitulasi Keberlanjutan), serta CSV berhasil dihasilkan dari sumber data identik. |
| T5 — Keandalan Pembahasan AI  | Setiap Pembahasan AI memuat empat angka kunci rekap; jika gagal verifikasi, sistem beralih ke templat; antrean AI asinkron (AiJob) berjalan stabil dengan privasi terjaga. | Keempat angka kunci terverifikasi pada setiap Pembahasan; 0 data nama/NIP/PII dikirim ke layanan AI eksternal. |
| T6 — Penegakan Hak Akses      | Evaluator hanya mengakses data tim binaannya (Pantau Wawancara, Hasil Survei Tim, Rekapitulasi Keberlanjutan Tim, Ekspose Data Tim, PDF per peserta); menu administratif dan Paparan Slide/AI/PPTX khusus Super Admin; data impor bersifat baca-saja. | Uji peran membuktikan menu administratif serta Paparan Slide/AI/PPTX tertutup bagi Evaluator, rute tim terisolasi, dan modifikasi data impor ditolak (HTTP 403). |

**4\. Daftar Fitur Produk**

Klasifikasi prioritas produk dibagi menjadi dua tingkat: P0 (Wajib) untuk fitur inti penentu keberhasilan produk, dan P1 (Pendukung) untuk fitur pelengkap yang meningkatkan kemudahan operasional.

| **Kode**     | **Deskripsi Fitur**                                                                                                                                   | **Prioritas** | **Referensi URD**         |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------- | ------------- | ------------------------- |
| **PRD-F-01** | Impor dua berkas Excel (Olah Data wajib, Form Penilaian opsional) dengan deteksi dan penukaran urutan otomatis; data impor bersifat baca-saja.        | P0            | UR-F-01, UR-F-02, UR-F-10 |
| **PRD-F-02** | Perhitungan komparasi di sisi server: nilai survei (L), nilai wawancara (M), Total Form berbobot, selisih, dan kategori rentang.                      | P0            | UR-F-03                   |
| **PRD-F-03** | Tabel perbandingan per peserta memuat kolom Jabatan & Instansi, nilai survei (L), nilai wawancara (M), Total Form ('Nilai Akhir Berbobot'), selisih, serta kelengkapan pada Perbandingan dan Ekspose Data. | P0 | UR-F-04 |
| **PRD-F-04** | Rekap lima grafik ekspose beserta tabel rekap, serta dasbor Ringkasan Kegiatan (Nilai Utama Evaluasi, Panduan Alur 4 tahap, Ringkasan Grafik Ekspose, dan banner status/selisih tanpa duplikasi tabel daftar). | P0 | UR-F-05, UR-F-15 |
| **PRD-F-05** | Pembahasan AI empat poin per grafik pada enam salindia dilengkapi verifikasi empat angka kunci, templat cadangan, sunting manual, serta pembuatan massal asinkron melalui antrean `AiJob` (dapat dipantau dan dibatalkan). | P0 | UR-F-06, UR-F-20 |
| **PRD-F-06** | Penyajian Ekspose mencakup tab Ekspose Data 13 kolom (penuh bagi Super Admin; khusus tim bagi Evaluator) dan tab Paparan Slide enam salindia (lima grafik + Kesimpulan & Rekomendasi khusus Super Admin) beserta ekspor PPTX, PDF, dan CSV. | P0 | UR-F-17, UR-F-19 |
| **PRD-F-07** | Unggah dokumen Proper dan data Aksi Perubahan melalui Link Public tiga langkah (Pilih Kegiatan, Verifikasi NIP/NIK, Unggah Dokumen & bukti foto milestone 'Sudah Dilaksanakan'). | P0 | UR-F-12 |
| **PRD-F-08** | Manajemen kegiatan (enam atribut wajib) dan Daftar Kegiatan dengan pengalihan peran (Super Admin ke Ringkasan Kegiatan; Evaluator langsung ke Pantau Wawancara timnya). | P0 | UR-F-08, UR-F-09 |
| **PRD-F-09** | Manajemen akun Evaluator (pembuatan otomatis/manual, password vault terenkripsi, reset sandi, dan penonaktifan akun) serta pembagian tim dalam tiga mode (kolom Excel, otomatis 10 peserta per tim, dan acak). | P0 | UR-F-07, UR-F-11 |
| **PRD-F-10** | Formulir wawancara lima kriteria lengkap dengan rubrik, Status Konfirmasi, pratinjau bukti Proper peserta, serta kartu Skor Survei (L) dan tabel Jawaban Survei (skala 1–4 & konversi 100) di atas kolom nilai. | P0 | UR-F-13 |
| **PRD-F-11** | Menu terpadu Pantau Wawancara (`/pantau-wawancara`; `/wawancara` mengalihkan otomatis sambil menjaga `?status`) memuat progres tim, editor tautan rapat daring (Admin), kartu statistik tim (Evaluator), filter Tim & Status ('Ada Nilai Kosong'), serta tautan 'Buka Form' dan 'Unduh PDF' per peserta. | P0 | UR-F-14, UR-F-19 |
| **PRD-F-12** | Halaman Hasil Survei per kelompok (perbandingan Alumni vs Atasan, metode, sebaran instansi, dan deteksi mutasi jabatan bagi Super Admin; Hasil Survei Tim bagi Evaluator) serta analisis AI untuk jawaban terbuka setelah sanitasi PII. | P1 | UR-F-16, UR-F-20 |
| **PRD-F-13** | Autentikasi dan pembatasan peran: login Email, NIP, Username tim, atau Nama Evaluator beserta kata sandi, wajib ganti sandi saat login pertama (`mustChangePassword`), serta pengelolaan sandi (vault & reset) oleh Super Admin. | P0 | UR-F-07 |
| **PRD-F-14** | Panel peringatan selisih antarberkas (SelisihImport) yang menampilkan perbandingan kedua nilai beserta sumber asalnya.                                | P0            | UR-F-02                   |
| **PRD-F-15** | Ekspor CSV tabel perbandingan, presentasi PowerPoint asli (`.pptx`) 6 salindia, serta tiga laporan PDF resmi (PDF Ekspose keseluruhan lanskap, PDF individu per peserta, dan PDF Rekapitulasi Keberlanjutan). | P1 | UR-F-04, UR-F-17, UR-F-19 |
| **PRD-F-16** | Incomplete Data Guard: modal konfirmasi peserta berdata kosong sebelum ekspor/generasi AI serta penguncian Pembahasan AI bila kelengkapan data di bawah 80%. | P1 | UR-N-02, UR-F-20 |
| **PRD-F-17** | Rekapitulasi Keberlanjutan: proporsi konfirmasi YA, TIDAK, dan Belum Dikonfirmasi pada kelima kriteria wawancara, rata-rata persentase YA, empat kategori sebaran (`0–25%`, `>25–50%`, `>50–75%`, `>75–100%`), serta ekspor PDF Rekapitulasi (Admin penuh; Evaluator tim). | P1 | UR-F-18, UR-F-19 |

**Peran AI dalam Arsitektur Produk:** AI berperan murni sebagai pendukung penyusunan narasi, bukan pengolah angka utama. Cakupan AI dibatasi pada tiga fungsi: Pembahasan empat poin pada enam salindia ekspose via antrean `AiJob` (PRD-F-05), pengelompokan tema jawaban terbuka bebas PII (PRD-F-12), dan rekomendasi tindak lanjut pada Salindia 6 ekspose. Seluruh angka dihitung deterministik oleh server mengacu pada Bab 6 URD tanpa melibatkan AI dalam pembacaan berkas Excel. Nilai inti produk bertumpu pada model komparasi dua instrumen yang dirumuskan secara sistematis serta penegakan satu sumber data.

**5\. Persyaratan Fungsional**

**5.1 Alur Delapan Tahap Produk**

Alur produk mengikuti delapan tahapan operasional (rincian pada URD Bab 2.1). Tahap 1 hingga 5 serta Tahap 7 melibatkan interaksi langsung pengguna (input, unggah bukti, penilaian, dan pemantauan), sedangkan Tahap 6 dan 8 dihitung serta disusun secara terpusat oleh sistem.

| **Tahap**                            | **Aktivitas / Proses**                                                                                                                                                     | **Pelaku**                                |
| ------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------- |
| 1 — Buat Kegiatan                    | Super Admin membuat kegiatan baru dengan enam isian wajib (UR-F-08).                                                                                                       | Super Admin                               |
| 2 — Input Data                       | Super Admin mengimpor dua berkas Excel sumber; data impor bersifat baca-saja dan selisih antarberkas tercatat pada panel peringatan (UR-F-01, UR-F-02, UR-F-10).           | Super Admin                               |
| 3 — Pembagian Tim & Akun Evaluator   | Sistem membagi peserta ke tim evaluator dengan standar 10 peserta per tim (kelebihan di tim awal) serta menautkan atau membuatkan akun Evaluator (UR-F-07, UR-F-11).       | Sistem atas perintah Super Admin          |
| 4 — Unggah Inovasi                   | Peserta mengunggah dokumen Proper dan bukti pelaksanaan milestone melalui Link Public tiga langkah (UR-F-12).                                                              | Peserta                                   |
| 5 — Pantau & Penilaian Wawancara     | Evaluator membuka menu terpadu Pantau Wawancara, memeriksa bukti Proper serta tabel Jawaban Survei, dan menginput nilai wawancara lima kriteria beserta Status Konfirmasi bagi peserta binaannya (UR-F-13, UR-F-14). | Evaluator |
| 6 — Perbandingan, Survei, & Keberlanjutan | Sistem menjalankan rumus Bab 6 URD, menyusun tabel perbandingan, rekap lima grafik, Hasil Survei Alumni vs Atasan, dan Rekapitulasi Keberlanjutan (UR-F-03, UR-F-04, UR-F-05, UR-F-16, UR-F-18). | Sistem |
| 7 — Pantau Progres & Laporan Individu | Super Admin memantau progres lintas tim, tautan rapat daring, dan rekap keberlanjutan di Pantau Wawancara; Super Admin maupun Evaluator mengunduh laporan PDF individu per peserta dan PDF Rekapitulasi sesuai otorisasinya (UR-F-14, UR-F-18, UR-F-19). | Super Admin & Evaluator |
| 8 — Ekspose & Ekspor                 | Sistem menyajikan Ekspose Data (Admin penuh; Evaluator tim) serta Paparan Slide enam salindia dengan Pembahasan AI terverifikasi via antrean `AiJob` dan ekspor PPTX, PDF lanskap, serta CSV bagi Super Admin (UR-F-17, UR-F-06, UR-F-19, UR-F-20). | Sistem & Super Admin |

**5.2 Persyaratan Fungsional Inti**

| **Kode**   | **Aspek**                  | **Spesifikasi Persyaratan**                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| ---------- | -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **FR-01**  | Impor Data                 | Sistem menerima satu atau dua berkas sekaligus serta mengenali dan menukar urutannya secara otomatis. Olah Data wajib sebagai data induk; impor ditolak bila hanya Form Penilaian yang diunggah. Form Penilaian menjadi sumber resmi nilai wawancara dan setiap perbedaan terhadap lembar ekspose dicatat pada panel peringatan. Jika Form Penilaian tidak dilampirkan, Teknik Komunikasi dan Total Form wajib berstatus KOSONG (UR-F-01, UR-F-02, UR-F-10).                                                        |
| **FR-02**  | Perhitungan                | Seluruh perhitungan dijalankan di sisi server mengikuti rumus Bab 6 URD secara konsisten. Contoh validasi: skor survei (3, 3, 3) dan wawancara (88, 93, 94) menghasilkan L = 75, M = 91,67, selisih = 16,67; dengan jangka menengah 92 dan komunikasi 90, Total Form = 91,8 (UR-F-03).                                                                                                                                                                                                                              |
| **FR-03**  | Penyajian                  | Sistem menampilkan tabel perbandingan per peserta (pada Perbandingan dan Ekspose Data), lima grafik batang beserta tabel rekapnya pada rentang 0, 1–25, 26–50, 51–75, dan 76–100 ditambah salindia ke-6 Kesimpulan dan Rekomendasi, serta dasbor Ringkasan Kegiatan yang meringkas Nilai Utama Evaluasi, Panduan Alur 4 tahap, Ringkasan Grafik Ekspose, dan banner status/selisih tanpa duplikasi tabel daftar. Pada antarmuka, Total Form berlabel 'Nilai Akhir Berbobot' (UR-F-04, UR-F-05, UR-F-15).               |
| **FR-04**  | Pembahasan AI & Pengaman   | Untuk setiap salindia (enam salindia ekspose), sistem mengirim angka rekap agregat per rentang tanpa nama dan NIP ke AI melalui antrean asinkron `AiJob` (dapat dipantau progresnya dan dibatalkan) untuk menghasilkan Pembahasan empat poin yang diverifikasi terhadap empat angka kunci (rentang 76–100 dan 51–75 survei & wawancara); jika gagal, sistem beralih ke templat deterministik. Generasi AI dikunci apabila kelengkapan data di bawah 80% dan didahului modal konfirmasi data belum lengkap; analisis AI jawaban terbuka disanitasi dari PII (UR-F-06, UR-F-20, URD Bab 7). |
| **FR-05**  | Dokumen Proper & Foto Bukti | Kolom unggah dokumen Proper hanya menerima format PDF, Word, PowerPoint, Excel, ZIP, dan RAR dengan batas 3 MB per berkas; berkas gambar (PNG/JPG) ditolak pada kolom ini. Foto (maksimal 3 MB) hanya diterima sebagai bukti pelaksanaan (evidence) milestone berstatus 'Sudah Dilaksanakan'. Dokumen lama terganti otomatis setelah unggahan baru berhasil (UR-F-12).                                                                                                                                         |
| **FR-06**  | Peran dan Akses            | Autentikasi mendukung login dengan Email, NIP, Username tim, atau Nama Evaluator beserta kata sandi; akun Super Admin dibuat saat instalasi, sedangkan akun Evaluator dibuat otomatis saat impor/pembagian tim atau manual oleh Super Admin dengan sandi awal (`mustChangePassword` wajib ganti pada login pertama/setelah reset) serta vault kata sandi terenkripsi untuk dilihat/disalin/direset/dinonaktifkan oleh Super Admin. Evaluator mengakses Pantau Wawancara tim, formulir wawancara (kartu Survei L & tabel Jawaban Survei `L4_01..L4_03`), Hasil Survei Tim, Rekapitulasi Keberlanjutan Tim, Ekspose Data Tim, dan PDF per peserta timnya; menu administratif serta Paparan Slide/AI/PPTX/PDF keseluruhan tertutup bagi Evaluator (UR-F-07, UR-F-13, UR-F-14, UR-F-16, UR-F-17). |
| **FR-07**  | Data Kosong                | Data yang belum tersedia tidak boleh ditampilkan sebagai angka nol maupun diisi nilai perkiraan. Peserta tanpa nilai wawancara tampil KOSONG dan dikecualikan dari rekap wawancara (UR-N-02).                                                                                                                                                                                                                                                                                                                       |
| **FR-08**  | Ekspose dan Ekspor         | Sistem menyajikan tab Ekspose Data 13 kolom serta tab Paparan Slide enam salindia (lima grafik beserta Pembahasan empat poin dan Catatan Konfirmasi Wawancara, ditambah salindia Kesimpulan & Rekomendasi). Sesuai kebijakan visibilitas NIP (**Opsi 2A**), nama dan NIP disembunyikan 100% dari Paparan Slide (6 salindia), berkas `.pptx`, dan muatan AI eksternal, sedangkan NIP tetap ditampilkan pada tabel kerja internal termasuk Ekspose Data dan PDF laporan Ekspose. Format ekspor mencakup PPTX, tiga laporan PDF resmi (Ekspose lanskap, per peserta, Rekapitulasi Keberlanjutan), dan CSV (UR-F-17, UR-F-19). |
| **FR-09**  | Wawancara & Pantau Wawancara | Menu terpadu Pantau Wawancara (`/pantau-wawancara`; `/wawancara` otomatis diarahkan sambil menjaga query `?status`) menyatukan daftar penilaian, filter Tim & Status ('Ada Nilai Kosong'), editor tautan rapat daring (Admin), kartu tim (Evaluator), tombol 'Buka Form', dan 'Unduh PDF' per peserta. Status wawancara peserta dinyatakan Selesai apabila dokumen Proper telah diunggah dan ditandai selesai (`markSelesai`) atau keempat kriteria inti (`menengah`, `jangkaPanjang`, `seluruhTujuan`, `manfaat`) telah terisi (UR-F-13, UR-F-14). |
| **FR-10**  | Rekapitulasi Keberlanjutan | Sistem menghitung proporsi konfirmasi YA, TIDAK, dan Belum Dikonfirmasi pada kelima kriteria wawancara, rata-rata persentase YA, serta sebaran empat kategori (`0–25%`, `>25–50%`, `>50–75%`, `>75–100%`), dilengkapi ekspor PDF Rekapitulasi Keberlanjutan dengan cakupan penuh bagi Super Admin dan terisolasi tim bagi Evaluator (UR-F-18, UR-F-19). |

**5.3 Ringkasan Rumus dan Rekap Acuan**

Ringkasan rumus inti perhitungan mengacu pada URD Bab 6:

| **Besaran**         | **Rumus Perhitungan**                                                                                                                                                      |
| ------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Nilai Survei (L)    | Rata-rata tiga item Hasil Aksi Perubahan pada survei (item 35, 36, dan 37) dikalikan 25.                                                                                   |
| Nilai Wawancara (M) | Rata-rata tiga kriteria wawancara yang berpasangan (Target Jangka Panjang, Seluruh Tujuan, dan Manfaat).                                                                   |
| Total Form          | Jumlah berbobot lima kriteria: (0,20 × Target Jangka Menengah) + (0,20 × Target Jangka Panjang) + (0,20 × Seluruh Tujuan) + (0,30 × Manfaat) + (0,10 × Teknik Komunikasi). |
| Selisih             | Nilai wawancara dikurangi nilai survei (M − L).                                                                                                                            |
| Rentang             | 0, 1–25, 26–50, 51–75, dan 76–100.                                                                                                                                         |

Rekap acuan pengujian pada dataset contoh 30 peserta (urutan rentang 0, 1–25, 26–50, 51–75, 76–100; sumber Form Penilaian sesuai URD Bab 6.6):

| **Grafik**             | **Rekap Survei**    | **Rekap Wawancara**                                       |
| ---------------------- | ------------------- | --------------------------------------------------------- |
| 1 — Menengah / Panjang | —                   | Menengah \[0, 0, 7, 11, 11\]; Panjang \[0, 0, 7, 12, 10\] |
| 2 — Jangka Panjang     | \[0, 0, 5, 19, 6\]  | \[0, 0, 7, 12, 10\]                                       |
| 3 — Seluruh Tujuan     | \[0, 0, 4, 20, 6\]  | \[0, 0, 7, 9, 13\]                                        |
| 4 — Manfaat            | \[0, 0, 1, 19, 10\] | \[0, 1, 7, 6, 15\]                                        |
| 5 — Keseluruhan L / M  | \[0, 0, 1, 17, 12\] | \[0, 1, 6, 15, 7\]                                        |

**6\. Persyaratan Non-Fungsional**

Ringkasan persyaratan kualitas sistem selaras dengan URD Bab 8 (UR-N-01 hingga UR-N-09):

| **Kode & Aspek**                             | **Persyaratan**                                                                                                                                                                                                | **Ukuran Keberhasilan**                                                                                                                                                                                                                               |
| -------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| UR-N-01 — Ketepatan Hitung                   | Seluruh keluaran perhitungan sistem wajib identik dengan rumus Bab 6 URD dan rekap acuan Bab 6.6.                                                                                                              | Rekap lima grafik cocok 100% dengan Bab 6.6 tanpa selisih satu peserta pun.                                                                                                                                                                           |
| UR-N-02 — Transparansi Data Kosong           | Data yang belum tersedia tidak boleh ditampilkan sebagai angka nol atau diisi nilai perkiraan.                                                                                                                 | Peserta tanpa wawancara tampil KOSONG dan rekap wawancara berkurang satu.                                                                                                                                                                             |
| UR-N-03 — Perlindungan Data pada AI & Paparan | Layanan AI eksternal dan Paparan Slide / `.pptx` hanya menerima atau menampilkan data agregat tanpa nama, NIP/NIK, surel, maupun nomor telepon; NIP dibatasi pada tabel kerja internal (Bab 8 A-07).           | 0 atribut identitas (nama, NIP/NIK, kontak) pada muatan AI maupun Paparan Slide / `.pptx`.                                                                                                                                                            |
| UR-N-04 — Keberlangsungan Tanpa AI           | Sistem tetap menyajikan Ekspose lengkap apabila layanan AI tidak tersedia atau kunci API belum dikonfigurasi.                                                                                                  | Pembahasan otomatis terisi dari templat deterministik dan dapat disunting manual.                                                                                                                                                                     |
| UR-N-05 — Ketertelusuran Data                | Setiap nilai tersimpan mencatat atribut sumbernya agar hasil hitung dapat diaudit kembali.                                                                                                                     | Atribut sumber tercatat sebagai Form, Ekspose, atau Jawaban pada setiap nilai.                                                                                                                                                                        |
| UR-N-06 — Pembatasan Hak Akses               | Setiap peran pengguna hanya diizinkan mengakses menu dan data sesuai otorisasinya.                                                                                                                             | Login Evaluator tidak menampilkan menu Buat Kegiatan, Input Data, Pembagian Tim, Perbandingan, Paparan Slide/AI/PPTX, maupun Kelola Evaluator; rute Hasil Survei Tim, Pantau Wawancara, Rekapitulasi Keberlanjutan, dan Ekspose Data Tim terisolasi tim. |
| UR-N-07 — Integritas Data Impor              | Data hasil impor Excel bersifat baca-saja dan tidak dapat diubah, dihapus, atau ditimpa melalui aplikasi.                                                                                                      | Tidak tersedia tombol ubah/hapus pada data impor; percobaan modifikasi ditolak (HTTP 403).                                                                                                                                                            |
| UR-N-08 — Determinisme Pembagian Tim         | Pembagian tim selalu menghasilkan komposisi konsisten: 10 peserta per evaluator dengan kelebihan pada tim awal.                                                                                                | Uji 30 peserta membentuk 3 tim berisi 10 orang; uji 31 peserta membentuk satu tim berisi 11 orang.                                                                                                                                                    |
| UR-N-09 — Standar Antarmuka & Aksesibilitas  | Antarmuka responsif, konsisten berwarna terang penuh (*light mode* `#FFFFFF`), memakai tipografi tabel `Inter tabular-nums`, dan jarak menu sidebar seragam pada desktop maupun seluler.                       | 0 overflow horizontal pada viewport `1280×720`, `1440×900`, dan `390×844`; sidebar desktop tampil rapi tanpa scrollbar berlebih; struktur semantik tabel benar.                                                                                      |

Arsitektur platform berbasis web menggunakan Next.js (App Router), TypeScript, Prisma ORM, Chart.js, `pptxgenjs` (ekspor presentasi `.pptx`), dan modul generator PDF 1.4 murni Node.js (laporan PDF resmi) dengan perhitungan di sisi server; mendukung PostgreSQL (Neon PostgreSQL) pada produksi dan SQLite pada pengembangan lokal, antrean tugas AI asinkron (`AiJob`), serta membaca kunci API Gemini dari variabel lingkungan lokal (`GEMINI_API_KEY`).

**7\. Alur Pengguna**

**7.1 Super Admin**

Super Admin masuk menggunakan Email dan kata sandi, lalu membuat kegiatan evaluasi baru melalui enam kolom isian wajib (Nama Kegiatan, Jenis Pelatihan PKA/PKP/PKN, Penyelenggara, Lokasi, Tanggal Mulai, dan Tanggal Selesai). Ketika memilih kegiatan, Super Admin diarahkan ke dasbor **Ringkasan Kegiatan** yang menampilkan kartu Nilai Utama Evaluasi, Panduan Alur Pengelolaan Kegiatan (4 tahap), Ringkasan Grafik Ekspose, serta banner status kelengkapan/selisih tanpa duplikasi tabel daftar. Super Admin mengimpor dua berkas Excel sumber (Olah Data dan Form Penilaian) dan meninjau panel peringatan selisih antarberkas apabila ditemukan perbedaan nilai. Berikutnya, Super Admin membagi peserta ke tim evaluator (mode kolom Excel, otomatis 10 peserta per tim, atau acak), mengelola akun & sandi Evaluator via *password vault* terenkripsi, serta mengisi tautan rapat daring per tim. Selama tahap wawancara, Super Admin memantau progres lintas tim di menu terpadu **Pantau Wawancara** (status `Selesai` tercapai bila Proper terunggah serta ditandai selesai atau empat kriteria inti terisi), mengunduh laporan PDF individu per peserta, serta meninjau **Hasil Survei Keseluruhan** (beserta analisis AI tema terbuka), **Rekapitulasi Keberlanjutan** (+ PDF), dan tabel **Perbandingan**. Pada tahap akhir, Super Admin membuka halaman **Ekspose** untuk meninjau tab `Ekspose Data` 13 kolom maupun tab `Paparan Slide` enam salindia beserta Pembahasan AI via antrean `AiJob` (dengan modal konfirmasi apabila ada data belum lengkap), lalu mengekspornya ke format PPTX, PDF lanskap, atau CSV.

**7.2 Evaluator**

Evaluator masuk menggunakan Email, NIP, Username tim, atau Nama Evaluator dan kata sandi, dengan kewajiban mengganti sandi awal saat login pertama (serta setelah kata sandi direset oleh Super Admin). Setelah memilih kegiatan pada Daftar Kegiatan, Evaluator diarahkan langsung ke **Pantau Wawancara** tim binaannya dengan menu Ruang Kerja terbatas pada kegiatan penugasan: **Pantau Wawancara**, **Hasil Survei Tim**, **Rekapitulasi Keberlanjutan**, dan **Ekspose Data Tim** (tanpa menu administratif maupun Paparan Slide/AI/PPTX). Dari Pantau Wawancara (yang memuat pintasan tim, 4 kartu statistik tim, serta tombol `Unduh PDF` per peserta), Evaluator membuka formulir wawancara peserta dalam timnya: di atas kolom nilai tampil bukti Proper peserta (Data Jangka Menengah, status bukti, dan pratinjau foto evidence) beserta kartu Skor Survei (L) dan tabel rincian **Jawaban Survei** (`L4_01..L4_03`, Skala `1–4` dan Konversi `100`). Evaluator mengisi lima kriteria wawancara (skala 0–100 dengan rubrik ≤ 60, 61–79, 80–89, dan 90–100) beserta kolom Hasil Wawancara dan Bukti, lalu memilih Status Konfirmasi (Belum Konfirmasi, YA, atau TIDAK). Nilai dapat disimpan sebagai draf; status wawancara dinyatakan `Selesai` apabila peserta sudah mengunggah dokumen Proper dan Evaluator menekan 'Simpan dan Tandai Selesai' atau seluruh empat kriteria inti (`menengah`, `jangkaPanjang`, `seluruhTujuan`, `manfaat`) telah terisi. Evaluator juga dapat meninjau grafik tim serta status isi Alumni/Atasan di **Hasil Survei Tim**, mengunduh PDF **Rekapitulasi Keberlanjutan** timnya, dan memeriksa tabel 13 kolom tim di **Ekspose Data Tim**.

**7.3 Peserta / Alumni**

Peserta mengakses Link Public tanpa login melalui tiga langkah berurutan. Langkah 1 (Pilih Kegiatan): memilih nama kegiatan evaluasi yang sedang berlangsung. Langkah 2 (Verifikasi Identitas): memasukkan NIP/NIK sehingga sistem mencocokkan identitas serta menampilkan nama, jabatan, instansi, dan status dokumen sebelumnya. Langkah 3 (Isi Capaian dan Unggah Berkas): melengkapi Judul Inovasi/Proper, rencana dan status pelaksanaan Milestone Jangka Menengah serta Jangka Panjang (Sudah Dilaksanakan atau Belum Dilaksanakan beserta foto bukti apabila sudah dilaksanakan), uraian Kondisi Proper Saat Ini, lalu mengunggah dokumen Proper (PDF, Word, PowerPoint, Excel, ZIP, atau RAR maksimal 3 MB; berkas gambar ditolak). Unggahan baru secara otomatis menggantikan dokumen sebelumnya agar Evaluator selalu meninjau versi mutakhir.

**8\. Asumsi, Batasan, dan Risiko**

| **Kode** | **Asumsi / Batasan / Risiko**                                                                                                                                      | **Dampak dan Mitigasi**                                                                                                  |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------ |
| **A-01** | Form Penilaian ditetapkan sebagai sumber resmi nilai wawancara; setiap selisih terhadap lembar ekspose dicatat pada panel peringatan.                              | Menjamin satu sumber kebenaran yang dapat diaudit; perubahan acuan di masa depan dapat dicatat sebagai pembaruan aturan. |
| **A-02** | Dataset pengujian awal mencakup satu angkatan PKP (30 peserta), sedangkan sistem mendukung banyak kegiatan (PKA, PKP, PKN).                                        | Mekanisme impor dirancang seragam sehingga siap menerima berkas PKA dan PKN begitu tersedia.                             |
| **A-03** | Infrastruktur hosting produksi akhir ditentukan oleh kebijakan TI instansi.                                                                                        | Arsitektur Next.js + Prisma/PostgreSQL dirancang portabel agar mudah dipasang pada peladen pilihan instansi.             |
| **A-04** | Batas ukuran unggahan dokumen Proper ditetapkan maksimal 3 MB per berkas.                                                                                          | Menjaga efisiensi penyimpanan dan kecepatan akses; keterangan batas 3 MB ditampilkan jelas pada halaman Link Public.     |
| **A-05** | Narasi Pembahasan AI pada Salindia 6 dirancang akurat setelah seluruh peserta mengunggah bukti; sebelumnya angka kelengkapan dapat berbeda dari hitungan langsung. | Perilaku disengaja sesuai rancangan; baris Ringkasan Dasar Rekomendasi tetap menampilkan hitungan langsung (live count). |
| **A-06** | Kunci API Gemini dibaca dari berkas variabel lingkungan setempat (.env).                                                                                           | Jika kunci belum diisi atau layanan tidak tersedia, sistem otomatis memakai templat deterministik (UR-N-04).             |
| **A-07** | NIP merupakan data kepegawaian internal di lingkungan BPSDM dan ditampilkan pada tabel kerja operasional (Daftar Peserta, Pantau Wawancara, Perbandingan, tab Ekspose Data, serta laporan PDF Ekspose). | Sesuai kebijakan **Opsi 2A**, nama dan NIP disembunyikan 100% dari Paparan Slide (6 salindia), ekspor `.pptx`, dan seluruh muatan AI eksternal; penggunaan demo di luar instansi memakai data anonim/dummy. |
| **R-01** | Akun Evaluator yang dibuat otomatis saat impor/pembagian tim maupun manual oleh Super Admin menggunakan kata sandi awal bawaan. | Sistem mewajibkan penggantian kata sandi pada login pertama (`mustChangePassword`) serta menyediakan password vault terenkripsi dan tombol reset/nonaktif bagi Super Admin. |
| **R-02** | Perubahan pada Daftar Kegiatan, impor data, pembagian tim, atau penilaian wawancara harus segera tercermin pada antarmuka tanpa ketimpangan data antarhalaman. | Mekanisme pembaruan otomatis dan invalidasi cache server (`revalidasi rute/cache`) pascaaksi sudah diimplementasikan sehingga tampilan tetap sinkron tanpa muat ulang manual. |

**9\. Di Luar Ruang Lingkup**

Hal-hal berikut secara tegas berada di luar cakupan perancangan produk versi ini:

- **Modul Clustering Otomatis:** Pengelompokan (clustering) pola selisih survei dan wawancara (misalnya K-Means) dicatat sebagai peluang pengembangan lanjutan.
- **AI Membaca Dokumen Bukti Peserta:** Pemrosesan AI terhadap isi dokumen atau foto bukti unggahan peserta memerlukan kajian privasi tersendiri sebelum masuk peta jalan pengembangan.
- **AI Tanya-Jawab Bebas atas Data:** Fitur percakapan bebas atas data evaluasi berisiko menghasilkan halusinasi jika menjawab langsung dari data agregat.
- **AI Menulis Draf Laporan:** Penyusunan draf laporan lengkap oleh AI tidak disertakan demi menjaga akuntabilitas dan integritas pelaporan.
- **AI Prediksi Performa:** Model prediksi berbasis pembelajaran mesin tidak disarankan mengingat ukuran sampel per angkatan relatif kecil (n = 30).
- **Perbandingan 30 Pertanyaan Perubahan Perilaku per Peserta:** Hanya rata-rata per pertanyaan yang ditampilkan (URD Bab 6.7); perbandingan per peserta difokuskan pada tiga item Hasil Aksi Perubahan.

**10\. Persetujuan Dokumen**

Dengan membubuhkan tanda tangan di bawah ini, para pihak menyatakan bahwa persyaratan produk pada dokumen ini telah ditelaah dan disetujui sebagai acuan resmi perancangan dan pengembangan Sistem Evaluasi Pasca Pelatihan. Setiap perubahan terhadap ruang lingkup yang telah disepakati akan dicatat sebagai revisi resmi pada dokumen ini.

| **Peran**  | **Nama**      | **Tanda Tangan** | **Tanggal** |
| ---------- | ------------- | ---------------- | ----------- |
| Penyusun   | Indra Agustin |                  |             |
| Menyetujui |               |                  |             |

Catatan Persetujuan: apabila terdapat ketentuan yang memerlukan penyesuaian lanjutan, cantumkan kode fitur (PRD-F) atau kode kebutuhan (UR-F/UR-N) terkait pada ruang catatan di bawah ini agar perubahannya dapat ditelusuri.