# 8 Diagram Software Design Document (SDD) - Kertas A4 & Latar Transparan

Dokumen ini menyimpan seluruh kode sumber Mermaid untuk 8 diagram SDD Sistem Evaluasi Pasca Pelatihan dengan konfigurasi tema terang (`theme: "base"`) dan latar kanvas transparan (`"background": "transparent"`), serta tautan ke file hasil render siap pakai untuk Microsoft Word (`png/` dan `svg/`).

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
  subgraph P["Lapisan Presentasi (Browser / Client)"]
    direction LR
    P1["Antarmuka Web Next.js\n(React, Tailwind CSS & Chart.js)"]
    P2["Portal Publik & Ekspor\n(Link Public, Cetak PDF & CSV)"]
  end

  subgraph L["Lapisan Logika Aplikasi (Next.js Server)"]
    direction LR
    L1["Middleware JWT (jose) & Guard Peran\nAPI Routes (/api/*)"]
    L2["Mesin Impor Excel (xlsx) &\nKalkulator Rumus + Tim"]
    L3["Generator PPTX (pptxgenjs) &\nAntrean AI + Pengaman Angka"]
  end

  subgraph D["Lapisan Data (Persistensi)"]
    direction LR
    D1["Prisma ORM\n(prisma/schema.prisma)"]
    D2[("Basis Data Utama\nNeon PostgreSQL / SQLite Lokal")]
  end

  E1["Layanan Eksternal:\nGoogle Gemini API\n(GEMINI_API_KEY via .env)"]

  P1 --> L1
  P2 --> L1
  L1 --> L2
  L1 --> L3
  L2 --> D1
  L3 --> D1
  D1 --> D2
  L3 -- "Agregat & teks anonim (HTTPS)" --> E1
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
    EV["Aktor:\nEvaluator"]
    PS["Aktor:\nPeserta (Link Public)"]
  end

  subgraph SYS["Sistem Evaluasi Pasca Pelatihan"]
    direction TB
    UC1(["Login Email & Kata Sandi"])
    UC2(["Kelola Akun Evaluator\n(Buat, Ubah, Reset, Nonaktif)"])
    UC3(["Kelola Kegiatan Evaluasi\n(Buat, Ubah, Hapus, Daftar)"])
    UC4(["Impor 2 File Excel\n(Olah Data & Form Penilaian)"])
    UC5(["Bagi Tim Evaluator &\nAtur Tautan Meeting"])
    UC6(["Pantau Wawancara &\nAudit Selisih Impor"])
    UC7(["Lihat Ringkasan Grafik,\nHasil Survei & Perbandingan"])
    UC8(["Analisis Terbuka AI &\nEkspose 6 Slide + Ekspor"])
    UC12(["Isi Nilai 5 Kriteria,\nStatus Konfirmasi & Bukti"])
    UC9(["Login NIP / Username &\nWajib Ganti Sandi Awal"])
    UC10(["Lihat Daftar Pegawai Tim &\nSkor Survei Peserta"])
    UC11(["Tinjau Dokumen & Foto\nBukti Proper Peserta"])
    UC13(["Buka Link Public &\nPilih Kegiatan Evaluasi"])
    UC14(["Verifikasi Identitas\ndengan NIP / NIK"])
    UC15(["Unggah Dokumen & Foto\nProper (Maks. 3 MB)"])
  end

  SA --> UC1
  SA --> UC2
  SA --> UC3
  SA --> UC4
  SA --> UC5
  SA --> UC6
  SA --> UC7
  SA --> UC8
  SA --> UC12

  EV --> UC12
  EV --> UC9
  EV --> UC10
  EV --> UC11

  PS --> UC13
  PS --> UC14
  PS --> UC15

  style ACT fill:transparent,stroke:transparent
