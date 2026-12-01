/**
 * lib/pdf-rekapitulasi-keberlanjutan.ts
 * Generator PDF 1.4 A4 Portrait murni Node.js untuk Rekapitulasi Keberlanjutan 5 Kriteria.
 */

import type { RekapKeberlanjutanResponse } from './rekapitulasi-keberlanjutan';

const PAGE_W = 595.28;
const PAGE_H = 841.89;
const MARGIN_X = 38;
const CONTENT_W = PAGE_W - MARGIN_X * 2;

type Rgb = readonly [number, number, number];

const C = {
  ink: [0.067, 0.094, 0.153] as const,
  body: [0.22, 0.25, 0.30] as const,
  muted: [0.42, 0.45, 0.50] as const,
  border: [0.82, 0.84, 0.87] as const,
  trackBg: [0.93, 0.94, 0.95] as const,
  softBg: [0.975, 0.978, 0.982] as const,
  white: [1, 1, 1] as const,
  barYa: [0.09, 0.10, 0.13] as const,
  barTidak: [0.45, 0.48, 0.52] as const,
  barBelum: [0.72, 0.75, 0.79] as const,
};

function fmtPct(val: number | null): string {
  if (typeof val !== 'number' || Number.isNaN(val)) return '-';
  return `${val.toLocaleString('id-ID', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}%`;
}

