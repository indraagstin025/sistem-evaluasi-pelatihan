## 2.2 Pengembangan Sistem

Model *Waterfall* dalam kerangka *System Development Life Cycle* (SDLC) mencakup analisis kebutuhan, perancangan sistem, implementasi, pengujian, penerapan sistem, dan pemeliharaan [14]. Dalam penelitian ini, dua berkas Excel menyediakan contoh masukan, aturan perhitungan, dan bentuk rekap yang dapat ditelaah sejak awal. Peneliti mendiskusikan alur kerja dan keluaran yang diperlukan dengan pembimbing eksternal. Gambar 1 memperlihatkan urutan pengembangan sistem.

*(Gambar 1. Adaptasi tahapan model Waterfall [14])*

Gambar 1 memperlihatkan enam tahap pengembangan. Pada tahap analisis, peneliti mencatat 20 kebutuhan fungsional dalam *User Requirements Document* (URD), mengelompokkannya menjadi 17 fitur dalam *Product Requirements Document* (PRD), lalu merincinya menjadi 15 spesifikasi fungsional dalam *Software Requirements Specification* (SRS). Perbedaan jumlah mencerminkan pengelompokan kebutuhan yang saling berkaitan. Pada tahap perancangan, peneliti menyusun *Software Design Document* (SDD) yang memuat rancangan 15 modul dan delapan diagram.

Aplikasi dikembangkan menggunakan Next.js dan TypeScript, dengan Prisma untuk akses basis data, Chart.js untuk visualisasi, dan Gemini API untuk fungsi AI. Peneliti menguji fungsi dan memeriksa hasil hitung terhadap data acuan. Aplikasi didemonstrasikan melalui Vercel dengan PostgreSQL pada Neon. Penerapan pada server internal BPSDM dan pemeliharaan operasional masih direncanakan.

## 2.3 Perbandingan Nilai dan Penanganan Data Kosong

Kajian evaluasi PKP di Pontianak juga membahas target jangka panjang, ketercapaian seluruh tujuan, dan manfaat Aksi Perubahan [4]. Pada instrumen Kabupaten Bogor, tiga butir survei alumni bernomor 35, 36, dan 37 memiliki padanan dalam wawancara. Peneliti memberi bobot yang sama kepada ketiga aspek dalam penghitungan rata-rata setiap instrumen. Target jangka menengah dan teknik komunikasi tetap masuk dalam Total Form karena keduanya merupakan bagian dari penilaian akhir evaluator. Perhitungan nilai survei, nilai wawancara, selisih, dan Total Form dirumuskan pada persamaan (1) hingga (4).

$$
S_i = 25 \times \frac{s_{i,35} + s_{i,36} + s_{i,37}}{3} \tag{1}
$$

$$
W_i = \frac{P_i + T_i + B_i}{3} \tag{2}
$$

$$
\Delta_i = W_i - S_i \tag{3}
$$

$$
F_i = 0{,}20 J_i + 0{,}20 P_i + 0{,}20 T_i + 0{,}30 B_i + 0{,}10 K_i \tag{4}
$$

dengan $S_i$ nilai survei, $s_{i,35}$–$s_{i,37}$ skor butir alumni, $W_i$ nilai wawancara tiga aspek berpasangan, $\Delta_i$ selisih (negatif berarti skor evaluator lebih rendah), $F_i$ Total Form berbobot, serta $J$ target jangka menengah, $P$ target jangka panjang, $T$ pencapaian seluruh tujuan, $B$ manfaat, dan $K$ teknik komunikasi.

Faktor 25 diperoleh dari 100 dibagi skor maksimum 4 dan mengikuti perhitungan pada berkas acuan. Skor survei 1–4 menghasilkan nilai 25–100, sedangkan nilai wawancara berada pada skala 0–100. Hasil dikelompokkan mengikuti label rentang BPSDM, yaitu 0, 1–25, 26–50, 51–75, dan 76–100. Ketika kelima nilai wawancara kosong, nilai wawancara, Total Form, dan selisih dibiarkan kosong. Nilai nol yang diberikan evaluator tetap dihitung sebagai hasil pengamatan.

