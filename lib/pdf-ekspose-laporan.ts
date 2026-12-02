/**
 * lib/pdf-ekspose-laporan.ts
 * Generator PDF 1.4 A4 Landscape murni Node.js (tanpa dependensi eksternal)
 * untuk Laporan Ekspose Keseluruhan maupun Rincian Per Peserta.
 */

import { isValidNumber, tentukanRentang, tentukanRentangItemSurvei } from './hitung';
import {
  extractKesimpulanContent,
  parseBoldSegments,
} from './ekspose-config';
import {
  formatStatusKonfirmasiLabel,
  normalizeStatusKonfirmasi,
  WAWANCARA_KRITERIA,
} from './wawancara-kriteria';

export interface PdfKegiatanInfo {
  id: string;
  nama: string;
  jenisPelatihan: string;
  penyelenggara: string;
  lokasi: string;
  tanggalMulai: Date | string;
  tanggalSelesai: Date | string;
}

export interface PdfWawancaraItem {
  kriteria: string;
  bobot: number;
  nilai: number | null;
  statusKonfirmasi?: string | null;
  deskripsi?: string | null;
}

export interface PdfPesertaItem {
  id: string;
  nama: string;
  nip: string | null;
  instansi: string | null;
  jabatanSaatIni: string | null;
  timNama: string;
  evaluatorNama: string | null;
  judulAksiPerubahan: string | null;
  hasProper: boolean;
  wawancaraSelesaiAt: Date | string | null;
  s_panjang: number | null;
  s_tujuan: number | null;
  s_manfaat: number | null;
  rataSurveiL: number | null;
  rataWawancaraM: number | null;
  totalForm: number | null;
  wawancara: PdfWawancaraItem[];
}

export interface PdfPembahasanEntry {
  grafikKey: string;
  poin1?: string | null;
  poin2?: string | null;
  poin3?: string | null;
  poin4?: string | null;
  catatanKonfirmasi?: string | null;
  ringkasanKonteks?: string | null;
}

export interface GeneratePdfLaporanInput {
  kegiatan: PdfKegiatanInfo;
  peserta: PdfPesertaItem[];
  pembahasanMap?: Record<string, PdfPembahasanEntry | undefined>;
  isSingleParticipant?: boolean;
  generatedAt?: Date;
}

const PAGE_W = 841.89;
const PAGE_H = 595.28;
const MARGIN_X = 40;
const MARGIN_TOP = 36;
const MARGIN_BOTTOM = 38;
const CONTENT_W = PAGE_W - MARGIN_X * 2;

const RANGE_BUCKETS = [
  { key: 'KOSONG', label: 'Belum dinilai' },
  { key: '0', label: '0' },
  { key: '1-25', label: '1-25' },
  { key: '26-50', label: '26-50' },
  { key: '51-75', label: '51-75' },
  { key: '76-100', label: '76-100' },
] as const;

const COLORS = {
  ink: [0.067, 0.094, 0.153] as const,
  body: [0.18, 0.21, 0.26] as const,
  muted: [0.38, 0.42, 0.48] as const,
  border: [0.81, 0.83, 0.86] as const,
  borderDark: [0.45, 0.48, 0.53] as const,
  headerBg: [0.945, 0.95, 0.96] as const,
  softBg: [0.975, 0.978, 0.982] as const,
  white: [1, 1, 1] as const,
  barPrimary: [0.16, 0.18, 0.22] as const,
  barSecondary: [0.58, 0.62, 0.68] as const,
};

type Rgb = readonly [number, number, number];