```

## 3. Diagram Alur Data (Data Flow)

- PNG Transparan: [03-alur-data.png](file:///c:/Users/Indra/Documents/Documents/Semester%207/perbandingan-hasil/docs/diagrams/png/03-alur-data.png)
- SVG Transparan: [03-alur-data.svg](file:///c:/Users/Indra/Documents/Documents/Semester%207/perbandingan-hasil/docs/diagrams/svg/03-alur-data.svg)

```mermaid
%%{init: {"theme":"base","themeVariables":{"background":"transparent","mainBkg":"#f4f4f5","primaryColor":"#f4f4f5","primaryTextColor":"#09090b","primaryBorderColor":"#18181b","secondaryColor":"#ffffff","secondaryTextColor":"#09090b","secondaryBorderColor":"#18181b","tertiaryColor":"#fafafa","tertiaryTextColor":"#09090b","tertiaryBorderColor":"#18181b","nodeBorder":"#18181b","nodeTextColor":"#09090b","textColor":"#09090b","lineColor":"#18181b","clusterBkg":"transparent","clusterBorder":"#52525b","titleColor":"#09090b","edgeLabelBackground":"#ffffff","actorBkg":"#f4f4f5","actorBorder":"#18181b","actorTextColor":"#09090b","signalColor":"#09090b","signalTextColor":"#09090b","labelBoxBkgColor":"#ffffff","labelBoxBorderColor":"#52525b","labelTextColor":"#09090b","loopTextColor":"#09090b","noteBkgColor":"#fafafa","noteBorderColor":"#52525b","noteTextColor":"#09090b","attributeBackgroundColorOdd":"#ffffff","attributeBackgroundColorEven":"#f4f4f5","fontFamily":"Segoe UI, Calibri, Arial, sans-serif","fontSize":"14px"}}}%%
flowchart TD
  subgraph IN["Masukan Berkas Excel"]
    direction LR
    F1["Olah Data Excel\n(Survei & Lembar Ekspose)"]
    F2["Form Penilaian Excel\n(5 Kriteria & Deskripsi)"]
  end

  P1["1. Impor & Validasi Berkas\n(Deteksi Tipe, Ekstrak Kuesioner,\nCatat Selisih Antarberkas)"]
  DB1[("Basis Data Terimpor:\nPeserta, Survey, Wawancara,\nSelisihImport")]

  P2["2. Hitung Perbandingan\n(L, M, Total Form,\nSelisih M - L, Rentang Nilai)"]
  DB2[("Hasil Hitungan:\nHasilEkspose &\nRekap 5 Grafik")]

  P3["3. Tabel & Grafik Analisis\n(Ringkasan, Hasil Survei,\nPerbandingan Peserta)"]
  P4["4. Ekspose 6 Slide\n(5 Grafik Batang +\nKesimpulan & Rekomendasi)"]
  AI["Google Gemini API\n(Hanya Agregat Anonim)"]

  OUT["Keluaran Akhir:\nTampilan Slide Web, Cetak PDF,\nRekap CSV, & File .pptx"]

  F1 --> P1
  F2 --> P1
  P1 --> DB1
  DB1 --> P2
  P2 --> DB2
  DB2 --> P3
  DB1 --> P3
  DB2 --> P4
  P4 <-- "Agregat anonim / Narasi 4 poin" --> AI
  P3 --> OUT
  P4 --> OUT