## 2.4 Analisis Sensitivitas dan Pengujian Fungsional

Peneliti memeriksa hasil hitung melalui contoh individual dan pencocokan rekap. Pemeriksaan antarberkas mencakup empat kriteria wawancara pada 29 peserta, termasuk target jangka menengah, sehingga diperoleh 116 pasangan nilai. Setiap rekap memuat 50 frekuensi dari lima grafik, dua seri, dan lima rentang nilai. Peneliti mencocokkan keluaran aplikasi berbasis Form Penilaian terhadap tabel acuan dokumen kebutuhan (URD v1.1 subbab 6.6) dan hasil penghitungan ulang berbasis Form Penilaian, sedangkan rekap berbasis lembar ekspose dicocokkan terhadap grafik pada salindia 5–9 paparan lama BPSDM sebagai pembanding.

Dalam analisis sensitivitas, peneliti menerapkan persamaan (3) dua kali pada 29 peserta yang sama. Nilai survei, tiga aspek berpasangan, dan bobot setiap aspek dipertahankan. Sumber nilai wawancara diganti dari Form Penilaian ke lembar ekspose. Peneliti menghitung perubahan rata-rata dengan mengurangkan hasil berbasis Form Penilaian dari hasil berbasis lembar ekspose dan memeriksa tanda selisih setiap peserta. Dalam pengujian fungsional dengan metode kotak hitam (*black box testing*), peneliti membandingkan keluaran aplikasi dengan hasil yang diharapkan untuk setiap kriteria penerimaan. Kriteria dinyatakan terpenuhi jika keluaran aplikasi sesuai dengan hasil yang diharapkan.

Salah satu metode untuk memeriksa draf jawaban model bahasa menggunakan pertanyaan verifikasi [15]. Penelitian lain mengkaji pemeriksaan fakta untuk mendeteksi kekeliruan dalam ringkasan artikel ilmiah [16]. Dalam penelitian ini, pemeriksaan narasi berfokus pada kecocokan angka yang disebutkan dengan frekuensi yang dihitung sistem.

Untuk penyusunan narasi grafik, sistem mengirim frekuensi agregat tanpa nama dan NIP kepada model bahasa. Sistem memeriksa empat angka kunci dalam narasi perbandingan survei dan wawancara. Jika salah satu angka tidak sesuai dengan rekap, sistem mengganti seluruh narasi dengan templat yang menggunakan angka dari rekap. Untuk pengelompokan tema, sistem membersihkan identitas pribadi dari jawaban terbuka dan catatan evaluator sebelum pemrosesan. Pengelola meninjau tafsir dan rekomendasi sebelum paparan.

---

# 3. HASIL DAN PEMBAHASAN

## 3.1 Hasil Implementasi Sistem

Sistem mendukung PKP, PKA, dan Pelatihan Kepemimpinan Nasional (PKN) dengan metode perhitungan yang sama. Pengujian dengan data nyata terbatas pada satu angkatan PKP. Aplikasi menghubungkan delapan langkah kerja, mulai dari pembuatan kegiatan, impor dua berkas Excel, pembagian tim, pengunggahan bukti, pencatatan wawancara, peninjauan survei, perbandingan nilai, hingga penyusunan paparan. Pengelola dapat menelusuri nilai dari tabel peserta ke distribusi pada lima grafik. Aplikasi menghasilkan enam salindia yang terdiri atas lima grafik dan satu salindia kesimpulan serta rekomendasi. Hasil dapat diekspor dalam format PPTX, PDF, dan CSV sesuai hak akses pengguna.

Pada data uji, 30 peserta terbagi ke dalam tiga tim dengan masing-masing sepuluh peserta. Penambahan status Belum Konfirmasi membantu evaluator membedakan informasi yang belum diperiksa dari jawaban Tidak. Data profil peserta dan skor survei hasil impor dipertahankan sebagai data baca-saja, sedangkan nilai wawancara dari Form Penilaian tetap dapat ditinjau dan diperbarui evaluator sesuai kewenangannya.

