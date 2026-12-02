# 8 Diagram Software Design Document (SDD) - Kertas A4 & Latar Transparan

Dokumen ini menyimpan seluruh kode sumber Mermaid (`v1.1`) untuk 8 diagram SDD Sistem Evaluasi Pasca Pelatihan dengan konfigurasi tema terang (`theme: "base"`) dan latar kanvas transparan (`"background": "transparent"`), serta tautan ke file hasil render siap pakai untuk Microsoft Word (`png/` dan `svg/`).

## Daftar File Siap Tempel ke Microsoft Word

- Folder PNG transparan (resolusi tinggi): [png/](file:///c:/Users/Indra/Documents/Documents/Semester%207/perbandingan-hasil/docs/diagrams/png)
- Folder SVG vektor transparan: [svg/](file:///c:/Users/Indra/Documents/Documents/Semester%207/perbandingan-hasil/docs/diagrams/svg)
- Galeri preview A4 mode terang (untuk cetak/browser): [preview-a4-word.html](file:///c:/Users/Indra/Documents/Documents/Semester%207/perbandingan-hasil/docs/diagrams/preview-a4-word.html)

## 1. Diagram Arsitektur Sistem (3 Lapisan + Gemini Eksternal)

- PNG Transparan: [01-arsitektur.png](file:///c:/Users/Indra/Documents/Documents/Semester%207/perbandingan-hasil/docs/diagrams/png/01-arsitektur.png)
- SVG Transparan: [01-arsitektur.svg](file:///c:/Users/Indra/Documents/Documents/Semester%207/perbandingan-hasil/docs/diagrams/svg/01-arsitektur.svg)

```mermaid
%%{init: {"theme":"base","themeVariables":{"background":"transparent","mainBkg":"#f4f4f5","primaryColor":"#f4f4f5","primaryTextColor":"#09090b","primaryBorderColor":"#18181b","secondaryColor":"#ffffff","secondaryTextColor":"#09090b","secondaryBorderColor":"#18181b","tertiaryColor":"#fafafa","tertiaryTextColor":"#09090b","tertiaryBorderColor":"#18181b","nodeBorder":"#18181b","nodeTextColor":"#09090b","textColor":"#09090b","lineColor":"#18181b","clusterBkg":"transparent","clusterBorder":"#52525b","titleColor":"#09090b","edgeLabelBackground":"#ffffff","actorBkg":"#f4f4f5","actorBorder":"#18181b","actorTextColor":"#09090b","signalColor":"#09090b","signalTextColor":"#09090b","labelBoxBkgColor":"#ffffff","labelBoxBorderColor":"#52525b","labelTextColor":"#09090b","loopTextColor":"#09090b","noteBkgColor":"#fafafa","noteBorderColor":"#52525b","noteTextColor":"#09090b","attributeBackgroundColorOdd":"#ffffff","attributeBackgroundColorEven":"#f4f4f5","fontFamily":"Segoe UI, Calibri, Arial, sans-serif","fontSize":"14px"}}}%%
flowchart TB
  subgraph P["Lapisan Presentasi (Browser / Client - Light-Only)"]
    direction LR
    P1["Antarmuka Web Next.js\n(React, Tailwind CSS, Chart.js\n& Blob Upload Client)"]
    P2["Portal Publik & Keluaran Resmi\n(Link Public, PPTX, PDF 1.4 & CSV)"]
  end

  subgraph L["Lapisan Logika Aplikasi (Next.js Server - M-01 s.d. M-15)"]
    direction LR
    L1["Middleware JWT (jose) & Guard Peran\nAPI Routes (31 Endpoint /api/*)"]
    L2["Impor Excel (xlsx), Kalkulator Rumus,\nPembagian Tim & Rekap Keberlanjutan"]
    L3["Generator PPTX (pptxgenjs), PDF 1.4 Node.js,\nAntrean AiJob + Tema Terbuka (Opsi 2A)"]
  end

  subgraph D["Lapisan Data (Persistensi)"]
    direction LR
    D1["Prisma ORM\n(13 Entitas - prisma/schema.prisma)"]
    D2[("Basis Data Utama\nPostgreSQL (pg_trgm) / SQLite")]
  end

  E1["Layanan Eksternal:\nGoogle Gemini API\n(GEMINI_API_KEY via .env)"]

  P1 --> L1
  P2 --> L1
  L1 --> L2
  L1 --> L3
  L2 --> D1
  L3 --> D1
  D1 --> D2
  L3 -- "Agregat & teks tersanitasi (HTTPS, tanpa Nama/NIP)" --> E1
  E1 -- "Respons JSON terstruktur" --> L3
```

## 2. Diagram Use Case

- PNG Transparan: [02-use-case.png](file:///c:/Users/Indra/Documents/Documents/Semester%207/perbandingan-hasil/docs/diagrams/png/02-use-case.png)
- SVG Transparan: [02-use-case.svg](file:///c:/Users/Indra/Documents/Documents/Semester%207/perbandingan-hasil/docs/diagrams/svg/02-use-case.svg)

```mermaid
%%{init: {"theme":"base","themeVariables":{"background":"transparent","mainBkg":"#f4f4f5","primaryColor":"#f4f4f5","primaryTextColor":"#09090b","primaryBorderColor":"#18181b","secondaryColor":"#ffffff","secondaryTextColor":"#09090b","secondaryBorderColor":"#18181b","tertiaryColor":"#fafafa","tertiaryTextColor":"#09090b","tertiaryBorderColor":"#18181b","nodeBorder":"#18181b","nodeTextColor":"#09090b","textColor":"#09090b","lineColor":"#18181b","clusterBkg":"transparent","clusterBorder":"#52525b","titleColor":"#09090b","edgeLabelBackground":"#ffffff","actorBkg":"#f4f4f5","actorBorder":"#18181b","actorTextColor":"#09090b","signalColor":"#09090b","signalTextColor":"#09090b","labelBoxBkgColor":"#ffffff","labelBoxBorderColor":"#52525b","labelTextColor":"#09090b","loopTextColor":"#09090b","noteBkgColor":"#fafafa","noteBorderColor":"#52525b","noteTextColor":"#09090b","attributeBackgroundColorOdd":"#ffffff","attributeBackgroundColorEven":"#f4f4f5","fontFamily":"Segoe UI, Calibri, Arial, sans-serif","fontSize":"14px"}}}%%
flowchart LR
  subgraph ACT[" "]
    direction TB
    SA["Aktor:\nSuper Admin"]
    EV["Aktor:\nEvaluator\n(Terisolasi per Tim)"]
    PS["Aktor:\nPeserta\n(Link Public)"]
  end

  subgraph SYS["Sistem Evaluasi Pasca Pelatihan (M-01 s.d. M-15)"]
    direction TB
    UC1(["Login Email/NIP/Username\n& Ganti Sandi Awal"])
    UC2(["Kelola Akun Evaluator\n& Password Vault"])
    UC3(["Kelola Kegiatan (CRUD),\nBagi Tim & Tautan Meeting"])
    UC4(["Impor 2 File Excel &\nAudit SelisihImport"])
    UC5(["Ringkasan, Perbandingan\n& Ekspor Perbandingan CSV"])
    UC6(["Hasil Survei Keseluruhan\n& AI Tema Terbuka (Min. 3 Data)"])
    UC7(["Paparan 6 Slide AI (Opsi 2A),\nEkspor PPTX, PDF & Rekap CSV"])
    UC8(["Pantau Wawancara &\nUnduh PDF Individu Peserta"])
    UC9(["Isi Nilai 5 Kriteria, Bukti,\nKonfirmasi & Jawaban Survei"])
    UC10(["Rekapitulasi Keberlanjutan\n& Unduh PDF Rekapitulasi"])
    UC11(["Lihat Hasil Survei Tim &\nEkspose Data 13 Kolom Tim"])
    UC12(["Buka Link Public, Pilih Kegiatan\n& Verifikasi NIP / NIK"])
    UC13(["Unggah Dokumen & Foto Bukti\nProper (Maks. 3 MB/Berkas)"])
  end

  SA --> UC1
  SA --> UC2
  SA --> UC3
  SA --> UC4
  SA --> UC5
  SA --> UC6
  SA --> UC7
  SA --> UC8
  SA --> UC9
  SA --> UC10

  EV --> UC1
  EV --> UC8
  EV --> UC9
  EV --> UC10
  EV --> UC11

  PS --> UC12
  PS --> UC13

  style ACT fill:transparent,stroke:transparent
```

## 3. Diagram Alur Data (Data Flow)

- PNG Transparan: [03-alur-data.png](file:///c:/Users/Indra/Documents/Documents/Semester%207/perbandingan-hasil/docs/diagrams/png/03-alur-data.png)
- SVG Transparan: [03-alur-data.svg](file:///c:/Users/Indra/Documents/Documents/Semester%207/perbandingan-hasil/docs/diagrams/svg/03-alur-data.svg)

```mermaid
%%{init: {"theme":"base","themeVariables":{"background":"transparent","mainBkg":"#f4f4f5","primaryColor":"#f4f4f5","primaryTextColor":"#09090b","primaryBorderColor":"#18181b","secondaryColor":"#ffffff","secondaryTextColor":"#09090b","secondaryBorderColor":"#18181b","tertiaryColor":"#fafafa","tertiaryTextColor":"#09090b","tertiaryBorderColor":"#18181b","nodeBorder":"#18181b","nodeTextColor":"#09090b","textColor":"#09090b","lineColor":"#18181b","clusterBkg":"transparent","clusterBorder":"#52525b","titleColor":"#09090b","edgeLabelBackground":"#ffffff","actorBkg":"#f4f4f5","actorBorder":"#18181b","actorTextColor":"#09090b","signalColor":"#09090b","signalTextColor":"#09090b","labelBoxBkgColor":"#ffffff","labelBoxBorderColor":"#52525b","labelTextColor":"#09090b","loopTextColor":"#09090b","noteBkgColor":"#fafafa","noteBorderColor":"#52525b","noteTextColor":"#09090b","attributeBackgroundColorOdd":"#ffffff","attributeBackgroundColorEven":"#f4f4f5","fontFamily":"Segoe UI, Calibri, Arial, sans-serif","fontSize":"14px"}}}%%
flowchart TD
  subgraph IN["Masukan Sumber & Portal Publik"]
    direction LR
    F1["Olah Data Excel\n(Survei 47 Item & Ekspose)"]
    F2["Form Penilaian Excel\n(5 Kriteria & Deskripsi)"]
    F3["Portal Link Public\n(Proper & Foto Maks. 3 MB)"]
  end

  P1["1. Impor, Validasi & Simpan Proper\n(Deteksi Tipe, Ekstrak L4_01..L4_03,\nCatat SelisihImport & UploadedFile)"]
  DB1[("Data Transaksi:\nPeserta, Survey, Wawancara,\nInovasiProper, UploadedFile, SelisihImport")]

  P2["2. Hitung Deterministik & Rekap\n(L, M, Total Form, Selisih M - L,\nRentang 5 Kategori & Keberlanjutan)"]
  DB2[("Agregat & Narasi Tersimpan:\nHasilEkspose, Pembahasan,\nAiJob, AnalisisTerbuka")]

  P3["3. Ruang Kerja Analisis & Pantau\n(Ringkasan, Pantau Wawancara, Hasil Survei,\nRekap Keberlanjutan, Perbandingan)"]
  P4["4. Ekspose & AI (Opsi 2A)\n(Ekspose Data 13 Kolom +\nPaparan 6 Slide + Tema Terbuka)"]
  AI["Google Gemini API\n(Agregat & Teks Pascasanitasi\nTanpa Nama & NIP)"]

  OUT["Keluaran Resmi:\nPPTX 6 Slide, PDF 1.4 Node.js (Ekspose,\nIndividu, Keberlanjutan) & 2 Ekspor CSV"]

  F1 --> P1
  F2 --> P1
  F3 --> P1
  P1 --> DB1
  DB1 --> P2
  P2 --> DB2
  DB2 --> P3
  DB1 --> P3
  DB2 --> P4
  DB1 --> P4
  P4 -- "Kirim agregat anonim" --> AI
  AI -- "Respons narasi & tema" --> P4
  P3 --> OUT
  P4 --> OUT
```

## 4. Entity Relationship Diagram (ERD - 13 Entitas Prisma)

- PNG Transparan: [04-erd.png](file:///c:/Users/Indra/Documents/Documents/Semester%207/perbandingan-hasil/docs/diagrams/png/04-erd.png)
- SVG Transparan: [04-erd.svg](file:///c:/Users/Indra/Documents/Documents/Semester%207/perbandingan-hasil/docs/diagrams/svg/04-erd.svg)

```mermaid
%%{init: {"theme":"base","themeVariables":{"background":"transparent","mainBkg":"#f4f4f5","primaryColor":"#f4f4f5","primaryTextColor":"#09090b","primaryBorderColor":"#18181b","secondaryColor":"#ffffff","secondaryTextColor":"#09090b","secondaryBorderColor":"#18181b","tertiaryColor":"#fafafa","tertiaryTextColor":"#09090b","tertiaryBorderColor":"#18181b","nodeBorder":"#18181b","nodeTextColor":"#09090b","textColor":"#09090b","lineColor":"#18181b","clusterBkg":"transparent","clusterBorder":"#52525b","titleColor":"#09090b","edgeLabelBackground":"#ffffff","actorBkg":"#f4f4f5","actorBorder":"#18181b","actorTextColor":"#09090b","signalColor":"#09090b","signalTextColor":"#09090b","labelBoxBkgColor":"#ffffff","labelBoxBorderColor":"#52525b","labelTextColor":"#09090b","loopTextColor":"#09090b","noteBkgColor":"#fafafa","noteBorderColor":"#52525b","noteTextColor":"#09090b","attributeBackgroundColorOdd":"#ffffff","attributeBackgroundColorEven":"#f4f4f5","fontFamily":"Segoe UI, Calibri, Arial, sans-serif","fontSize":"14px"}}}%%
erDiagram
  USER {
    string id PK
    string email UK
    string nip UK
    string nama
    string role
    string passwordEncrypted
    boolean mustChangePassword
    boolean aktif
  }

  KEGIATAN {
    string id PK
    string createdById FK
    string nama
    string jenisPelatihan
    datetime tanggalMulai
    datetime tanggalSelesai
  }

  TIM_EVALUATOR {
    string id PK
    string kegiatanId FK
    string evaluatorId FK
    int urutan
    string namaTim
    string linkMeeting
  }

  PESERTA {
    string id PK
    string kegiatanId FK
    string timId FK
    string nama
    string nip
    string instansi
    string metode
    boolean lockedImport
    datetime wawancaraSelesaiAt
  }

  SURVEY {
    string id PK
    string pesertaId FK
    string responden
    string kode
    string kelompok
    int skor
    string sumber
  }

  WAWANCARA {
    string id PK
    string pesertaId FK
    string updatedById
    string kriteria
    int bobot
    int nilai
    string statusKonfirmasi
    string sumber
  }

  HASIL_EKSPOSE {
    string id PK
    string pesertaId UK
    float rataSurveiL
    float rataWawancaraM
    float totalForm
    float selisih
    string rangeSurvei
    string rangeWawancara
  }

  SELISIH_IMPORT {
    string id PK
    string kegiatanId FK
    string pesertaId FK
    string kriteria
    float nilaiForm
    float nilaiEkspose
    string catatan
  }

  UPLOADED_FILE {
    string id PK
    string kegiatanId FK
    string filename
    string mimeType
    int sizeBytes
    bytes data
  }

  INOVASI_PROPER {
    string id PK
    string kegiatanId FK
    string pesertaId UK
    string judulProper
    string jangkaMenengahStatus
    string jangkaPanjangStatus
    string dokumenFileId
    string jangkaMenengahFotoId
    string jangkaPanjangFotoId
  }

  PEMBAHASAN {
    string id PK
    string kegiatanId FK
    string grafikKey
    string judul
    string teksLengkap
    string sumber
  }

  AI_JOB {
    string id PK
    string kegiatanId FK
    string batchId
    string grafikKey
    string status
    int attempts
    string modelUsed
  }

  ANALISIS_TERBUKA {
    string id PK
    string kegiatanId FK
    string kategori
    json temaJson
    int totalTeks
    string sumber
  }

  USER ||--o{ KEGIATAN : "membuat"
  USER |o--o{ TIM_EVALUATOR : "mengampu"
  KEGIATAN ||--o{ TIM_EVALUATOR : "memiliki"
  KEGIATAN ||--o{ PESERTA : "mencakup"
  KEGIATAN ||--o{ PEMBAHASAN : "memiliki"
  KEGIATAN ||--o{ AI_JOB : "mengantrekan"
  KEGIATAN ||--o{ ANALISIS_TERBUKA : "merangkum"
  KEGIATAN ||--o{ SELISIH_IMPORT : "mencatat"
  KEGIATAN ||--o{ UPLOADED_FILE : "menyimpan"
  KEGIATAN ||--o{ INOVASI_PROPER : "memuat"
  TIM_EVALUATOR |o--o{ PESERTA : "membimbing"
  PESERTA ||--o{ SURVEY : "mengisi"
  PESERTA ||--o{ WAWANCARA : "dinilai"
  PESERTA ||--o| HASIL_EKSPOSE : "menghasilkan"
  PESERTA ||--o| INOVASI_PROPER : "mengunggah"
  PESERTA ||--o{ SELISIH_IMPORT : "membandingkan"
```

## 5. Diagram Aktivitas Impor dan Perhitungan

- PNG Transparan: [05-aktivitas-impor-hitung.png](file:///c:/Users/Indra/Documents/Documents/Semester%207/perbandingan-hasil/docs/diagrams/png/05-aktivitas-impor-hitung.png)
- SVG Transparan: [05-aktivitas-impor-hitung.svg](file:///c:/Users/Indra/Documents/Documents/Semester%207/perbandingan-hasil/docs/diagrams/svg/05-aktivitas-impor-hitung.svg)

```mermaid
%%{init: {"theme":"base","themeVariables":{"background":"transparent","mainBkg":"#f4f4f5","primaryColor":"#f4f4f5","primaryTextColor":"#09090b","primaryBorderColor":"#18181b","secondaryColor":"#ffffff","secondaryTextColor":"#09090b","secondaryBorderColor":"#18181b","tertiaryColor":"#fafafa","tertiaryTextColor":"#09090b","tertiaryBorderColor":"#18181b","nodeBorder":"#18181b","nodeTextColor":"#09090b","textColor":"#09090b","lineColor":"#18181b","clusterBkg":"transparent","clusterBorder":"#52525b","titleColor":"#09090b","edgeLabelBackground":"#ffffff","actorBkg":"#f4f4f5","actorBorder":"#18181b","actorTextColor":"#09090b","signalColor":"#09090b","signalTextColor":"#09090b","labelBoxBkgColor":"#ffffff","labelBoxBorderColor":"#52525b","labelTextColor":"#09090b","loopTextColor":"#09090b","noteBkgColor":"#fafafa","noteBorderColor":"#52525b","noteTextColor":"#09090b","attributeBackgroundColorOdd":"#ffffff","attributeBackgroundColorEven":"#f4f4f5","fontFamily":"Segoe UI, Calibri, Arial, sans-serif","fontSize":"14px"}}}%%
flowchart TD
  S(["Mulai:\nPilih 1 atau 2 Berkas Excel di Klien"]) --> B1["Salin ke Memori Blob &\nKirim via fetchFormDataWithRetry"]
  B1 --> A1["Server (/api/peserta/import, maxDuration = 60s)\nDeteksi Tipe Berkas Otomatis"]
  A1 --> C1{"Berkas Olah Data tersedia\ndan tidak duplikat?"}
  C1 -- "Tidak" --> E1["Tolak Impor (HTTP 400) &\nTampilkan Pesan Validasi"]
  E1 --> F(["Selesai"])

  C1 -- "Ya" --> A2["Auto-Swap bila Urutan Terbalik &\nEkstrak Profil + 47 Item Survei"]
  A2 --> C2{"Form Penilaian\ndilampirkan?"}

  C2 -- "Ya" --> A3["Baca 5 Kriteria per Sheet &\nBandingkan dengan Lembar ekspose"]
  A3 --> A4["Catat Perbedaan ke SelisihImport\n(Sumber Aktif: Form Penilaian)"]

  C2 -- "Tidak" --> A5["Pakai Nilai ekspose;\nSet Teknik Komunikasi = KOSONG"]

  A4 --> A6["Simpan Peserta & Bentuk TimEvaluator\n+ Akun & Vault Sandi Evaluator Otomatis"]
  A5 --> A6

  A6 --> R1["Hitung Nilai Survei (L)\n& Nilai Wawancara (M)"]
  R1 --> R2["Hitung Total Form (20/20/20/30/10)\n& Selisih (M - L)"]
  R2 --> R3["Kelompokkan Rentang Nilai\n(0, 1-25, 26-50, 51-75, 76-100; abaikan KOSONG)"]
  R3 --> A7["Simpan ke HasilEkspose &\nSusun Rekap 5 Grafik Ekspose"]
  A7 --> F
```

## 6. Diagram Aktivitas Pembahasan AI & Tema Terbuka

- PNG Transparan: [06-aktivitas-ai.png](file:///c:/Users/Indra/Documents/Documents/Semester%207/perbandingan-hasil/docs/diagrams/png/06-aktivitas-ai.png)
- SVG Transparan: [06-aktivitas-ai.svg](file:///c:/Users/Indra/Documents/Documents/Semester%207/perbandingan-hasil/docs/diagrams/svg/06-aktivitas-ai.svg)

```mermaid
%%{init: {"theme":"base","themeVariables":{"background":"transparent","mainBkg":"#f4f4f5","primaryColor":"#f4f4f5","primaryTextColor":"#09090b","primaryBorderColor":"#18181b","secondaryColor":"#ffffff","secondaryTextColor":"#09090b","secondaryBorderColor":"#18181b","tertiaryColor":"#fafafa","tertiaryTextColor":"#09090b","tertiaryBorderColor":"#18181b","nodeBorder":"#18181b","nodeTextColor":"#09090b","textColor":"#09090b","lineColor":"#18181b","clusterBkg":"transparent","clusterBorder":"#52525b","titleColor":"#09090b","edgeLabelBackground":"#ffffff","actorBkg":"#f4f4f5","actorBorder":"#18181b","actorTextColor":"#09090b","signalColor":"#09090b","signalTextColor":"#09090b","labelBoxBkgColor":"#ffffff","labelBoxBorderColor":"#52525b","labelTextColor":"#09090b","loopTextColor":"#09090b","noteBkgColor":"#fafafa","noteBorderColor":"#52525b","noteTextColor":"#09090b","attributeBackgroundColorOdd":"#ffffff","attributeBackgroundColorEven":"#f4f4f5","fontFamily":"Segoe UI, Calibri, Arial, sans-serif","fontSize":"14px"}}}%%
flowchart TD
  S(["Mulai:\nBuat AI Slide (AiJob) atau Tema Terbuka"]) --> M0{"Jenis Tugas AI?"}

  M0 -- "Pembahasan Slide (1 atau 6 Slide)" --> C0{"Kelengkapan Min. 80%\n(AI_MIN_COMPLETENESS_PCT)?"}
  M0 -- "Tema Terbuka (/analisis-terbuka)" --> T0{"Jumlah Teks Min. 3\n(AI_OPEN_TEXT_MIN_RECORDS)?"}

  C0 -- "Belum" --> E0["Blokir Generasi AI &\nTampilkan Peringatan"]
  T0 -- "Tidak" --> E1["Tolak Analisis Terbuka &\nTampilkan Info"]
  E0 --> F(["Selesai"])
  E1 --> F

  C0 -- "Memenuhi" --> A1["Antrekan ke AiJob (Status: queued)\nDapat Dibatalkan via DELETE /api/ai/queue"]
  A1 --> A2["Pulihkan Job Macet (Lebih dari 90 dtk) &\nKlaim Atomik (Status: processing)"]
  A2 --> A3["Susun Prompt Agregat Anonim\n(Opsi 2A: Tanpa Nama/NIP)"]

  T0 -- "Ya" --> T0B["Sanitasi PII (scrubTeksUntukAi)\nTanpa Nama & NIP (Opsi 2A)"]

  A3 --> C1{"GEMINI_API_KEY\ntersedia di .env?"}
  T0B --> C1

  C1 -- "Tidak" --> T1["Pakai Templat Cadangan Resmi\nDeterministik Sesuai Rekap"]

  C1 -- "Ya" --> A4["Panggil Gemini API (maxDuration = 60 dtk,\nTimeout 15/25 dtk Slide; 25/45 dtk Terbuka)"]
  A4 --> C2{"Rate Limit / Timeout\n& Percobaan ke-1..2?"}
  C2 -- "Ya" --> A5["Jadwalkan Ulang Antrean\n(Backoff 4 dtk x Percobaan)"]
  A5 --> A2

  C2 -- "Tidak" --> C3{"Respons Valid &\nLolos Verifikasi Angka Kunci?"}
  C3 -- "Ya" --> A6["Simpan ke Pembahasan /\nAnalisisTerbuka (sumber: ai)"]
  C3 -- "Tidak" --> T1

  T1 --> A7["Simpan Hasil Templat\n(sumber: template)"]
  A6 --> A8["Tandai AiJob done &\nLanjut Job Berikutnya (Jeda 1,2 dtk)"]
  A7 --> A8
  A8 --> F
```

## 7. Diagram Sekuens Unggah Proper (Link Public)

- PNG Transparan: [07-sekuens-unggah-proper.png](file:///c:/Users/Indra/Documents/Documents/Semester%207/perbandingan-hasil/docs/diagrams/png/07-sekuens-unggah-proper.png)
- SVG Transparan: [07-sekuens-unggah-proper.svg](file:///c:/Users/Indra/Documents/Documents/Semester%207/perbandingan-hasil/docs/diagrams/svg/07-sekuens-unggah-proper.svg)

```mermaid
%%{init: {"theme":"base","themeVariables":{"background":"transparent","mainBkg":"#f4f4f5","primaryColor":"#f4f4f5","primaryTextColor":"#09090b","primaryBorderColor":"#18181b","secondaryColor":"#ffffff","secondaryTextColor":"#09090b","secondaryBorderColor":"#18181b","tertiaryColor":"#fafafa","tertiaryTextColor":"#09090b","tertiaryBorderColor":"#18181b","nodeBorder":"#18181b","nodeTextColor":"#09090b","textColor":"#09090b","lineColor":"#18181b","clusterBkg":"transparent","clusterBorder":"#52525b","titleColor":"#09090b","edgeLabelBackground":"#ffffff","actorBkg":"#f4f4f5","actorBorder":"#18181b","actorTextColor":"#09090b","signalColor":"#09090b","signalTextColor":"#09090b","labelBoxBkgColor":"#ffffff","labelBoxBorderColor":"#52525b","labelTextColor":"#09090b","loopTextColor":"#09090b","noteBkgColor":"#fafafa","noteBorderColor":"#52525b","noteTextColor":"#09090b","attributeBackgroundColorOdd":"#ffffff","attributeBackgroundColorEven":"#f4f4f5","fontFamily":"Segoe UI, Calibri, Arial, sans-serif","fontSize":"14px"}}}%%
sequenceDiagram
  autonumber
  actor P as Peserta
  participant UI as Portal Link Public
  participant API as API Publik
  participant DB as Basis Data (Prisma)

  P->>UI: Buka /unggah-inovasi
  UI->>API: GET /api/public/kegiatan
  API->>DB: Query kegiatan tersedia
  DB-->>API: Daftar kegiatan
  API-->>UI: Tampilkan daftar kegiatan
  P->>UI: Pilih kegiatan

  P->>UI: Input NIP / NIK
  UI->>API: POST /api/public/verifikasi-peserta
  API->>DB: Cocokkan kegiatanId dan NIP/NIK
  alt NIP/NIK tidak cocok
    DB-->>API: Tidak ditemukan
    API-->>UI: 404 Verifikasi gagal
    UI-->>P: Tampilkan pesan error
  else NIP/NIK cocok
    DB-->>API: Profil peserta & InovasiProper lama
    API-->>UI: 200 Data terverifikasi
    UI-->>P: Tampilkan formulir langkah 3
  end

  P->>UI: Pilih dokumen Proper & foto bukti milestone
  Note over UI: Dokumen PDF/Office/ZIP/RAR & foto JPG/PNG/WEBP maks. 3 MB/berkas
  UI->>API: POST /api/public/upload-file
  API->>DB: Validasi Maks. 3 MB, ekstensi/MIME, simpan UploadedFile
  DB-->>API: Kembalikan fileId
  API-->>UI: 200 Metadata berkas

  P->>UI: Kirim Judul, Jangka Menengah, Panjang, Kondisi
  UI->>API: POST /api/public/unggah-inovasi
  API->>DB: Upsert InovasiProper & hapus UploadedFile usang
  DB-->>API: Tersimpan
  API-->>UI: 200 Konfirmasi berhasil
  UI-->>P: Tampilkan status unggah berhasil
  Note over API,DB: Unduhan /api/files/[id] dibatasi Super Admin & Evaluator tim
```

## 8. Diagram Penyebaran (Deployment)

- PNG Transparan: [08-penyebaran.png](file:///c:/Users/Indra/Documents/Documents/Semester%207/perbandingan-hasil/docs/diagrams/png/08-penyebaran.png)
- SVG Transparan: [08-penyebaran.svg](file:///c:/Users/Indra/Documents/Documents/Semester%207/perbandingan-hasil/docs/diagrams/svg/08-penyebaran.svg)

```mermaid
%%{init: {"theme":"base","themeVariables":{"background":"transparent","mainBkg":"#f4f4f5","primaryColor":"#f4f4f5","primaryTextColor":"#09090b","primaryBorderColor":"#18181b","secondaryColor":"#ffffff","secondaryTextColor":"#09090b","secondaryBorderColor":"#18181b","tertiaryColor":"#fafafa","tertiaryTextColor":"#09090b","tertiaryBorderColor":"#18181b","nodeBorder":"#18181b","nodeTextColor":"#09090b","textColor":"#09090b","lineColor":"#18181b","clusterBkg":"transparent","clusterBorder":"#52525b","titleColor":"#09090b","edgeLabelBackground":"#ffffff","actorBkg":"#f4f4f5","actorBorder":"#18181b","actorTextColor":"#09090b","signalColor":"#09090b","signalTextColor":"#09090b","labelBoxBkgColor":"#ffffff","labelBoxBorderColor":"#52525b","labelTextColor":"#09090b","loopTextColor":"#09090b","noteBkgColor":"#fafafa","noteBorderColor":"#52525b","noteTextColor":"#09090b","attributeBackgroundColorOdd":"#ffffff","attributeBackgroundColorEven":"#f4f4f5","fontFamily":"Segoe UI, Calibri, Arial, sans-serif","fontSize":"14px"}}}%%
flowchart TB
  U["Pengguna: Super Admin, Evaluator, Peserta\n(Browser Desktop / Mobile - UI Light-Only)"]

  subgraph DEV["Lingkungan Lokal (Pengembangan)"]
    direction TB
    N_L["Next.js Dev Server\nhttp://localhost:3000"]
    ENV_L["Berkas .env Lokal\n(DATABASE_URL, AUTH_SECRET, GEMINI_API_KEY)"]
    DB_L[("PostgreSQL Lokal/Neon\n(atau SQLite jika provider disesuaikan)")]

    N_L --> ENV_L
    N_L --> DB_L
  end

  subgraph PROD["Lingkungan Cloud (Produksi)"]
    direction TB
    APP_P["Platform Serverless (Next.js App Router)\nmaxDuration = 60 dtk (AI & Impor); Publik Maks. 3 MB\nGenerator PPTX (pptxgenjs) & PDF 1.4 Node.js"]
    NEON[("Neon PostgreSQL Terkelola\nDatabase Cloud + pg_trgm (SSL)")]
    GEM["Layanan Eksternal:\nGoogle Gemini API (HTTPS)"]

    APP_P -- "Prisma Client (SSL)" --> NEON
    APP_P -- "HTTPS + x-goog-api-key" --> GEM
  end

  U -- "HTTP" --> N_L
  ENV_L ~~~ APP_P
  DB_L ~~~ APP_P
  U -- "HTTPS" --> APP_P
  N_L -- "HTTPS" --> GEM
```