```

## 4. Entity Relationship Diagram (ERD - 11 Entitas)

- PNG Transparan: [04-erd.png](file:///c:/Users/Indra/Documents/Documents/Semester%207/perbandingan-hasil/docs/diagrams/png/04-erd.png)
- SVG Transparan: [04-erd.svg](file:///c:/Users/Indra/Documents/Documents/Semester%207/perbandingan-hasil/docs/diagrams/svg/04-erd.svg)

```mermaid
%%{init: {"theme":"base","themeVariables":{"background":"transparent","mainBkg":"#f4f4f5","primaryColor":"#f4f4f5","primaryTextColor":"#09090b","primaryBorderColor":"#18181b","secondaryColor":"#ffffff","secondaryTextColor":"#09090b","secondaryBorderColor":"#18181b","tertiaryColor":"#fafafa","tertiaryTextColor":"#09090b","tertiaryBorderColor":"#18181b","nodeBorder":"#18181b","nodeTextColor":"#09090b","textColor":"#09090b","lineColor":"#18181b","clusterBkg":"transparent","clusterBorder":"#52525b","titleColor":"#09090b","edgeLabelBackground":"#ffffff","actorBkg":"#f4f4f5","actorBorder":"#18181b","actorTextColor":"#09090b","signalColor":"#09090b","signalTextColor":"#09090b","labelBoxBkgColor":"#ffffff","labelBoxBorderColor":"#52525b","labelTextColor":"#09090b","loopTextColor":"#09090b","noteBkgColor":"#fafafa","noteBorderColor":"#52525b","noteTextColor":"#09090b","attributeBackgroundColorOdd":"#ffffff","attributeBackgroundColorEven":"#f4f4f5","fontFamily":"Segoe UI, Calibri, Arial, sans-serif","fontSize":"14px"}}}%%
erDiagram
  EVALUATOR {
    string id PK
    string email UK
    string nip UK
    string nama
    string role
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

  TIM {
    string id PK
    string kegiatanId FK
    string evaluatorId FK
    int urutan
    string namaTim
    string linkMeeting
  }

  PEMBAHASAN {
    string id PK
    string kegiatanId FK
    string grafikKey
    string judul
    string sumber
  }

  AI_JOB {
    string id PK
    string kegiatanId FK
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

  PESERTA {
    string id PK
    string kegiatanId FK
    string timId FK
    string nama
    string nip
    string instansi
    boolean lockedImport
    datetime wawancaraSelesaiAt
  }

  JAWABAN_SURVEI {
    string id PK
    string pesertaId FK
    string responden
    string kode
    string kelompok
    int skor
    string sumber
  }

  NILAI_WAWANCARA {
    string id PK
    string pesertaId FK
    string updatedById FK
    string kriteria
    int bobot
    int nilai
    string statusKonfirmasi
    string sumber
  }

  INOVASI_PROPER {
    string id PK
    string kegiatanId FK
    string pesertaId FK
    string judulProper
    string jangkaMenengahStatus
    string jangkaPanjangStatus
    string dokumenFileId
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

  EVALUATOR ||--o{ KEGIATAN : "membuat"
  EVALUATOR |o--o{ TIM : "mengampu"
  KEGIATAN ||--o{ TIM : "memiliki"
  KEGIATAN ||--o{ PEMBAHASAN : "memiliki"
  KEGIATAN ||--o{ AI_JOB : "mengantrekan"
  KEGIATAN ||--o{ ANALISIS_TERBUKA : "merangkum"
  KEGIATAN ||--o{ PESERTA : "mencakup"
  TIM |o--o{ PESERTA : "membimbing"
  PESERTA ||--o{ JAWABAN_SURVEI : "mengisi"
  PESERTA ||--o{ NILAI_WAWANCARA : "dinilai"
  PESERTA ||--o| INOVASI_PROPER : "mengunggah"
  PESERTA ||--o{ SELISIH_IMPORT : "mencatat"
```

## 5. Diagram Aktivitas Impor dan Perhitungan

- PNG Transparan: [05-aktivitas-impor-hitung.png](file:///c:/Users/Indra/Documents/Documents/Semester%207/perbandingan-hasil/docs/diagrams/png/05-aktivitas-impor-hitung.png)
- SVG Transparan: [05-aktivitas-impor-hitung.svg](file:///c:/Users/Indra/Documents/Documents/Semester%207/perbandingan-hasil/docs/diagrams/svg/05-aktivitas-impor-hitung.svg)

```mermaid
%%{init: {"theme":"base","themeVariables":{"background":"transparent","mainBkg":"#f4f4f5","primaryColor":"#f4f4f5","primaryTextColor":"#09090b","primaryBorderColor":"#18181b","secondaryColor":"#ffffff","secondaryTextColor":"#09090b","secondaryBorderColor":"#18181b","tertiaryColor":"#fafafa","tertiaryTextColor":"#09090b","tertiaryBorderColor":"#18181b","nodeBorder":"#18181b","nodeTextColor":"#09090b","textColor":"#09090b","lineColor":"#18181b","clusterBkg":"transparent","clusterBorder":"#52525b","titleColor":"#09090b","edgeLabelBackground":"#ffffff","actorBkg":"#f4f4f5","actorBorder":"#18181b","actorTextColor":"#09090b","signalColor":"#09090b","signalTextColor":"#09090b","labelBoxBkgColor":"#ffffff","labelBoxBorderColor":"#52525b","labelTextColor":"#09090b","loopTextColor":"#09090b","noteBkgColor":"#fafafa","noteBorderColor":"#52525b","noteTextColor":"#09090b","attributeBackgroundColorOdd":"#ffffff","attributeBackgroundColorEven":"#f4f4f5","fontFamily":"Segoe UI, Calibri, Arial, sans-serif","fontSize":"14px"}}}%%
flowchart TD
  S(["Mulai:\nUnggah 1 atau 2 Berkas Excel"]) --> A1["Deteksi Tipe Berkas Otomatis\n(Olah Data vs Form Penilaian)"]
  A1 --> C1{"Berkas Olah Data tersedia\ndan tidak duplikat?"}
  C1 -- "Tidak" --> E1["Tolak Impor &\nTampilkan Pesan Validasi"]
  E1 --> F(["Selesai"])

  C1 -- "Ya" --> A2["Tukar Posisi bila Urutan Terbalik &\nEkstrak Profil + Kuesioner 360"]
  A2 --> C2{"Form Penilaian\ndilampirkan?"}

  C2 -- "Ya" --> A3["Baca 5 Nilai Kriteria per Sheet &\nBandingkan dengan Lembar ekspose"]
  A3 --> A4["Catat Setiap Perbedaan ke SelisihImport\n(Sumber Aktif: Form Penilaian)"]

  C2 -- "Tidak" --> A5["Pakai Nilai ekspose;\nSet Teknik Komunikasi = KOSONG"]

  A4 --> A6["Simpan Data & Bentuk Tim Evaluator\n(Dari Excel atau 10 per Tim)"]
  A5 --> A6

  A6 --> R1["Hitung Nilai Survei (L)\n& Nilai Wawancara (M)"]
  R1 --> R2["Hitung Total Form (20/20/20/30/10)\n& Selisih (M - L)"]
  R2 --> R3["Kelompokkan Rentang Nilai\n(0, 1-25, 26-50, 51-75, 76-100; abaikan KOSONG)"]
  R3 --> A7["Simpan ke HasilEkspose &\nSusun Rekap 5 Grafik Ekspose"]
  A7 --> F
```

## 6. Diagram Aktivitas Pembahasan AI

- PNG Transparan: [06-aktivitas-ai.png](file:///c:/Users/Indra/Documents/Documents/Semester%207/perbandingan-hasil/docs/diagrams/png/06-aktivitas-ai.png)
- SVG Transparan: [06-aktivitas-ai.svg](file:///c:/Users/Indra/Documents/Documents/Semester%207/perbandingan-hasil/docs/diagrams/svg/06-aktivitas-ai.svg)

```mermaid
%%{init: {"theme":"base","themeVariables":{"background":"transparent","mainBkg":"#f4f4f5","primaryColor":"#f4f4f5","primaryTextColor":"#09090b","primaryBorderColor":"#18181b","secondaryColor":"#ffffff","secondaryTextColor":"#09090b","secondaryBorderColor":"#18181b","tertiaryColor":"#fafafa","tertiaryTextColor":"#09090b","tertiaryBorderColor":"#18181b","nodeBorder":"#18181b","nodeTextColor":"#09090b","textColor":"#09090b","lineColor":"#18181b","clusterBkg":"transparent","clusterBorder":"#52525b","titleColor":"#09090b","edgeLabelBackground":"#ffffff","actorBkg":"#f4f4f5","actorBorder":"#18181b","actorTextColor":"#09090b","signalColor":"#09090b","signalTextColor":"#09090b","labelBoxBkgColor":"#ffffff","labelBoxBorderColor":"#52525b","labelTextColor":"#09090b","loopTextColor":"#09090b","noteBkgColor":"#fafafa","noteBorderColor":"#52525b","noteTextColor":"#09090b","attributeBackgroundColorOdd":"#ffffff","attributeBackgroundColorEven":"#f4f4f5","fontFamily":"Segoe UI, Calibri, Arial, sans-serif","fontSize":"14px"}}}%%
flowchart TD
  S(["Mulai:\nKlik Buat AI (1 atau 6 Slide)"]) --> C0{"Kelengkapan data memenuhi\nambang minimum sistem?"}
  C0 -- "Belum" --> E0["Blokir Generasi AI &\nTampilkan Peringatan"]
  E0 --> F(["Selesai"])

  C0 -- "Memenuhi" --> A1["Masukkan Target ke Antrean AiJob\n(Status: queued)"]
  A1 --> A2["Worker Pulihkan Job Macet &\nKlaim 1 Job (Status: processing)"]
  A2 --> A3["Susun Prompt Agregat Anonim\n+ Sanitasi PII (Tanpa Nama/NIP)"]
  A3 --> C1{"GEMINI_API_KEY\ntersedia di .env?"}

  C1 -- "Tidak" --> T1["Pakai Templat Cadangan Resmi\nSesuai Rekap Data"]

  C1 -- "Ya" --> A4["Panggil Gemini API\n(Dengan Fallback Model Flash)"]
  A4 --> C2{"Rate Limit / Timeout\n& Sisa Percobaan masih ada?"}
  C2 -- "Ya" --> A5["Jadwalkan Ulang Antrean\ndengan Backoff"]
  A5 --> A2

  C2 -- "Tidak" --> C3{"Respons Valid & Lolos\nVerifikasi 4 Angka Kunci?"}
  C3 -- "Ya" --> A6["Simpan Pembahasan\n(Sumber: ai)"]
  C3 -- "Tidak" --> T1

  T1 --> A7["Simpan Pembahasan\n(Sumber: template)"]
  A6 --> A8["Tandai AiJob Selesai (done)\n& Proses Antrean Berikutnya"]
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
  participant DB as Basis Data

  P->>UI: Buka /unggah-inovasi
  UI->>API: GET daftar kegiatan
  API->>DB: Query kegiatan aktif
  DB-->>API: Daftar kegiatan
  API-->>UI: Tampilkan daftar kegiatan
  P->>UI: Pilih kegiatan

  P->>UI: Input NIP / NIK
  UI->>API: POST verifikasi peserta
  API->>DB: Cocokkan kegiatanId dan NIP/NIK
  alt NIP/NIK tidak cocok
    DB-->>API: Tidak ditemukan
    API-->>UI: 404 Verifikasi gagal
    UI-->>P: Tampilkan pesan error
  else NIP/NIK cocok
    DB-->>API: Profil dan Proper lama
    API-->>UI: 200 Data terverifikasi
    UI-->>P: Tampilkan form langkah 3
  end

  P->>UI: Pilih file Proper dan foto bukti
  Note over UI: Format PDF/Word/PPT/Excel/ZIP/RAR maks 3 MB
  UI->>API: POST upload berkas
  API->>DB: Validasi ukuran <= 3 MB dan simpan blob
  DB-->>API: Kembalikan fileId
  API-->>UI: 200 Metadata berkas

  P->>UI: Kirim Judul, Menengah, Panjang, Kondisi
  UI->>API: POST simpan InovasiProper
  API->>DB: Upsert data dan hapus file lama
  DB-->>API: Tersimpan
  API-->>UI: 200 Konfirmasi berhasil
  UI-->>P: Tampilkan status sukses
```

## 8. Diagram Penyebaran (Deployment)

- PNG Transparan: [08-penyebaran.png](file:///c:/Users/Indra/Documents/Documents/Semester%207/perbandingan-hasil/docs/diagrams/png/08-penyebaran.png)
- SVG Transparan: [08-penyebaran.svg](file:///c:/Users/Indra/Documents/Documents/Semester%207/perbandingan-hasil/docs/diagrams/svg/08-penyebaran.svg)

```mermaid
%%{init: {"theme":"base","themeVariables":{"background":"transparent","mainBkg":"#f4f4f5","primaryColor":"#f4f4f5","primaryTextColor":"#09090b","primaryBorderColor":"#18181b","secondaryColor":"#ffffff","secondaryTextColor":"#09090b","secondaryBorderColor":"#18181b","tertiaryColor":"#fafafa","tertiaryTextColor":"#09090b","tertiaryBorderColor":"#18181b","nodeBorder":"#18181b","nodeTextColor":"#09090b","textColor":"#09090b","lineColor":"#18181b","clusterBkg":"transparent","clusterBorder":"#52525b","titleColor":"#09090b","edgeLabelBackground":"#ffffff","actorBkg":"#f4f4f5","actorBorder":"#18181b","actorTextColor":"#09090b","signalColor":"#09090b","signalTextColor":"#09090b","labelBoxBkgColor":"#ffffff","labelBoxBorderColor":"#52525b","labelTextColor":"#09090b","loopTextColor":"#09090b","noteBkgColor":"#fafafa","noteBorderColor":"#52525b","noteTextColor":"#09090b","attributeBackgroundColorOdd":"#ffffff","attributeBackgroundColorEven":"#f4f4f5","fontFamily":"Segoe UI, Calibri, Arial, sans-serif","fontSize":"14px"}}}%%
flowchart TB
  U["Pengguna: Super Admin, Evaluator, Peserta\n(Browser Desktop / Mobile)"]

  subgraph DEV["Lingkungan Lokal (Pengembangan)"]
    direction TB
    N_L["Next.js Dev Server\nhttp://localhost:3000"]
    ENV_L["Berkas .env Lokal\n(DATABASE_URL, AUTH_SECRET, GEMINI_API_KEY)"]
    DB_L[("SQLite Lokal atau\nNeon PostgreSQL")]

    N_L --> ENV_L
    N_L --> DB_L
  end

  subgraph PROD["Lingkungan Cloud (Produksi)"]
    direction TB
    APP_P["Platform Vercel\nNext.js App Router & Serverless API\n(Batas Unggah 3 MB; Env: GEMINI_API_KEY)"]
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