## 3.2 Hasil Perbandingan Penilaian Alumni dan Evaluator

Tabel 1 menyajikan contoh penerapan keempat persamaan pada satu peserta yang memiliki data lengkap.

**Tabel 1. Contoh perhitungan nilai Peserta 01**

| Ukuran | Perhitungan | Hasil |
| :--- | :--- | ---: |
| Survei | (3 + 3 + 3) / 3 × 25 | 75,00 |
| Wawancara | (88 + 93 + 94) / 3 | 91,67 |
| Selisih | 91,67 − 75,00 | +16,67 |
| Total Form | 0,20×92 + 0,20×88 + 0,20×93 + 0,30×94 + 0,10×90 | 91,80 |

Pada Tabel 1, nilai wawancara Peserta 01 lebih tinggi 16,67 poin daripada nilai survei. Total Form mencapai 91,80 karena turut memperhitungkan target jangka menengah dan teknik komunikasi dengan bobot yang ditetapkan. Sebaliknya, Peserta 29 memiliki nilai survei 83,33 dan tidak mengikuti wawancara. Nilai surveinya tetap masuk dalam rekap 30 peserta, sedangkan nilai wawancara, Total Form, dan selisihnya dibiarkan kosong.

Pada seluruh 30 peserta yang memiliki data survei valid, rata-rata nilai survei adalah 78,33 (jumlah nilai 2.350 dibagi 30), yakni angka yang tampil pada ringkasan survei aplikasi dan laporan PDF Ekspose. Untuk menghitung selisih berpasangan terhadap wawancara, Peserta 29 (nilai survei 83,33 dengan wawancara kosong) dikeluarkan agar kedua instrumen dibandingkan pada himpunan peserta yang sama. Pada 29 pasangan lengkap tersebut, rata-rata nilai survei menjadi 78,16 (jumlah nilai 2.266,67 dibagi 29) dan rata-rata nilai wawancara berbasis Form Penilaian adalah 64,00. Nilai wawancara lebih rendah daripada nilai survei pada 19 peserta dan lebih tinggi pada 10 peserta. Rata-rata selisih mencapai −14,16 poin (64,00 dikurangi 78,16), dengan selisih terendah −70 poin pada Peserta 26 dan tertinggi +20 poin pada Peserta 08. Dengan demikian, arah selisih Peserta 01 berbeda dari kecenderungan rata-rata kelompok.

Perbedaan antara skor diri dan skor penilai lain juga dilaporkan pada kajian perilaku kepemimpinan [6]. Sebuah studi menunjukkan bahwa arah perbedaan penilaian peserta dan penyelia dapat berubah menurut tahap perkembangan peserta [17]. Studi lain membandingkan penilaian diri dengan penilaian penguji menurut ranah kompetensi dan menghitung selisih sebagai skor diri dikurangi skor penguji [18]. Dalam penelitian ini, skor wawancara dikurangi skor survei. Dengan demikian, tanda negatif menunjukkan bahwa skor evaluator lebih rendah.

Dalam tugas penyusunan butir soal, calon guru cenderung menilai hasilnya sendiri lebih longgar daripada dosen [19]. Dalam sampel PKP, sepuluh peserta justru memperoleh skor wawancara lebih tinggi. Perbedaan arah tersebut menunjukkan perlunya memeriksa hasil setiap peserta sebelum menarik kesimpulan tentang kelompok.

## 3.3 Perbedaan Antarberkas dan Distribusi Lima Grafik

Pencocokan 116 pasangan nilai antara Form Penilaian dan lembar ekspose menunjukkan 28 perbedaan pada delapan peserta. Perbedaan terbesar terdapat pada aspek manfaat Peserta 27, dengan nilai 15 pada Form Penilaian dan 60 pada lembar ekspose. Selisih absolut kedua catatan mencapai 45 poin. Riwayat perubahan berkas belum cukup untuk memastikan penyebabnya sehingga BPSDM perlu meninjau catatan yang berbeda.