function fmtDate(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(d.getDate())}-${pad(d.getMonth() + 1)}-${d.getFullYear()}`;
}

function encodePdfText(raw: string): string {
  const normalized = String(raw ?? '')
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .replace(/[\u00A0]/g, ' ')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u00B7]/g, '\xB7');

  let out = '';
  for (let i = 0; i < normalized.length; i++) {
    const code = normalized.charCodeAt(i);
    if (code === 0x5c) out += '\\\\';
    else if (code === 0x28) out += '\\(';
    else if (code === 0x29) out += '\\)';
    else if (code >= 0x20 && code <= 0x7e) out += normalized[i];
    else if (code >= 0xa0 && code <= 0xff) out += `\\${code.toString(8).padStart(3, '0')}`;
    else if (code >= 0x20) out += ' ';
  }
  return out;
}

function estimateWidth(text: string, size: number, bold = false): number {
  let u = 0;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if ('ilIjtf.,:;!|\'" '.includes(ch)) u += 0.28;
    else if ('mwMW@%'.includes(ch)) u += 0.84;
    else if (ch >= 'A' && ch <= 'Z') u += 0.67;
    else if (ch >= '0' && ch <= '9') u += 0.56;
    else u += 0.52;
  }
  return u * size * (bold ? 1.05 : 1.0);
}

function wrapText(text: string, maxW: number, size: number, bold = false): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    const cand = cur ? `${cur} ${w}` : w;
    if (estimateWidth(cand, size, bold) <= maxW) {
      cur = cand;
    } else {
      if (cur) lines.push(cur);
      cur = w;
    }
  }
  if (cur) lines.push(cur);
  return lines;
}

export function generatePdfRekapitulasiKeberlanjutan(
  data: RekapKeberlanjutanResponse,
  generatedAt = new Date()
): Buffer {
  const pages: string[][] = [];
  let ops: string[] = [];

  const pdfY = (topY: number) => PAGE_H - topY;
  const fillRgb = (c: Rgb) => `${c[0].toFixed(3)} ${c[1].toFixed(3)} ${c[2].toFixed(3)} rg`;
  const strokeRgb = (c: Rgb) => `${c[0].toFixed(3)} ${c[1].toFixed(3)} ${c[2].toFixed(3)} RG`;

  const rect = (x: number, topY: number, w: number, h: number, fill?: Rgb, stroke?: Rgb, lw = 0.6) => {
    const parts: string[] = [];
    if (fill) parts.push(fillRgb(fill));
    if (stroke) parts.push(`${lw.toFixed(2)} w ${strokeRgb(stroke)}`);
    parts.push(`${x.toFixed(2)} ${pdfY(topY + h).toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re`);
    if (fill && stroke) parts.push('B');
    else if (fill) parts.push('f');
    else if (stroke) parts.push('S');
    ops.push(parts.join(' '));
  };

  const text = (
    str: string,
    x: number,
    baselineY: number,
    opts?: { size?: number; bold?: boolean; color?: Rgb; align?: 'left' | 'right' }
  ) => {
    const size = opts?.size ?? 9;
    const bold = opts?.bold ?? false;
    const color = opts?.color ?? C.ink;
    const drawX =
      opts?.align === 'right' ? x - estimateWidth(str, size, bold) : x;
    ops.push(
      `BT /${bold ? 'F2' : 'F1'} ${size.toFixed(2)} Tf ${fillRgb(color)} 1 0 0 1 ${drawX.toFixed(2)} ${pdfY(baselineY).toFixed(2)} Tm (${encodePdfText(str)}) Tj ET`
    );
  };

  const newPage = () => {
    ops = [];
    pages.push(ops);
    rect(MARGIN_X, 20, CONTENT_W, 1.5, C.ink);
  };

  newPage();
  let y = 38;

  text('REKAPITULASI KEBERLANJUTAN · EVALUASI PASCA PELATIHAN', MARGIN_X, y + 7, {
    size: 7.8,
    bold: true,
    color: C.muted,
  });
  y += 14;
  text('Rekapitulasi keberlanjutan', MARGIN_X, y + 16, {
    size: 16,
    bold: true,
    color: C.ink,
  });
  text(`Disusun ${fmtDate(generatedAt)}`, PAGE_W - MARGIN_X, y + 14, {
    size: 8.2,
    color: C.muted,
    align: 'right',
  });
  y += 24;

  const subLine = `${data.kegiatan.nama} · ${data.scopeLabel}${
    data.viewerRole === 'EVALUATOR' && data.timNames.length > 0
      ? ` (${data.timNames.join(', ')})`
      : ''
  }`;
  for (const line of wrapText(subLine, CONTENT_W, 9, true)) {
    text(line, MARGIN_X, y + 9, { size: 9, bold: true, color: C.body });
    y += 12.5;
  }
  y += 3;

  const introNote =
    'YA = masih berlanjut / tercapai, TIDAK = tidak berlanjut / tidak tercapai. Data yang belum dikonfirmasi dipisahkan. Rerata persentase hanya memakai nilai terisi pada jawaban YA. Jawaban draf ikut rekap dan masih bersifat sementara.';
  for (const line of wrapText(introNote, CONTENT_W, 8, false)) {
    text(line, MARGIN_X, y + 8, { size: 8, color: C.muted });
    y += 11;
  }
  y += 10;

  const cardH = 122;
  const cardGap = 10;
  const maxPageY = PAGE_H - 44;

  for (const item of data.items) {
    if (y + cardH > maxPageY) {
      newPage();
      y = 36;
    }

    rect(MARGIN_X, y, CONTENT_W, cardH, C.white, C.border, 0.6);
    const ix = MARGIN_X + 12;
    const iw = CONTENT_W - 24;

    text(`${item.no}. ${item.judul}`, ix, y + 17, {
      size: 10.2,
      bold: true,
      color: C.ink,
    });
    text(`Bobot ${item.bobot}%`, MARGIN_X + CONTENT_W - 12, y + 17, {
      size: 8,
      color: C.muted,
      align: 'right',
    });

    const totalDenom = Math.max(1, item.totalPeserta);
    const bars: Array<{ label: string; count: number; color: Rgb }> = [
      { label: `YA: ${item.ya} orang`, count: item.ya, color: C.barYa },
      { label: `TIDAK: ${item.tidak} orang`, count: item.tidak, color: C.barTidak },
      {
        label: `Belum dikonfirmasi: ${item.belumDikonfirmasi} orang`,
        count: item.belumDikonfirmasi,
        color: C.barBelum,
      },
    ];

    let by = y + 26;
    for (const bar of bars) {
      text(bar.label, ix, by + 7.5, { size: 8, bold: bar.count > 0, color: C.body });
      by += 10;
      rect(ix, by, iw, 6.5, C.trackBg);
      const barW = bar.count > 0 ? Math.max(3, (bar.count / totalDenom) * iw) : 0;
      if (barW > 0) {
        rect(ix, by, barW, 6.5, bar.color);
      }
      by += 10.5;
    }

    const avgLine = `Rerata persentase jawaban YA: ${fmtPct(item.rerataPersentaseYa)} (${item.yaDenganPersentase} dari ${item.ya} jawaban YA memiliki persentase). Total ${item.totalPeserta} peserta; ${item.jumlahDraf} jawaban masih draf.`;
    text(avgLine, ix, y + 98, { size: 7.9, color: C.body });

    const sebaranLine = `Sebaran persentase jawaban YA: 0-25% Kurang: ${item.sebaranYa.kurang} org · >25-50% Cukup: ${item.sebaranYa.cukup} org · >50-75% Baik: ${item.sebaranYa.baik} org · >75-100% Sangat Baik: ${item.sebaranYa.sangatBaik} org`;
    text(sebaranLine, ix, y + 112, { size: 7.8, bold: true, color: C.ink });

    y += cardH + cardGap;
  }

  // Footers
  const totalPages = pages.length;
  for (let i = 0; i < totalPages; i++) {
    ops = pages[i];
    rect(MARGIN_X, PAGE_H - 30, CONTENT_W, 0.5, C.border);
    text(
      'Nilai kosong: belum dinilai. Nilai 0: nilai sah yang ikut dihitung.',
      MARGIN_X,
      PAGE_H - 18,
      { size: 7.5, color: C.muted }
    );
    text(`Halaman ${i + 1} dari ${totalPages}`, PAGE_W - MARGIN_X, PAGE_H - 18, {
      size: 7.5,
      color: C.muted,
      align: 'right',
    });
  }

  // Assemble PDF 1.4
  const objects: string[] = [];
  const pageObjIds = pages.map((_, i) => 6 + i * 2);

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

  for (let i = 0; i < pages.length; i++) {
    const contentId = 5 + i * 2;
    const pageId = 6 + i * 2;
    const stream = pages[i].join('\n');
    const len = Buffer.byteLength(stream, 'latin1');
    objects.push(`${contentId} 0 obj\n<< /Length ${len} >>\nstream\n${stream}\nendstream\nendobj\n`);
    objects.push(
      `${pageId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_W.toFixed(2)} ${PAGE_H.toFixed(2)}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${contentId} 0 R >>\nendobj\n`
    );
  }

  const chunks: Buffer[] = [Buffer.from('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n', 'latin1')];
  const offsets: number[] = [0];
  let cursor = chunks[0].length;

  for (const obj of objects) {
    offsets.push(cursor);
    const buf = Buffer.from(obj, 'latin1');
    chunks.push(buf);
    cursor += buf.length;
  }

  const xrefStart = cursor;
  const xref: string[] = [`xref\n0 ${objects.length + 1}\n`, '0000000000 65535 f \n'];
  for (let i = 1; i < offsets.length; i++) {
    xref.push(`${String(offsets[i]).padStart(10, '0')} 00000 n \n`);
  }
  xref.push(
    `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`
  );
  chunks.push(Buffer.from(xref.join(''), 'latin1'));
  return Buffer.concat(chunks);
}