function fmtNum(val: number | null | undefined): string {
  if (!isValidNumber(val)) return '-';
  return Number(val).toLocaleString('id-ID', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function fmtDateDdMmYyyy(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(d.getDate())}-${pad(d.getMonth() + 1)}-${d.getFullYear()}`;
}

function stripMarkdownBold(text: string): string {
  return parseBoldSegments(text)
    .map((s) => s.text)
    .join('')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Mengonversi teks Unicode ke representasi string aman untuk font WinAnsi Helvetica PDF 1.4.
 */
function encodePdfText(raw: string): string {
  const normalized = String(raw ?? '')
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .replace(/\t/g, ' ')
    .replace(/[\u00A0]/g, ' ')
    .replace(/[\u2013]/g, '-')
    .replace(/[\u2014]/g, '-')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2026]/g, '...')
    .replace(/[\u2022]/g, '\x95')
    .replace(/[\u00B7]/g, '\xB7')
    .replace(/[\u00D7]/g, '\xD7')
    .replace(/[\u2264]/g, '<=')
    .replace(/[\u2265]/g, '>=')
    .replace(/[\u2192]/g, '->');

  let out = '';
  for (let i = 0; i < normalized.length; i++) {
    const code = normalized.charCodeAt(i);
    if (code === 0x5c) {
      out += '\\\\';
    } else if (code === 0x28) {
      out += '\\(';
    } else if (code === 0x29) {
      out += '\\)';
    } else if (code >= 0x20 && code <= 0x7e) {
      out += normalized[i];
    } else if (code === 0x95 || code === 0xb7 || code === 0xd7) {
      out += `\\${code.toString(8).padStart(3, '0')}`;
    } else if (code >= 0xa0 && code <= 0xff) {
      out += `\\${code.toString(8).padStart(3, '0')}`;
    } else if (code >= 0x20) {
      out += ' ';
    }
  }
  return out;
}

/**
 * Estimasi lebar teks Helvetica (dalam pt) agar word-wrap & alignment akurat.
 */
function estimateTextWidth(text: string, fontSize: number, bold = false): number {
  let units = 0;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if ('ilIjtf.,:;!|\'" '.includes(ch)) {
      units += 0.28;
    } else if ('mwMW@%'.includes(ch)) {
      units += 0.84;
    } else if (ch >= 'A' && ch <= 'Z') {
      units += 0.67;
    } else if (ch >= '0' && ch <= '9') {
      units += 0.56;
    } else if ('-–·()[]/'.includes(ch)) {
      units += 0.34;
    } else {
      units += 0.52;
    }
  }
  return units * fontSize * (bold ? 1.05 : 1.0);
}

function wrapText(text: string, maxWidth: number, fontSize: number, bold = false): string[] {
  const cleaned = String(text ?? '')
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .trim();
  if (!cleaned) return [];

  const paragraphs = cleaned.split('\n');
  const lines: string[] = [];

  for (const para of paragraphs) {
    const words = para.trim().split(/\s+/).filter(Boolean);
    if (words.length === 0) {
      if (lines.length > 0 && lines[lines.length - 1] !== '') {
        lines.push('');
      }
      continue;
    }

    let current = '';
    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (estimateTextWidth(candidate, fontSize, bold) <= maxWidth) {
        current = candidate;
      } else {
        if (current) lines.push(current);
        if (estimateTextWidth(word, fontSize, bold) <= maxWidth) {
          current = word;
        } else {
          let chunk = '';
          for (const ch of word) {
            if (estimateTextWidth(chunk + ch, fontSize, bold) > maxWidth && chunk) {
              lines.push(chunk);
              chunk = ch;
            } else {
              chunk += ch;
            }
          }
          current = chunk;
        }
      }
    }
    if (current) lines.push(current);
  }

  return lines;
}

class PdfDocBuilder {
  private pages: string[][] = [];
  private currentOps: string[] = [];

  newPage(): void {
    this.currentOps = [];
    this.pages.push(this.currentOps);
    // Garis tipis header dokumen di bagian atas tiap halaman
    this.drawRect(MARGIN_X, 20, CONTENT_W, 1.5, COLORS.ink);
  }

  private rgbFill(c: Rgb): string {
    return `${c[0].toFixed(3)} ${c[1].toFixed(3)} ${c[2].toFixed(3)} rg`;
  }

  private rgbStroke(c: Rgb): string {
    return `${c[0].toFixed(3)} ${c[1].toFixed(3)} ${c[2].toFixed(3)} RG`;
  }

  /** Konversi koordinat Y dari atas halaman (top-down) ke koordinat PDF (bottom-up). */
  private pdfY(topY: number): number {
    return PAGE_H - topY;
  }

  drawRect(
    x: number,
    topY: number,
    w: number,
    h: number,
    fill?: Rgb,
    stroke?: Rgb,
    lineWidth = 0.6
  ): void {
    const yBottom = this.pdfY(topY + h);
    const ops: string[] = [];
    if (fill) ops.push(this.rgbFill(fill));
    if (stroke) {
      ops.push(`${lineWidth.toFixed(2)} w`);
      ops.push(this.rgbStroke(stroke));
    }
    ops.push(`${x.toFixed(2)} ${yBottom.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re`);
    if (fill && stroke) ops.push('B');
    else if (fill) ops.push('f');
    else if (stroke) ops.push('S');
    this.currentOps.push(ops.join(' '));
  }

  drawLine(x1: number, topY1: number, x2: number, topY2: number, stroke: Rgb, lineWidth = 0.6): void {
    this.currentOps.push(
      `${lineWidth.toFixed(2)} w ${this.rgbStroke(stroke)} ${x1.toFixed(2)} ${this.pdfY(topY1).toFixed(2)} m ${x2.toFixed(2)} ${this.pdfY(topY2).toFixed(2)} l S`
    );
  }

  drawText(
    text: string,
    x: number,
    topBaselineY: number,
    options?: {
      size?: number;
      bold?: boolean;
      color?: Rgb;
      align?: 'left' | 'right' | 'center';
      maxWidth?: number;
    }
  ): void {
    const size = options?.size ?? 9.5;
    const bold = options?.bold ?? false;
    const color = options?.color ?? COLORS.ink;
    const align = options?.align ?? 'left';
    const fontKey = bold ? 'F2' : 'F1';
    const safeStr = String(text ?? '');
    let drawX = x;
    if (align === 'right') {
      drawX = x - estimateTextWidth(safeStr, size, bold);
    } else if (align === 'center') {
      drawX = x - estimateTextWidth(safeStr, size, bold) / 2;
    }

    const encoded = encodePdfText(safeStr);
    this.currentOps.push(
      `BT /${fontKey} ${size.toFixed(2)} Tf ${this.rgbFill(color)} 1 0 0 1 ${drawX.toFixed(2)} ${this.pdfY(topBaselineY).toFixed(2)} Tm (${encoded}) Tj ET`
    );
  }

  drawWrappedText(
    text: string,
    x: number,
    topY: number,
    maxWidth: number,
    options?: {
      size?: number;
      lineHeight?: number;
      bold?: boolean;
      color?: Rgb;
      maxLines?: number;
    }
  ): number {
    const size = options?.size ?? 9;
    const lineHeight = options?.lineHeight ?? size * 1.38;
    const bold = options?.bold ?? false;
    const color = options?.color ?? COLORS.body;
    let lines = wrapText(text, maxWidth, size, bold);
    if (options?.maxLines && lines.length > options.maxLines) {
      lines = lines.slice(0, options.maxLines);
      const last = lines[lines.length - 1];
      lines[lines.length - 1] = last.length > 3 ? `${last.slice(0, -3)}...` : `${last}...`;
    }

    let y = topY + size;
    for (const line of lines) {
      if (line) {
        this.drawText(line, x, y, { size, bold, color });
      }
      y += lineHeight;
    }
    return topY + lines.length * lineHeight;
  }

  finalizeFooters(footerLeft: string): void {
    const total = this.pages.length;
    for (let i = 0; i < total; i++) {
      this.currentOps = this.pages[i];
      const footY = PAGE_H - 18;
      this.drawLine(MARGIN_X, PAGE_H - 30, PAGE_W - MARGIN_X, PAGE_H - 30, COLORS.border, 0.5);
      this.drawText(footerLeft, MARGIN_X, footY, { size: 7.5, color: COLORS.muted });
      this.drawText(`Halaman ${i + 1} dari ${total}`, PAGE_W - MARGIN_X, footY, {
        size: 7.5,
        color: COLORS.muted,
        align: 'right',
      });
    }
  }

  toBuffer(): Buffer {
    // Object IDs:
    // 1 = Catalog
    // 2 = Pages
    // 3 = Font F1 (Helvetica)
    // 4 = Font F2 (Helvetica-Bold)
    // For each page i: contentObjId = 5 + i*2, pageObjId = 6 + i*2
    const objects: string[] = [];
    const pageObjIds: number[] = [];

    for (let i = 0; i < this.pages.length; i++) {
      pageObjIds.push(6 + i * 2);
    }

    objects.push('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');
    objects.push(
      `2 0 obj\n<< /Type /Pages /Kids [${pageObjIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pageObjIds.length} >>\nendobj\n`
    );
    objects.push(
      '3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>\nendobj\n'
    );
    objects.push(
      '4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>\nendobj\n'
    );

    for (let i = 0; i < this.pages.length; i++) {
      const contentObjId = 5 + i * 2;
      const pageObjId = 6 + i * 2;
      const streamBody = this.pages[i].join('\n');
      const streamLength = Buffer.byteLength(streamBody, 'latin1');

      objects.push(
        `${contentObjId} 0 obj\n<< /Length ${streamLength} >>\nstream\n${streamBody}\nendstream\nendobj\n`
      );
      objects.push(
        `${pageObjId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_W.toFixed(2)} ${PAGE_H.toFixed(2)}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${contentObjId} 0 R >>\nendobj\n`
      );
    }

    const chunks: Buffer[] = [Buffer.from('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n', 'latin1')];
    const offsets: number[] = [0];
    let byteCursor = chunks[0].length;

    for (const obj of objects) {
      offsets.push(byteCursor);
      const buf = Buffer.from(obj, 'latin1');
      chunks.push(buf);
      byteCursor += buf.length;
    }

    const xrefStart = byteCursor;
    const xrefLines: string[] = [`xref\n0 ${objects.length + 1}\n`, '0000000000 65535 f \n'];
    for (let i = 1; i < offsets.length; i++) {
      xrefLines.push(`${String(offsets[i]).padStart(10, '0')} 00000 n \n`);
    }
    xrefLines.push(
      `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`
    );

    chunks.push(Buffer.from(xrefLines.join(''), 'latin1'));
    return Buffer.concat(chunks);
  }
}

function countDistribution(values: Array<number | null>, isSurveyItem = false): Record<string, number> {
  const counts: Record<string, number> = {
    KOSONG: 0,
    '0': 0,
    '1-25': 0,
    '26-50': 0,
    '51-75': 0,
    '76-100': 0,
  };
  for (const v of values) {
    const bucket = isSurveyItem ? tentukanRentangItemSurvei(v) : tentukanRentang(v);
    counts[bucket] = (counts[bucket] ?? 0) + 1;
  }
  return counts;
}

function getPembahasanBullets(
  entry: PdfPembahasanEntry | undefined,
  fallbackBullets: string[]
): string[] {
  if (!entry) return fallbackBullets;
  const raw = [entry.poin1, entry.poin2, entry.poin3, entry.poin4]
    .map((p) => (p ? stripMarkdownBold(p) : ''))
    .filter(Boolean);
  if (entry.catatanKonfirmasi) {
    raw.push(`Konfirmasi wawancara: ${stripMarkdownBold(entry.catatanKonfirmasi)}`);
  }
  return raw.length > 0 ? raw : fallbackBullets;
}

function drawComparisonSectionPage(
  doc: PdfDocBuilder,
  config: {
    eyebrow: string;
    title: string;
    subtitle: string;
    colALabel: string;
    colBLabel: string;
    distA: Record<string, number>;
    distB: Record<string, number>;
    bullets: string[];
  }
): void {
  doc.newPage();

  let y = MARGIN_TOP + 6;
  doc.drawText(config.eyebrow, MARGIN_X, y + 8, { size: 8, bold: true, color: COLORS.muted });
  y += 14;
  doc.drawText(config.title, MARGIN_X, y + 15, { size: 15, bold: true, color: COLORS.ink });
  y += 22;
  doc.drawText(config.subtitle, MARGIN_X, y + 9, { size: 9, color: COLORS.muted });
  y += 20;

  // Layout 2 kolom: kiri tabel 6 rentang (310pt), kanan diagram batang horizontal (428pt)
  const tableW = 310;
  const gap = 24;
  const chartX = MARGIN_X + tableW + gap;
  const chartW = CONTENT_W - tableW - gap;

  const col1W = 122;
  const col2W = 94;
  const col3W = 94;
  const headerH = 26;
  const rowH = 25;

  // Header tabel
  doc.drawRect(MARGIN_X, y, tableW, headerH, COLORS.headerBg, COLORS.border);
  doc.drawText('Rentang', MARGIN_X + 8, y + 16, { size: 8.5, bold: true, color: COLORS.ink });
  doc.drawText(config.colALabel, MARGIN_X + col1W + col2W - 8, y + 16, {
    size: 8.5,
    bold: true,
    color: COLORS.ink,
    align: 'right',
  });
  doc.drawText(config.colBLabel, MARGIN_X + tableW - 8, y + 16, {
    size: 8.5,
    bold: true,
    color: COLORS.ink,
    align: 'right',
  });

  // Panel batang horizontal kanan
  const tableTotalH = headerH + RANGE_BUCKETS.length * rowH;
  doc.drawRect(chartX, y, chartW, tableTotalH, COLORS.softBg, COLORS.border);
  doc.drawText('Distribusi jumlah peserta', chartX + 12, y + 15, {
    size: 8.5,
    bold: true,
    color: COLORS.ink,
  });

  // Legenda batang di kanan atas chart
  const legendY = y + 9;
  doc.drawRect(chartX + chartW - 220, legendY, 9, 7, COLORS.barPrimary);
  doc.drawText(config.colALabel, chartX + chartW - 207, legendY + 6.5, {
    size: 7.5,
    color: COLORS.body,
  });
  doc.drawRect(chartX + chartW - 108, legendY, 9, 7, COLORS.barSecondary);
  doc.drawText(config.colBLabel, chartX + chartW - 95, legendY + 6.5, {
    size: 7.5,
    color: COLORS.body,
  });

  const maxCount = Math.max(
    1,
    ...RANGE_BUCKETS.flatMap((b) => [config.distA[b.key] || 0, config.distB[b.key] || 0])
  );
  const barLabelW = 68;
  const barAreaX = chartX + 12 + barLabelW;
  const barMaxW = chartW - barLabelW - 52;

  for (let i = 0; i < RANGE_BUCKETS.length; i++) {
    const b = RANGE_BUCKETS[i];
    const ry = y + headerH + i * rowH;
    const countA = config.distA[b.key] || 0;
    const countB = config.distB[b.key] || 0;

    doc.drawRect(
      MARGIN_X,
      ry,
      tableW,
      rowH,
      i % 2 === 1 ? COLORS.softBg : COLORS.white,
      COLORS.border,
      0.4
    );
    doc.drawText(b.label, MARGIN_X + 8, ry + 15.5, { size: 8.5, color: COLORS.ink });
    doc.drawText(String(countA), MARGIN_X + col1W + col2W - 8, ry + 15.5, {
      size: 8.5,
      bold: countA > 0,
      color: COLORS.ink,
      align: 'right',
    });
    doc.drawText(String(countB), MARGIN_X + tableW - 8, ry + 15.5, {
      size: 8.5,
      bold: countB > 0,
      color: COLORS.ink,
      align: 'right',
    });

    // Horizontal bars untuk baris ini
    doc.drawText(b.label, chartX + 12, ry + 14.5, { size: 8, color: COLORS.muted });
    const barAW = countA > 0 ? Math.max(3, (countA / maxCount) * barMaxW) : 0;
    const barBW = countB > 0 ? Math.max(3, (countB / maxCount) * barMaxW) : 0;

    if (barAW > 0) {
      doc.drawRect(barAreaX, ry + 4.5, barAW, 7, COLORS.barPrimary);
    }
    doc.drawText(String(countA), barAreaX + barAW + 5, ry + 10.5, {
      size: 7.5,
      bold: countA > 0,
      color: COLORS.ink,
    });

    if (barBW > 0) {
      doc.drawRect(barAreaX, ry + 13.5, barBW, 7, COLORS.barSecondary);
    }
    doc.drawText(String(countB), barAreaX + barBW + 5, ry + 19.5, {
      size: 7.5,
      bold: countB > 0,
      color: COLORS.muted,
    });
  }

  // Kotak Pembahasan di bawah tabel & chart
  const boxTopY = y + tableTotalH + 18;
  const boxBottomLimit = PAGE_H - MARGIN_BOTTOM - 8;
  const boxH = Math.max(120, boxBottomLimit - boxTopY);
  doc.drawRect(MARGIN_X, boxTopY, CONTENT_W, boxH, COLORS.softBg, COLORS.border);
  doc.drawText('Pembahasan', MARGIN_X + 14, boxTopY + 18, {
    size: 10,
    bold: true,
    color: COLORS.ink,
  });
  doc.drawLine(MARGIN_X + 14, boxTopY + 24, PAGE_W - MARGIN_X - 14, boxTopY + 24, COLORS.border, 0.5);

  let bulletY = boxTopY + 32;
  for (const bullet of config.bullets) {
    if (bulletY > boxTopY + boxH - 18) break;
    doc.drawText('\x95', MARGIN_X + 14, bulletY + 8.5, { size: 9, bold: true, color: COLORS.ink });
    const nextY = doc.drawWrappedText(bullet, MARGIN_X + 25, bulletY, CONTENT_W - 40, {
      size: 8.8,
      lineHeight: 12.6,
      color: COLORS.body,
      maxLines: 3,
    });
    bulletY = nextY + 6;
  }
}

function drawParticipantDetailPage(
  doc: PdfDocBuilder,
  peserta: PdfPesertaItem,
  index: number,
  total: number
): void {
  doc.newPage();

  let y = MARGIN_TOP + 6;
  doc.drawText(`RINCIAN PESERTA (${index + 1} / ${total})`, MARGIN_X, y + 8, {
    size: 8,
    bold: true,
    color: COLORS.muted,
  });
  y += 14;
  doc.drawText(peserta.nama, MARGIN_X, y + 15, { size: 15, bold: true, color: COLORS.ink });
  y += 22;

  const filledNilai = peserta.wawancara.filter((w) => isValidNumber(w.nilai)).length;
  const statusText =
    peserta.hasProper && peserta.wawancaraSelesaiAt
      ? 'Selesai'
      : `Draf (${filledNilai}/5${peserta.hasProper ? '' : ' · Belum Proper'})`;

  // Box identitas peserta (2 kolom)
  const metaBoxH = 62;
  doc.drawRect(MARGIN_X, y, CONTENT_W, metaBoxH, COLORS.softBg, COLORS.border);

  const leftColX = MARGIN_X + 12;
  const rightColX = MARGIN_X + CONTENT_W * 0.48;
  const leftValX = leftColX + 86;
  const rightValX = rightColX + 82;

  doc.drawText('NIP', leftColX, y + 15, { size: 8.2, bold: true, color: COLORS.muted });
  doc.drawText(peserta.nip || '-', leftValX, y + 15, { size: 8.5, color: COLORS.ink });

  doc.drawText('Tim / Status', leftColX, y + 31, { size: 8.2, bold: true, color: COLORS.muted });
  doc.drawText(`${peserta.timNama} · ${statusText}`, leftValX, y + 31, {
    size: 8.5,
    color: COLORS.ink,
  });

  doc.drawText('Evaluator', leftColX, y + 47, { size: 8.2, bold: true, color: COLORS.muted });
  doc.drawText(peserta.evaluatorNama || '-', leftValX, y + 47, {
    size: 8.5,
    color: COLORS.ink,
  });

  doc.drawText('Instansi', rightColX, y + 15, { size: 8.2, bold: true, color: COLORS.muted });
  doc.drawWrappedText(peserta.instansi || '-', rightValX, y + 6.5, CONTENT_W * 0.52 - 94, {
    size: 8.4,
    lineHeight: 11,
    color: COLORS.ink,
    maxLines: 2,
  });

  doc.drawText('Aksi perubahan', rightColX, y + 37, { size: 8.2, bold: true, color: COLORS.muted });
  doc.drawWrappedText(
    peserta.judulAksiPerubahan || '-',
    rightValX,
    y + 28.5,
    CONTENT_W * 0.52 - 94,
    {
      size: 8.3,
      lineHeight: 11,
      color: COLORS.ink,
      maxLines: 2,
    }
  );

  y += metaBoxH + 14;

  // Tabel 5 kriteria wawancara
  const colKriteria = 160;
  const colBobot = 44;
  const colNilai = 46;
  const colBerbobot = 62;
  const colBukti = CONTENT_W - colKriteria - colBobot - colNilai - colBerbobot;

  const drawKriteriaHeader = (topY: number) => {
    const h = 24;
    doc.drawRect(MARGIN_X, topY, CONTENT_W, h, COLORS.headerBg, COLORS.border);
    doc.drawText('Kriteria', MARGIN_X + 8, topY + 15, { size: 8.2, bold: true, color: COLORS.ink });
    doc.drawText('Bobot', MARGIN_X + colKriteria + colBobot - 6, topY + 15, {
      size: 8.2,
      bold: true,
      color: COLORS.ink,
      align: 'right',
    });
    doc.drawText('Nilai', MARGIN_X + colKriteria + colBobot + colNilai - 6, topY + 15, {
      size: 8.2,
      bold: true,
      color: COLORS.ink,
      align: 'right',
    });
    doc.drawText(
      'Nilai x bobot',
      MARGIN_X + colKriteria + colBobot + colNilai + colBerbobot - 6,
      topY + 15,
      {
        size: 8.2,
        bold: true,
        color: COLORS.ink,
        align: 'right',
      }
    );
    doc.drawText(
      'Hasil wawancara / bukti',
      MARGIN_X + colKriteria + colBobot + colNilai + colBerbobot + 8,
      topY + 15,
      { size: 8.2, bold: true, color: COLORS.ink }
    );
    return topY + h;
  };

  y = drawKriteriaHeader(y);

  const maxBottomY = PAGE_H - MARGIN_BOTTOM - 46;

  for (let i = 0; i < WAWANCARA_KRITERIA.length; i++) {
    const meta = WAWANCARA_KRITERIA[i];
    const row = peserta.wawancara.find((w) => w.kriteria === meta.key);
    const nilai = isValidNumber(row?.nilai) ? Number(row?.nilai) : null;
    const bobot = row?.bobot ?? meta.bobot;
    const berbobot = nilai !== null ? (nilai * bobot) / 100 : null;
    const statusCode = normalizeStatusKonfirmasi(row?.statusKonfirmasi);
    const statusLabel = formatStatusKonfirmasiLabel(statusCode);
    const descText = row?.deskripsi?.trim() || 'Belum ada catatan bukti wawancara.';

    const titleLines = wrapText(meta.judul, colKriteria - 14, 8.3, true);
    const descLines = wrapText(descText, colBukti - 16, 8.1, false);
    const cappedDescLines = descLines.slice(0, 6);
    if (descLines.length > 6) {
      const last = cappedDescLines[5];
      cappedDescLines[5] = last.length > 3 ? `${last.slice(0, -3)}...` : `${last}...`;
    }

    const neededH = Math.max(
      40,
      Math.max(titleLines.length * 11.5 + 14, 16 + cappedDescLines.length * 11.2 + 12)
    );

    if (y + neededH > maxBottomY) {
      doc.newPage();
      doc.drawText(`RINCIAN PESERTA (${index + 1} / ${total}) · LANJUTAN: ${peserta.nama}`, MARGIN_X, MARGIN_TOP + 12, {
        size: 8.5,
        bold: true,
        color: COLORS.muted,
      });
      y = drawKriteriaHeader(MARGIN_TOP + 22);
    }

    doc.drawRect(
      MARGIN_X,
      y,
      CONTENT_W,
      neededH,
      i % 2 === 1 ? COLORS.softBg : COLORS.white,
      COLORS.border,
      0.45
    );

    // Garis pemisah kolom
    let cx = MARGIN_X + colKriteria;
    doc.drawLine(cx, y, cx, y + neededH, COLORS.border, 0.4);
    cx += colBobot;
    doc.drawLine(cx, y, cx, y + neededH, COLORS.border, 0.4);
    cx += colNilai;
    doc.drawLine(cx, y, cx, y + neededH, COLORS.border, 0.4);
    cx += colBerbobot;
    doc.drawLine(cx, y, cx, y + neededH, COLORS.border, 0.4);

    // Kolom 1: Kriteria
    doc.drawWrappedText(meta.judul, MARGIN_X + 7, y + 7, colKriteria - 14, {
      size: 8.3,
      lineHeight: 11.5,
      bold: true,
      color: COLORS.ink,
    });

    // Kolom 2-4: Bobot, Nilai, Nilai x Bobot
    doc.drawText(`${bobot}%`, MARGIN_X + colKriteria + colBobot - 6, y + 16, {
      size: 8.4,
      color: COLORS.body,
      align: 'right',
    });
    doc.drawText(nilai !== null ? fmtNum(nilai) : '-', MARGIN_X + colKriteria + colBobot + colNilai - 6, y + 16, {
      size: 8.4,
      bold: nilai !== null,
      color: COLORS.ink,
      align: 'right',
    });
    doc.drawText(
      berbobot !== null ? fmtNum(berbobot) : '-',
      MARGIN_X + colKriteria + colBobot + colNilai + colBerbobot - 6,
      y + 16,
      {
        size: 8.4,
        color: COLORS.body,
        align: 'right',
      }
    );

    // Kolom 5: Status konfirmasi (tebal) + deskripsi wawancara
    const buktiX = MARGIN_X + colKriteria + colBobot + colNilai + colBerbobot + 8;
    doc.drawText(`Status: ${statusLabel}`, buktiX, y + 15, {
      size: 8.2,
      bold: true,
      color: COLORS.ink,
    });

    let dy = y + 26.5;
    for (const line of cappedDescLines) {
      if (line) {
        doc.drawText(line, buktiX, dy, { size: 8.1, color: COLORS.body });
      }
      dy += 11.2;
    }

    y += neededH;
  }

  // Bar ringkasan nilai akhir peserta
  const summaryY = y + 10;
  doc.drawRect(MARGIN_X, summaryY, CONTENT_W, 28, COLORS.headerBg, COLORS.borderDark, 0.6);
  const summaryLine =
    `Nilai akhir berbobot: ${fmtNum(peserta.totalForm)}   ·   ` +
    `Wawancara ekspose: ${fmtNum(peserta.rataWawancaraM)}   ·   ` +
    `Rerata survei: ${fmtNum(peserta.rataSurveiL)}`;
  doc.drawText(summaryLine, MARGIN_X + 12, summaryY + 17.5, {
    size: 9.2,
    bold: true,
    color: COLORS.ink,
  });
}

export function generatePdfEksposeLaporan(input: GeneratePdfLaporanInput): Buffer {
  const { kegiatan, peserta, pembahasanMap = {}, isSingleParticipant = false } = input;
  const generatedAt = input.generatedAt ?? new Date();
  const doc = new PdfDocBuilder();

  const totalCount = peserta.length;
  const validL = peserta.filter((p) => isValidNumber(p.rataSurveiL));
  const validM = peserta.filter((p) => isValidNumber(p.rataWawancaraM));
  const lengkapForm = peserta.filter((p) => isValidNumber(p.totalForm));

  const avgL =
    validL.length > 0
      ? validL.reduce((acc, p) => acc + Number(p.rataSurveiL), 0) / validL.length
      : null;
  const avgM =
    validM.length > 0
      ? validM.reduce((acc, p) => acc + Number(p.rataWawancaraM), 0) / validM.length
      : null;
  const avgTotalForm =
    lengkapForm.length > 0
      ? lengkapForm.reduce((acc, p) => acc + Number(p.totalForm), 0) / lengkapForm.length
      : null;

  // ============================================================
  // HALAMAN 1: SAMPUL (COVER)
  // ============================================================
  doc.newPage();
  let y = MARGIN_TOP + 34;

  doc.drawText('EKSPOSE · EVALUASI PASCA PELATIHAN', MARGIN_X, y, {
    size: 9.5,
    bold: true,
    color: COLORS.muted,
  });
  y += 30;
  doc.drawText('Hasil konfirmasi dan wawancara', MARGIN_X, y, {
    size: 26,
    bold: true,
    color: COLORS.ink,
  });
  y += 28;
  y = doc.drawWrappedText(kegiatan.nama, MARGIN_X, y, CONTENT_W, {
    size: 14,
    lineHeight: 19,
    bold: true,
    color: COLORS.body,
  });
  y += 10;

  const metaSubtitle = [
    kegiatan.penyelenggara || 'BPSDM Provinsi Jawa Barat',
    kegiatan.lokasi || null,
  ]
    .filter(Boolean)
    .join(' · ');
  doc.drawText(metaSubtitle, MARGIN_X, y + 9, { size: 10, color: COLORS.muted });
  y += 24;

  // Strip informasi laporan
  doc.drawRect(MARGIN_X, y, CONTENT_W, 40, COLORS.softBg, COLORS.border);
  doc.drawText(
    `${totalCount} peserta dalam laporan${
      isSingleParticipant && peserta[0] ? ` (${peserta[0].nama})` : ''
    }`,
    MARGIN_X + 14,
    y + 17,
    { size: 10, bold: true, color: COLORS.ink }
  );
  doc.drawText(`Disusun ${fmtDateDdMmYyyy(generatedAt)}`, MARGIN_X + 14, y + 31, {
    size: 8.8,
    color: COLORS.muted,
  });
  doc.drawText(
    `Rerata Survei: ${fmtNum(avgL)}   ·   Rerata Wawancara Ekspose: ${fmtNum(avgM)}   ·   Rerata Akhir Berbobot: ${fmtNum(avgTotalForm)}`,
    PAGE_W - MARGIN_X - 14,
    y + 24,
    { size: 9, bold: true, color: COLORS.ink, align: 'right' }
  );
  y += 58;

  // Kotak Tujuan Evaluasi
  doc.drawRect(MARGIN_X, y, CONTENT_W, 146, COLORS.white, COLORS.border);
  doc.drawText('Tujuan evaluasi', MARGIN_X + 16, y + 22, {
    size: 11,
    bold: true,
    color: COLORS.ink,
  });
  doc.drawLine(MARGIN_X + 16, y + 29, PAGE_W - MARGIN_X - 16, y + 29, COLORS.border, 0.5);

  const tujuanBullets = [
    'Mengonfirmasi keberlanjutan pelaksanaan Aksi Perubahan peserta pada target jangka menengah dan jangka panjang beserta bukti pendukungnya.',
    'Membandingkan hasil survei mandiri alumni (dikonversi dari skala 1-4 menjadi 25-100) dengan hasil verifikasi wawancara oleh tim evaluator.',
    'Menilai ketercapaian seluruh tujuan, manfaat nyata bagi organisasi, dan kemampuan komunikasi peserta secara objektif dan terukur.',
    'Menyusun rekomendasi tindak lanjut berbasis data aktual guna mendukung pembinaan pasca pelatihan di lingkungan instansi peserta.',
  ];
  let ty = y + 40;
  for (const item of tujuanBullets) {
    doc.drawText('\x95', MARGIN_X + 16, ty + 8.5, { size: 9.5, bold: true, color: COLORS.ink });
    ty = doc.drawWrappedText(item, MARGIN_X + 28, ty, CONTENT_W - 44, {
      size: 9.2,
      lineHeight: 13.5,
      color: COLORS.body,
    });
    ty += 5;
  }

  y += 164;
  doc.drawWrappedText(
    'Catatan metodologi: Nilai Survei dikonversi dari skala Likert 1-4 menjadi skala 25-100 agar sebanding dengan skala Wawancara (0-100). Wawancara Ekspose merupakan rata-rata 3 kriteria utama (Target jangka panjang, Seluruh tujuan, Manfaat), sedangkan Nilai Akhir Berbobot menggabungkan 5 kriteria (20% Jangka menengah, 20% Jangka panjang, 20% Seluruh tujuan, 30% Manfaat, 10% Komunikasi).',
    MARGIN_X,
    y,
    CONTENT_W,
    { size: 8.2, lineHeight: 12, color: COLORS.muted }
  );

  // ============================================================
  // HALAMAN 2: PERBANDINGAN JANGKA MENENGAH VS JANGKA PANJANG
  // ============================================================
  const distWMenengah = countDistribution(
    peserta.map((p) => p.wawancara.find((w) => w.kriteria === 'menengah')?.nilai ?? null)
  );
  const distWPanjang = countDistribution(
    peserta.map((p) => p.wawancara.find((w) => w.kriteria === 'jangkaPanjang')?.nilai ?? null)
  );
  drawComparisonSectionPage(doc, {
    eyebrow: 'RINGKASAN DISTRIBUSI · 1 DARI 4',
    title: 'Perbandingan capaian jangka menengah dan panjang',
    subtitle: 'Distribusi hasil wawancara untuk target jangka menengah dibandingkan dengan target jangka panjang',
    colALabel: 'Jangka menengah',
    colBLabel: 'Jangka panjang',
    distA: distWMenengah,
    distB: distWPanjang,
    bullets: isSingleParticipant
      ? [
          `Laporan ini memuat rincian 1 peserta (${peserta[0]?.nama || '-'}). Nilai wawancara jangka menengah: ${fmtNum(
            peserta[0]?.wawancara.find((w) => w.kriteria === 'menengah')?.nilai ?? null
          )}, jangka panjang: ${fmtNum(
            peserta[0]?.wawancara.find((w) => w.kriteria === 'jangkaPanjang')?.nilai ?? null
          )}.`,
        ]
      : getPembahasanBullets(pembahasanMap['grafik1'], [
          `Distribusi hasil wawancara dari ${totalCount} peserta pada kriteria Target jangka menengah dan Target jangka panjang.`,
          `Rentang tertinggi (76-100) mencatat ${distWMenengah['76-100']} peserta pada jangka menengah dan ${distWPanjang['76-100']} peserta pada jangka panjang.`,
        ]),
  });

  // ============================================================
  // HALAMAN 3: TARGET JANGKA PANJANG (SURVEI VS WAWANCARA)
  // ============================================================
  const distSPanjang = countDistribution(
    peserta.map((p) => p.s_panjang),
    true
  );
  drawComparisonSectionPage(doc, {
    eyebrow: 'RINGKASAN DISTRIBUSI · 2 DARI 4',
    title: 'Target jangka panjang',
    subtitle: 'Perbandingan nilai survei alumni (skala 25-100) dengan nilai wawancara untuk target jangka panjang',
    colALabel: 'Survei',
    colBLabel: 'Wawancara',
    distA: distSPanjang,
    distB: distWPanjang,
    bullets: isSingleParticipant
      ? [
          `Peserta ${peserta[0]?.nama || '-'} memperoleh nilai survei jangka panjang ${fmtNum(
            peserta[0]?.s_panjang ? peserta[0].s_panjang * 25 : null
          )} dibandingkan nilai wawancara ${fmtNum(
            peserta[0]?.wawancara.find((w) => w.kriteria === 'jangkaPanjang')?.nilai ?? null
          )}.`,
        ]
      : getPembahasanBullets(pembahasanMap['grafik2'], [
          `Pada rentang 76-100, tercatat ${distSPanjang['76-100']} peserta pada hasil survei dan ${distWPanjang['76-100']} peserta pada hasil wawancara.`,
          `Peserta yang belum dinilai pada wawancara jangka panjang: ${distWPanjang['KOSONG']} peserta.`,
        ]),
  });

  // ============================================================
  // HALAMAN 4: KETERCAPAIAN TUJUAN (SURVEI VS WAWANCARA)
  // ============================================================
  const distSTujuan = countDistribution(
    peserta.map((p) => p.s_tujuan),
    true
  );
  const distWTujuan = countDistribution(
    peserta.map((p) => p.wawancara.find((w) => w.kriteria === 'seluruhTujuan')?.nilai ?? null)
  );
  drawComparisonSectionPage(doc, {
    eyebrow: 'RINGKASAN DISTRIBUSI · 3 DARI 4',
    title: 'Ketercapaian tujuan',
    subtitle: 'Perbandingan nilai survei alumni (skala 25-100) dengan nilai wawancara untuk ketercapaian seluruh tujuan',
    colALabel: 'Survei',
    colBLabel: 'Wawancara',
    distA: distSTujuan,
    distB: distWTujuan,
    bullets: isSingleParticipant
      ? [
          `Peserta ${peserta[0]?.nama || '-'} memperoleh nilai survei seluruh tujuan ${fmtNum(
            peserta[0]?.s_tujuan ? peserta[0].s_tujuan * 25 : null
          )} dibandingkan nilai wawancara ${fmtNum(
            peserta[0]?.wawancara.find((w) => w.kriteria === 'seluruhTujuan')?.nilai ?? null
          )}.`,
        ]
      : getPembahasanBullets(pembahasanMap['grafik3'], [
          `Pada rentang 76-100, tercatat ${distSTujuan['76-100']} peserta pada hasil survei dan ${distWTujuan['76-100']} peserta pada hasil wawancara.`,
          `Peserta yang belum dinilai pada wawancara seluruh tujuan: ${distWTujuan['KOSONG']} peserta.`,
        ]),
  });

  // ============================================================
  // HALAMAN 5: MANFAAT AKSI PERUBAHAN (SURVEI VS WAWANCARA)
  // ============================================================
  const distSManfaat = countDistribution(
    peserta.map((p) => p.s_manfaat),
    true
  );
  const distWManfaat = countDistribution(
    peserta.map((p) => p.wawancara.find((w) => w.kriteria === 'manfaat')?.nilai ?? null)
  );
  drawComparisonSectionPage(doc, {
    eyebrow: 'RINGKASAN DISTRIBUSI · 4 DARI 4',
    title: 'Manfaat aksi perubahan',
    subtitle: 'Perbandingan nilai survei alumni (skala 25-100) dengan nilai wawancara untuk manfaat aksi perubahan',
    colALabel: 'Survei',
    colBLabel: 'Wawancara',
    distA: distSManfaat,
    distB: distWManfaat,
    bullets: isSingleParticipant
      ? [
          `Peserta ${peserta[0]?.nama || '-'} memperoleh nilai survei manfaat ${fmtNum(
            peserta[0]?.s_manfaat ? peserta[0].s_manfaat * 25 : null
          )} dibandingkan nilai wawancara ${fmtNum(
            peserta[0]?.wawancara.find((w) => w.kriteria === 'manfaat')?.nilai ?? null
          )}.`,
        ]
      : getPembahasanBullets(pembahasanMap['grafik4'], [
          `Pada rentang 76-100, tercatat ${distSManfaat['76-100']} peserta pada hasil survei dan ${distWManfaat['76-100']} peserta pada hasil wawancara.`,
          `Peserta yang belum dinilai pada wawancara manfaat aksi perubahan: ${distWManfaat['KOSONG']} peserta.`,
        ]),
  });

  // ============================================================
  // HALAMAN 6+: NILAI KESELURUHAN (MULTI-PAGE OTOMATIS)
  // ============================================================
  const colNoW = 34;
  const colPesertaW = 280;
  const colTimW = 148;
  const colSurveiW = 90;
  const colEksposeW = 105;
  const colAkhirW = CONTENT_W - colNoW - colPesertaW - colTimW - colSurveiW - colEksposeW;

  const startNilaiPage = (isContinuation: boolean): number => {
    doc.newPage();
    let py = MARGIN_TOP + 6;
    doc.drawText('REKAPITULASI SKOR', MARGIN_X, py + 8, {
      size: 8,
      bold: true,
      color: COLORS.muted,
    });
    py += 14;
    doc.drawText(
      isContinuation ? 'Nilai keseluruhan (lanjutan)' : 'Nilai keseluruhan',
      MARGIN_X,
      py + 15,
      { size: 15, bold: true, color: COLORS.ink }
    );
    py += 24;

    const h = 24;
    doc.drawRect(MARGIN_X, py, CONTENT_W, h, COLORS.headerBg, COLORS.border);
    doc.drawText('No.', MARGIN_X + 10, py + 15, { size: 8.2, bold: true, color: COLORS.ink });
    doc.drawText('Peserta', MARGIN_X + colNoW + 6, py + 15, {
      size: 8.2,
      bold: true,
      color: COLORS.ink,
    });
    doc.drawText('Tim', MARGIN_X + colNoW + colPesertaW + 6, py + 15, {
      size: 8.2,
      bold: true,
      color: COLORS.ink,
    });
    doc.drawText('Survei', MARGIN_X + colNoW + colPesertaW + colTimW + colSurveiW - 8, py + 15, {
      size: 8.2,
      bold: true,
      color: COLORS.ink,
      align: 'right',
    });
    doc.drawText(
      'Wawancara ekspose',
      MARGIN_X + colNoW + colPesertaW + colTimW + colSurveiW + colEksposeW - 8,
      py + 15,
      { size: 8.2, bold: true, color: COLORS.ink, align: 'right' }
    );
    doc.drawText('Akhir berbobot', MARGIN_X + CONTENT_W - 8, py + 15, {
      size: 8.2,
      bold: true,
      color: COLORS.ink,
      align: 'right',
    });
    return py + h;
  };

  let ny = startNilaiPage(false);
  const nilaiRowH = 22;
  const nilaiLimitY = PAGE_H - MARGIN_BOTTOM - 34;

  for (let i = 0; i < peserta.length; i++) {
    if (ny + nilaiRowH > nilaiLimitY) {
      ny = startNilaiPage(true);
    }
    const p = peserta[i];
    doc.drawRect(
      MARGIN_X,
      ny,
      CONTENT_W,
      nilaiRowH,
      i % 2 === 1 ? COLORS.softBg : COLORS.white,
      COLORS.border,
      0.35
    );
    doc.drawText(String(i + 1), MARGIN_X + 10, ny + 14.5, { size: 8.2, color: COLORS.muted });
    const displayName = p.nama.length > 44 ? `${p.nama.slice(0, 41)}...` : p.nama;
    doc.drawText(displayName, MARGIN_X + colNoW + 6, ny + 14.5, {
      size: 8.4,
      bold: true,
      color: COLORS.ink,
    });
    const timClipped = p.timNama.length > 24 ? `${p.timNama.slice(0, 21)}...` : p.timNama;
    doc.drawText(timClipped, MARGIN_X + colNoW + colPesertaW + 6, ny + 14.5, {
      size: 8.2,
      color: COLORS.body,
    });
    doc.drawText(
      fmtNum(p.rataSurveiL),
      MARGIN_X + colNoW + colPesertaW + colTimW + colSurveiW - 8,
      ny + 14.5,
      { size: 8.4, color: COLORS.body, align: 'right' }
    );
    doc.drawText(
      fmtNum(p.rataWawancaraM),
      MARGIN_X + colNoW + colPesertaW + colTimW + colSurveiW + colEksposeW - 8,
      ny + 14.5,
      { size: 8.4, bold: isValidNumber(p.rataWawancaraM), color: COLORS.ink, align: 'right' }
    );
    doc.drawText(fmtNum(p.totalForm), MARGIN_X + CONTENT_W - 8, ny + 14.5, {
      size: 8.4,
      bold: isValidNumber(p.totalForm),
      color: COLORS.ink,
      align: 'right',
    });
    ny += nilaiRowH;
  }

  doc.drawText(
    'Rumus: Survei = rerata 3 item survei x 25 · Wawancara ekspose = rerata (Jangka panjang, Seluruh tujuan, Manfaat) · Akhir berbobot = 20% Menengah + 20% Panjang + 20% Tujuan + 30% Manfaat + 10% Komunikasi.',
    MARGIN_X,
    Math.min(ny + 14, PAGE_H - MARGIN_BOTTOM - 6),
    { size: 7.5, color: COLORS.muted }
  );

  // ============================================================
  // HALAMAN 7: KESIMPULAN DAN REKOMENDASI TINDAK LANJUT
  // ============================================================
  doc.newPage();
  let ky = MARGIN_TOP + 6;
  doc.drawText('PENUTUP', MARGIN_X, ky + 8, { size: 8, bold: true, color: COLORS.muted });
  ky += 14;
  doc.drawText('Kesimpulan dan rekomendasi tindak lanjut', MARGIN_X, ky + 15, {
    size: 15,
    bold: true,
    color: COLORS.ink,
  });
  ky += 26;

  // Callout rekap kelengkapan form
  doc.drawRect(MARGIN_X, ky, CONTENT_W, 42, COLORS.headerBg, COLORS.borderDark, 0.6);
  doc.drawText(
    `${lengkapForm.length} dari ${totalCount} form memiliki lima nilai lengkap. Rerata nilai akhir form lengkap: ${fmtNum(avgTotalForm)}.`,
    MARGIN_X + 14,
    ky + 17,
    { size: 10, bold: true, color: COLORS.ink }
  );
  doc.drawText(
    `Rerata Survei: ${fmtNum(avgL)} (${validL.length}/${totalCount} terisi)   ·   Rerata Wawancara ekspose: ${fmtNum(avgM)} (${validM.length}/${totalCount} terisi)`,
    MARGIN_X + 14,
    ky + 32,
    { size: 8.6, color: COLORS.body }
  );
  ky += 56;

  const kesimpulanEntry = pembahasanMap['kesimpulan'];
  const extractedKesimpulan = extractKesimpulanContent(kesimpulanEntry || {});
  const kesimpulanPoints =
    !isSingleParticipant && extractedKesimpulan.pembahasanList.length > 0
      ? extractedKesimpulan.pembahasanList.map((s) => stripMarkdownBold(s))
      : [
          `Sebanyak ${lengkapForm.length} dari ${totalCount} peserta telah memiliki lima nilai wawancara lengkap dengan rerata nilai akhir berbobot ${fmtNum(avgTotalForm)}.`,
          `Perbandingan rerata survei (${fmtNum(avgL)}) terhadap rerata wawancara ekspose (${fmtNum(avgM)}) menjadi dasar evaluasi konsistensi capaian aksi perubahan di lapangan.`,
        ];

  if (!isSingleParticipant && kesimpulanEntry?.catatanKonfirmasi) {
    kesimpulanPoints.push(`Konfirmasi wawancara: ${stripMarkdownBold(kesimpulanEntry.catatanKonfirmasi)}`);
  }

  const rekomendasiPoints =
    !isSingleParticipant && extractedKesimpulan.rekomendasiList.length > 0
      ? extractedKesimpulan.rekomendasiList.map((s) => stripMarkdownBold(s))
      : [
          'Lakukan pendampingan lanjutan bagi peserta yang masih berstatus draf atau memiliki nilai wawancara rendah agar target jangka panjang tetap berjalan.',
          'Verifikasi kelengkapan bukti fisik / dokumen Proper bersama atasan langsung untuk memastikan keberlanjutan manfaat di unit kerja.',
          'Gunakan hasil evaluasi ini sebagai bahan perbaikan kurikulum dan dukungan kelembagaan pada penyelenggaraan pelatihan berikutnya.',
        ];

  const halfW = (CONTENT_W - 18) / 2;
  const colBoxH = PAGE_H - MARGIN_BOTTOM - ky - 8;

  // Kolom Kiri: Ringkasan Kesimpulan
  doc.drawRect(MARGIN_X, ky, halfW, colBoxH, COLORS.softBg, COLORS.border);
  doc.drawText('Ringkasan temuan', MARGIN_X + 14, ky + 20, {
    size: 10.2,
    bold: true,
    color: COLORS.ink,
  });
  doc.drawLine(MARGIN_X + 14, ky + 26, MARGIN_X + halfW - 14, ky + 26, COLORS.border, 0.5);

  let leftY = ky + 36;
  for (const pt of kesimpulanPoints) {
    if (leftY > ky + colBoxH - 22) break;
    doc.drawText('\x95', MARGIN_X + 14, leftY + 8.5, { size: 9, bold: true, color: COLORS.ink });
    leftY = doc.drawWrappedText(pt, MARGIN_X + 25, leftY, halfW - 39, {
      size: 8.8,
      lineHeight: 12.8,
      color: COLORS.body,
      maxLines: 6,
    });
    leftY += 8;
  }

  // Kolom Kanan: Rekomendasi Tindak Lanjut
  const rightX = MARGIN_X + halfW + 18;
  doc.drawRect(rightX, ky, halfW, colBoxH, COLORS.white, COLORS.border);
  doc.drawText('Rekomendasi tindak lanjut', rightX + 14, ky + 20, {
    size: 10.2,
    bold: true,
    color: COLORS.ink,
  });
  doc.drawLine(rightX + 14, ky + 26, rightX + halfW - 14, ky + 26, COLORS.border, 0.5);

  let rightY = ky + 36;
  for (let i = 0; i < rekomendasiPoints.length; i++) {
    if (rightY > ky + colBoxH - 22) break;
    doc.drawText(`${i + 1}.`, rightX + 14, rightY + 8.5, {
      size: 8.8,
      bold: true,
      color: COLORS.ink,
    });
    rightY = doc.drawWrappedText(rekomendasiPoints[i], rightX + 27, rightY, halfW - 41, {
      size: 8.8,
      lineHeight: 12.8,
      color: COLORS.body,
      maxLines: 6,
    });
    rightY += 8;
  }

  // ============================================================
  // HALAMAN 8+: RINCIAN PESERTA (1 HALAMAN PER PESERTA)
  // ============================================================
  for (let i = 0; i < peserta.length; i++) {
    drawParticipantDetailPage(doc, peserta[i], i, peserta.length);
  }

  doc.finalizeFooters(
    `${kegiatan.penyelenggara || 'BPSDM Provinsi Jawa Barat'} · ${kegiatan.nama}`
  );

  return doc.toBuffer();
}