Pada 29 pasangan lengkap, rata-rata survei tetap 78,16. Rata-rata wawancara mencapai 64,00 berdasarkan Form Penilaian dan 70,61 berdasarkan lembar ekspose. Rata-rata selisih berubah dari −14,16 menjadi −7,55 poin sehingga kesenjangan rata-rata menyusut 6,61 poin. Besar selisih berubah pada delapan peserta dan tetap pada 21 peserta. Misalnya, selisih Peserta 26 berubah dari −70 menjadi −40 poin. Tidak ada peserta yang mengalami pembalikan arah selisih. Pada kedua skenario, nilai wawancara lebih rendah daripada survei untuk 19 peserta dan lebih tinggi untuk 10 peserta.

Pemeriksaan mutu lembar kerja membantu mengidentifikasi potensi kesalahan pengolahan [7]. Pada data penelitian ini, perbedaan antara catatan pada formulir dan lembar ekspose dapat ditelusuri hingga peserta dan kriteria yang bersangkutan. Penetapan nilai yang berlaku masih memerlukan konfirmasi BPSDM.

Tabel 2 menyajikan jumlah peserta pada setiap rentang nilai untuk kelima grafik. Huruf F menunjukkan penghitungan wawancara berbasis Form Penilaian yang digunakan sebagai keluaran resmi aplikasi, sedangkan huruf E menunjukkan rekap berbasis lembar ekspose sebagai pembanding. Pada Grafik 1, pasangan angka menunjukkan wawancara jangka menengah dan jangka panjang. Pada Grafik 2–5, urutannya adalah survei dan wawancara.

**Tabel 2. Perbandingan distribusi peserta berdasarkan Form Penilaian (F) dan lembar ekspose (E) pada lima grafik**

| Grafik | Sumber | 76–100 | 51–75 | 26–50 | 1–25 | 0 |
| :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| 1 | F | 11:10 | **11:12** | **7:7** | 0:0 | 0:0 |
| 1 | E | 11:10 | 17:18 | 1:1 | 0:0 | 0:0 |
| 2 | F | 6:10 | 19:**12** | 5:**7** | 0:0 | 0:0 |
| 2 | E | 6:10 | 19:18 | 5:1 | 0:0 | 0:0 |
| 3 | F | 6:13 | 20:**9** | 4:**7** | 0:0 | 0:0 |
| 3 | E | 6:13 | 20:15 | 4:1 | 0:0 | 0:0 |
| 4 | F | 10:15 | 19:**6** | 1:**7** | 0:**1** | 0:0 |
| 4 | E | 10:15 | 19:13 | 1:1 | 0:0 | 0:0 |
| 5 | F | 12:**7** | 17:**15** | 1:**6** | 0:**1** | 0:0 |
| 5 | E | 12:8 | 17:20 | 1:1 | 0:0 | 0:0 |

Grafik 1 membandingkan capaian jangka menengah dan jangka panjang. Grafik 2, 3, dan 4 masing-masing menunjukkan target jangka panjang, pencapaian seluruh tujuan, dan manfaat Aksi Perubahan. Grafik 5 menampilkan perbandingan nilai keseluruhan pada tiga aspek. Pada Grafik 1, 2, dan 3, pergeseran berasal dari enam peserta wawancara yang berpindah dari rentang 51–75 ke rentang 26–50. Pada Grafik 4, lembar ekspose mencatat 13 peserta wawancara pada rentang 51–75, sedangkan Form Penilaian mencatat enam peserta; pada rentang 26–50, kedua sumber masing-masing mencatat satu dan tujuh peserta, serta satu peserta wawancara berada pada rentang 1–25 berdasarkan Form Penilaian (Peserta 27 dengan nilai manfaat 15). Pada Grafik 5, jumlah peserta wawancara pada rentang 76–100 berubah dari delapan menjadi tujuh peserta (Peserta 24 turun dari 76,67 menjadi 73,33), rentang 51–75 berubah dari 20 menjadi 15 peserta, rentang 26–50 bertambah dari satu menjadi enam peserta, dan rentang 1–25 bertambah menjadi satu peserta (Peserta 27 dengan rata-rata wawancara 25,00).

Keluaran aplikasi yang menetapkan Form Penilaian sebagai sumber resmi menghasilkan 50 frekuensi yang sesuai seluruhnya dengan tabel acuan URD v1.1 subbab 6.6 dan hasil penghitungan ulang berbasis Form Penilaian. Sebaliknya, penghitungan berdasarkan lembar ekspose menghasilkan 50 frekuensi yang cocok dengan grafik pada salindia 5–9 paparan lama BPSDM. Ketika kedua rekap dibandingkan, terdapat 15 posisi frekuensi yang berbeda pada kelima grafik (empat posisi pada Grafik 1, dua posisi pada Grafik 2, dua posisi pada Grafik 3, tiga posisi pada Grafik 4, dan empat posisi pada Grafik 5), sebagaimana ditunjukkan dengan cetak tebal pada Tabel 2. Pada pengujian KP-03, peneliti memverifikasi keluaran aplikasi terhadap ke-50 frekuensi berbasis Form Penilaian tersebut.

## 3.4 Pengujian Fungsional

Aplikasi memenuhi seluruh 15 dari 15 kriteria penerimaan (100%) pada skenario yang diuji setelah penyelarasan verifikasi narasi rentang nilai rendah pada KP-05. Tabel 3 merangkum hasil pengujian kotak hitam beserta bukti verifikasi otomatis untuk KP-03, KP-05, KP-06, dan KP-15.

**Tabel 3. Hasil pengujian fungsional aplikasi**

| Kriteria | Status | Hasil pengujian |
| :--- | :---: | :--- |
| KP-01, KP-02, KP-04, KP-07–KP-14 | Terpenuhi | Fungsi impor, perhitungan, penanganan data kosong, pengelolaan kegiatan, tim, bukti, akses, paparan, rekap, ekspor, serta navigasi berjalan sesuai skenario. |
| KP-03 | Terpenuhi | Bukti uji otomatis menunjukkan seluruh 50 frekuensi sesuai dengan acuan URD v1.1 subbab 6.6 berbasis Form Penilaian. Sistem mencatat 28 perbedaan nilai antarberkas pada delapan peserta. |
| KP-05 | Terpenuhi | Bukti uji otomatis dengan Gemini API setelah penguatan aturan verifikasi menunjukkan narasi Grafik 4 memuat seluruh angka rentang aktif Form Penilaian, yaitu 76–100 (survei 10 vs wawancara 15), 51–75 (survei 19 vs wawancara 6), 26–50 (survei 1 vs wawancara 7), dan 1–25 (survei 0 vs wawancara 1). |
| KP-06 | Terpenuhi | Bukti uji otomatis memastikan narasi valid diterima (sumber AI). Ketika satu angka kunci keliru (6 menjadi 13, 15 menjadi 14), angka rentang rendah (26–50/1–25) dihilangkan, atau klaim 35 peserta melebihi total 30, verifikasi menolak dan mengganti seluruh narasi dengan templat resmi. |
| KP-15 | Terpenuhi | Bukti uji otomatis memverifikasi pemblokiran di bawah 80% (70% ditolak HTTP 400; 80% diizinkan), antrean 6 pekerjaan dengan deduplikasi dan pembatalan 5 sisa antrean, pembersihan identitas dengan 0 kebocoran pada 169 catatan nyata, serta pengelompokan 6 tema terverifikasi dari 56 catatan kendala. |

Pada KP-03, kesesuaian 50 frekuensi menunjukkan bahwa aplikasi menghasilkan rekap sesuai dengan sumber yang dipilih. Kedua berkas sumber memuat 28 perbedaan nilai pada delapan peserta. BPSDM tetap perlu mengonfirmasi nilai yang berlaku.

Pengujian ulang KP-03, KP-05, KP-06, dan KP-15 dijalankan melalui skrip pengujian otomatis terhadap dua berkas Excel asli, basis data PostgreSQL nyata, dan pemanggilan langsung Gemini API. Pada KP-15, sistem memblokir pembuatan pembahasan AI ketika kelengkapan data wawancara kurang dari 80% (minimal 24 dari 30 peserta), menolak referensi tema palsu pada analisis terbuka, dan membersihkan seluruh identitas pribadi sebelum teks dikirim ke AI. Pada KP-05, pengujian awal memperlihatkan bahwa verifikasi yang hanya memeriksa empat angka pada rentang 76–100 dan 51–75 sempat meloloskan narasi tanpa angka eksplisit rentang 26–50 dan 1–25; setelah aturan prompt, templat cadangan, dan fungsi verifikasi diperluas mencakup rentang rendah (26–50 dan 1–25), uji ulang otomatis meluluskan seluruh cakupan KP-05 secara penuh.

## 3.5 Pembahasan Berbantuan AI

Pembahasan grafik disusun dalam empat poin, yaitu Konsentrasi Penilaian, Rentang Optimal (76–100), Rentang Dominan (51–75), dan Rentang Rendah (26–50 beserta 1–25 apabila terdapat peserta). Konsentrasi Penilaian menjelaskan rentang dengan frekuensi tertinggi pada setiap seri. Istilah Rentang Dominan mengikuti nama bagian dalam format paparan. Pada suatu seri, frekuensi tertinggi dapat berada di rentang lain.

Pada grafik perbandingan survei dan wawancara, fungsi pemeriksaan otomatis (`verifikasiHasilAI`) awalnya memeriksa struktur empat poin substantif, empat angka kunci pada rentang 76–100 serta 51–75, dan ketiadaan klaim jumlah peserta yang melampaui total responden. Grafik 1 menggunakan dua seri wawancara sehingga memakai pemetaan dua seri wawancara. Pada evaluasi awal terhadap hasil uji otomatis Grafik 4 berbasis Form Penilaian, model Gemini memang memuat keempat angka kunci secara tepat (10, 15, 19, dan 6 tanpa angka lembar ekspose lama 13), tetapi poin keempat hanya menyebut rentang 26–50 secara kualitatif sebagai sangat minim tanpa menuliskan 1 peserta survei dan 7 peserta wawancara (24,1% dari 29 peserta wawancara) serta melewatkan 1 peserta wawancara pada rentang 1–25 (total 8 dari 29 peserta wawancara atau 27,6% bernilai 50 ke bawah). Selain itu, pada templat cadangan Grafik 4 sempat ditemukan pengulangan rentang 76–100 ketika total peserta 76–100 dan 51–75 bernilai seri (masing-masing 25), serta ketidakselarasan penyajian rata-rata survei keseluruhan (78,33) terhadap selisih berpasangan (−14,16) pada Slide 6.

Sebagai tindak lanjut, aturan prompt, templat cadangan, dan `verifikasiHasilAI` diperkuat agar turut mewajibkan penyebutan angka eksplisit pada rentang 26–50 serta rentang 1–25 (apabila bernilai lebih dari nol), memisahkan rata-rata survei keseluruhan (78,33 pada 30 peserta) dari rata-rata survei pasangan lengkap (78,16 pada 29 peserta) pada konteks Slide 6, serta menghilangkan pengulangan status konfirmasi pada poin keempat. Pada uji ulang otomatis KP-05 setelah perbaikan, pemanggilan langsung Gemini (`gemini-3-flash-preview`) menghasilkan narasi empat poin (sumber AI) yang akurat di seluruh rentang aktif Grafik 4: 10 responden survei dan 15 responden wawancara pada rentang 76–100, 19 responden survei dan 6 responden wawancara pada rentang 51–75, 1 responden survei dan 7 responden wawancara pada rentang 26–50, serta 0 responden survei dan 1 responden wawancara pada rentang 1–25.

Pada uji otomatis KP-06, narasi valid diterima dengan status sumber AI, sedangkan simulasi penyimpangan satu angka kunci (mengubah 6 menjadi 13 atau 15 menjadi 14), penghilangan angka rentang rendah (26–50 dan 1–25), maupun klaim 35 peserta (melebihi total 30 peserta) seluruhnya ditolak dan otomatis diganti dengan templat cadangan resmi yang memuat keempat rentang aktif tanpa duplikasi. Temuan iterasi verifikasi ini sejalan dengan penelitian tentang narasi visualisasi yang membedakan kekeliruan angka dari kesalahan label dan penafsiran tren [12], serta studi grafik batang yang menunjukkan bahwa model bahasa dapat menghasilkan simpulan kurang akurat secara faktual [20]. Meskipun pemeriksaan otomatis kini mengunci seluruh rentang aktif, pemeriksaan keberadaan angka tetap belum menjamin ketepatan pasangan angka terhadap seri maupun ketepatan penafsiran kualitatif, sehingga peninjauan dan penyuntingan manual oleh Super Admin tetap diperlukan sebelum paparan.

## 3.6 Interpretasi, Pembanding, dan Keterbatasan

Penggunaan kuesioner dan wawancara juga dijumpai pada evaluasi PKA [3]. Dalam penelitian tersebut, alumni dan mentor menjadi sumber informasi. Pada PKP di Kabupaten Bogor, peneliti memasangkan jawaban alumni dengan penilaian evaluator pada tiga aspek yang juga dibahas dalam evaluasi PKP di Pontianak [4].

Kajian terdahulu membahas rancangan sistem untuk evaluasi penyelenggaraan pelatihan [9], perancangan sistem pascapelatihan [10], dan visualisasi data peserta melalui dasbor [11]. Penelitian ini memperluas pembahasan tersebut dengan menelusuri nilai dari catatan individu hingga rekap dan mengukur perubahan hasil ketika sumber wawancara diganti. Pada angkatan ini, kedua sumber menghasilkan kesimpulan yang sama tentang siapa yang memperoleh nilai wawancara lebih rendah. Namun, besarnya kesenjangan rata-rata berbeda 6,61 poin. Karena itu, pengelola perlu memeriksa sumber angka sebelum menafsirkan besarnya perbedaan penilaian.

Hasil penelitian terbatas pada satu angkatan dengan 29 pasangan lengkap. Perbedaan batas bawah skor survei dan wawancara perlu dipertimbangkan ketika menafsirkan besar selisih. Penelitian ini belum mengukur penghematan waktu, memastikan penyebab perbedaan catatan, atau menguji ketepatan seluruh interpretasi AI. Pengujian dengan data nyata angkatan lain diperlukan untuk menilai konsistensi pengolahan data. Analisis ini belum menentukan catatan mana yang paling mencerminkan penilaian evaluator.

---

# 4. KESIMPULAN DAN SARAN

Sistem web menghubungkan perbandingan tiga aspek Aksi Perubahan dengan penelusuran sumber nilai. Pemeriksaan 116 pasangan nilai menemukan 28 perbedaan pada delapan peserta, dan kedua rekap berbeda pada 15 posisi frekuensi. Rata-rata nilai survei pada seluruh 30 responden adalah 78,33, sedangkan pada 29 peserta dengan pasangan lengkap adalah 78,16. Pada 29 pasangan lengkap tersebut, kesenjangan rata-rata menyusut 6,61 poin (dari −14,16 menjadi −7,55) ketika sumber wawancara diganti dari Form Penilaian ke lembar ekspose, sementara arah selisih setiap peserta tetap sama. Hasil ini mendukung pencantuman sumber nilai pada rekap dan narasi grafik. Dalam pengujian fungsional beserta verifikasi otomatis, setelah aturan verifikasi narasi diperluas mencakup rentang nilai rendah (26–50 dan 1–25), aplikasi memenuhi seluruh 15 dari 15 kriteria penerimaan pada skenario yang diuji.

Penelitian selanjutnya perlu menguji mekanisme pendeteksian otomatis terhadap angka yang tertukar antara seri survei dan wawancara serta mengevaluasi ketepatan penafsiran kualitatif dan rekomendasi AI bersama evaluator. Pengujian menggunakan data nyata dari angkatan PKP lain serta dari PKA dan PKN diperlukan untuk menilai konsistensi hasil. Pengembangan selanjutnya dapat diarahkan pada analisis tren longitudinal lintas angkatan serta integrasi penerapan pada server internal BPSDM untuk kebutuhan operasional berkelanjutan.
