/**
 * lib/pptx-ekspose.ts
 * Generator file PowerPoint (.pptx) resmi untuk 6 slide Ekspose BPSDM Provinsi Jawa Barat
 * (Slide 5-9 grafik horizontal + kotak Pembahasan, dan Slide 10 Kesimpulan & Rekomendasi).
 */

import { readFile } from 'node:fs/promises';
import path from 'node:path';
import PptxGenJS from 'pptxgenjs';
import type { PembahasanItem, RekapGrafikData } from './ai';
import type { KonfirmasiWawancaraMap } from './pembahasan-server';
import {
  buildKonfirmasiNarasi,
  EKSPOSE_CATEGORIES,
  EKSPOSE_COLORS,
  EKSPOSE_GRAFIK_SLIDES,
  extractKesimpulanContent,
  isKonfirmasiNarasiStillFresh,
  parseBoldSegments,
} from './ekspose-config';
import { EKSPOSE_SLIDE_KRITERIA_MAP } from './wawancara-kriteria';

export interface EksposePptxInput {
  kegiatanNama?: string;
  rekapMap: Record<'grafik1' | 'grafik2' | 'grafik3' | 'grafik4' | 'grafik5', RekapGrafikData>;
  pembahasanMap: Record<string, PembahasanItem>;
  konfirmasiMap?: KonfirmasiWawancaraMap;
}

const SLIDE_W = 13.333; // 16:9 widescreen (inches)
const LOGO_RATIO = 340 / 79; // Dimensi intrinsik public/logo-jabar.png
const FONT_FAMILY = 'Calibri';

async function loadLogoDataUri(): Promise<string | null> {
  try {
    const logoPath = path.join(process.cwd(), 'public', 'logo-jabar.png');
    const buf = await readFile(logoPath);
    return `data:image/png;base64,${buf.toString('base64')}`;
  } catch {
    return null;
  }
}

function addSlideHeader(
  slide: PptxGenJS.Slide,
  title: string,
  logoDataUri: string | null
) {
  // Judul utama diposisikan simetris namun aman dari area logo kanan atas
  slide.addText(title, {
    x: 2.35,
    y: 0.22,
    w: 7.95,
    h: 0.92,
    fontFace: FONT_FAMILY,
    fontSize: 20,
    bold: true,
    color: '000000',
    align: 'center',
    valign: 'middle',
    margin: 0,
  });

  if (logoDataUri) {
    const logoH = 0.56;
    const logoW = Number((logoH * LOGO_RATIO).toFixed(3));
    slide.addImage({
      data: logoDataUri,
      x: SLIDE_W - logoW - 0.38,
      y: 0.22,
      w: logoW,
      h: logoH,
    });
  }
}

function computeFitTypography(
  items: string[],
  boxW: number,
  boxH: number,
  maxCharsNormal = 620,
  maxCharsCompact = 880
) {
  const tiers = [
    { fontSize: 12.5, paraSpaceAfter: 8, lineSpacingMultiple: 1.15 },
    { fontSize: 11.5, paraSpaceAfter: 6, lineSpacingMultiple: 1.13 },
    { fontSize: 10.5, paraSpaceAfter: 5, lineSpacingMultiple: 1.11 },
    { fontSize: 9.5, paraSpaceAfter: 4, lineSpacingMultiple: 1.09 },
    { fontSize: 8.8, paraSpaceAfter: 3, lineSpacingMultiple: 1.07 },
  ];

  const totalChars = items.reduce((sum, line) => sum + line.length, 0);
  const usableW = Math.max(1.5, boxW - 0.36);

  for (const tier of tiers) {
    if (tier.fontSize === 12.5 && totalChars > maxCharsNormal) continue;
    if (tier.fontSize === 11.5 && totalChars > maxCharsCompact) continue;

    // Perkiraan konservatif lebar huruf rata-rata Calibri (~0.52 * pt) agar tidak pernah meluber ke kotak konfirmasi
    const charsPerLine = Math.max(18, Math.floor((usableW * 72) / (tier.fontSize * 0.52)));
    let totalLines = 0;
    for (const rawItem of items) {
      const subLines = rawItem.split(/\r?\n/);
      for (const sub of subLines) {
        totalLines += Math.max(1, Math.ceil(sub.trim().length / charsPerLine));
      }
    }

    const lineH = (tier.fontSize * tier.lineSpacingMultiple) / 72;
    const paraGap = (items.length * tier.paraSpaceAfter) / 72;
    const estimatedH = totalLines * lineH + paraGap + 0.16;
    if (estimatedH <= boxH) {
      return tier;
    }
  }

  return tiers[tiers.length - 1];
}

function buildListTextProps(
  items: string[],
  bulletMode: 'bullet' | 'number',
  baseOpts: { fontSize: number; color: string; paraSpaceAfter: number }
): PptxGenJS.TextProps[] {
  const runs: PptxGenJS.TextProps[] = [];
  const bulletConfig =
    bulletMode === 'number'
      ? ({ type: 'number', numberType: 'arabicPeriod', indent: 18 } as const)
      : ({ type: 'bullet', indent: 15 } as const);

  items.forEach((rawItem, itemIdx) => {
    const segments = parseBoldSegments(rawItem);
    const isLastItem = itemIdx === items.length - 1;
    const safeSegments = segments.length > 0 ? segments : [{ text: rawItem, bold: false }];

    safeSegments.forEach((seg, segIdx) => {
      const isFirstSeg = segIdx === 0;
      const isLastSeg = segIdx === safeSegments.length - 1;
      const options: PptxGenJS.TextPropsOptions = {
        fontFace: FONT_FAMILY,
        fontSize: baseOpts.fontSize,
        color: baseOpts.color,
        bold: seg.bold,
        paraSpaceAfter: baseOpts.paraSpaceAfter,
      };
      if (isFirstSeg) {
        options.bullet = bulletConfig;
      }
      if (isLastSeg && !isLastItem) {
        options.breakLine = true;
      }
      runs.push({ text: seg.text, options });
    });
  });

  return runs;
}

function buildKonfirmasiLines(
  konfirmasiMap: KonfirmasiWawancaraMap | undefined,
  slideKey: keyof typeof EKSPOSE_SLIDE_KRITERIA_MAP,
  aiCatatanKonfirmasi?: string | null
): string[] {
  if (isKonfirmasiNarasiStillFresh(aiCatatanKonfirmasi, konfirmasiMap, slideKey)) {
    return [String(aiCatatanKonfirmasi).trim()];
  }
  return buildKonfirmasiNarasi(konfirmasiMap, slideKey);
}

function addStyledNarrativePanel(
  slide: PptxGenJS.Slide,
  opts: {
    x: number;
    y: number;
    w: number;
    h: number;
    fillHex: string;
    heading: string;
    items: string[];
    bulletMode: 'bullet' | 'number';
    emptyFallback?: string;
    denseThreshold?: [number, number];
    konfirmasiLines?: string[];
  }
) {
  slide.addShape('rect', {
    x: opts.x,
    y: opts.y,
    w: opts.w,
    h: opts.h,
    fill: { color: opts.fillHex },
    line: { color: opts.fillHex, width: 0 },
  });

  // Heading tergaris bawah sesuai template resmi
  slide.addText(opts.heading, {
    x: opts.x + 0.25,
    y: opts.y + 0.16,
    w: opts.w - 0.5,
    h: 0.42,
    fontFace: FONT_FAMILY,
    fontSize: 16,
    bold: false,
    underline: { style: 'sng' },
    color: '000000',
    align: 'center',
    valign: 'middle',
    margin: 0,
  });

  const bodyX = opts.x + 0.24;
  const bodyY = opts.y + 0.64;
  const bodyW = opts.w - 0.48;
  const totalBodyH = opts.h - 0.80;
  const konfLines = opts.konfirmasiLines || [];
  const totalKonfChars = konfLines.reduce((sum, line) => sum + line.length, 0);
  const noteH =
    konfLines.length === 0
      ? 0
      : totalKonfChars > 260
        ? 1.28
        : totalKonfChars > 150
          ? 0.98
          : 0.78;
  const bodyH = konfLines.length > 0 ? Math.max(2.1, totalBodyH - noteH - 0.14) : totalBodyH;

  if (opts.items.length === 0) {
    slide.addText(opts.emptyFallback || 'Belum ada catatan pembahasan.', {
      x: bodyX,
      y: bodyY + 0.25,
      w: bodyW,
      h: Math.max(1.2, bodyH - 0.4),
      fontFace: FONT_FAMILY,
      fontSize: 12,
      italic: true,
      color: '475569',
      align: 'center',
      valign: 'top',
    });
  } else {
    const [tNormal, tCompact] = opts.denseThreshold ?? [620, 880];
    const effectiveThresholds =
      konfLines.length > 0
        ? [Math.round(tNormal * 0.78), Math.round(tCompact * 0.78)]
        : [tNormal, tCompact];
    const { fontSize, paraSpaceAfter, lineSpacingMultiple } = computeFitTypography(
      opts.items,
      bodyW,
      bodyH,
      effectiveThresholds[0],
      effectiveThresholds[1]
    );
    const textProps = buildListTextProps(opts.items, opts.bulletMode, {
      fontSize,
      color: '1E293B',
      paraSpaceAfter,
    });

    slide.addText(textProps, {
      x: bodyX,
      y: bodyY,
      w: bodyW,
      h: bodyH,
      align: 'left',
      valign: 'top',
      fit: 'shrink',
      lineSpacingMultiple,
      margin: [2, 6, 4, 6],
    });
  }

  if (konfLines.length > 0) {
    const noteY = bodyY + bodyH + 0.12;
    slide.addShape('rect', {
      x: bodyX,
      y: noteY,
      w: bodyW,
      h: noteH,
      fill: { color: 'FFFFFF' },
      line: { color: 'CBD5E1', width: 0.75 },
    });

    const noteRuns: PptxGenJS.TextProps[] = [
      {
        text: 'Catatan Konfirmasi Wawancara (Sesuai Data):',
        options: {
          fontFace: FONT_FAMILY,
          fontSize: 9.5,
          bold: true,
          color: '0F172A',
          breakLine: true,
          paraSpaceAfter: 3,
        },
      },
    ];

    const lineFontSize = totalKonfChars > 260 ? 8.5 : 9.2;
    konfLines.forEach((line, idx) => {
      noteRuns.push({
        text: line,
        options: {
          fontFace: FONT_FAMILY,
          fontSize: lineFontSize,
          bold: false,
          color: '1E293B',
          breakLine: idx < konfLines.length - 1,
          paraSpaceAfter: 3,
        },
      });
    });

    slide.addText(noteRuns, {
      x: bodyX + 0.08,
      y: noteY + 0.05,
      w: bodyW - 0.16,
      h: noteH - 0.1,
      align: 'left',
      valign: 'top',
      lineSpacingMultiple: 1.12,
      margin: [2, 4, 2, 4],
    });
  }
}

function addHorizontalEksposeChart(
  pres: PptxGenJS,
  slide: PptxGenJS.Slide,
  subtitle: string,
  labelOrange: string,
  labelBlue: string,
  rekap: RekapGrafikData
) {
  slide.addText(subtitle, {
    x: 0.48,
    y: 1.32,
    w: 7.36,
    h: 0.46,
    fontFace: FONT_FAMILY,
    fontSize: 15,
    color: EKSPOSE_COLORS.subtitleHex,
    align: 'center',
    valign: 'middle',
    margin: 0,
  });

  const categories = [...EKSPOSE_CATEGORIES]; // ['76-100', '51-75', '26-50', '1-25', '0']
  const valuesOrange = [...rekap.dataB].reverse();
  const valuesBlue = [...rekap.dataA].reverse();
  const maxVal = Math.max(...valuesOrange, ...valuesBlue, 10);

  const chartSeries = [
    {
      name: labelOrange,
      labels: categories,
      values: valuesOrange,
    },
    {
      name: labelBlue,
      labels: categories,
      values: valuesBlue,
    },
  ];

  // catAxisOrientation='maxMin' menjaga kategori '76-100' di puncak dan batang Orange di atas Blue
  const chartOpts: PptxGenJS.IChartOpts = {
    x: 0.42,
    y: 1.80,
    w: 7.42,
    h: 4.10,
    barDir: 'bar',
    barGrouping: 'clustered',
    barGapWidthPct: 85,
    barOverlapPct: 0,
    chartColors: [EKSPOSE_COLORS.orangeHex, EKSPOSE_COLORS.blueHex],
    catAxisOrientation: 'maxMin' as unknown as 'minMax',
    catAxisLabelColor: EKSPOSE_COLORS.axisTextHex,
    catAxisLabelFontFace: FONT_FAMILY,
    catAxisLabelFontSize: 12,
    catAxisLineShow: true,
    catAxisLineColor: 'D9D9D9',
    catAxisLineSize: 1,
    catAxisMajorTickMark: 'none',
    catGridLine: { style: 'none' },
    valAxisHidden: true,
    valAxisMinVal: 0,
    valAxisMaxVal: Math.max(maxVal + 4, 22),
    valGridLine: { style: 'none' },
    showValue: true,
    dataLabelPosition: 'outEnd',
    dataLabelColor: EKSPOSE_COLORS.dataLabelHex,
    dataLabelFontFace: FONT_FAMILY,
    dataLabelFontSize: 11,
    showLegend: true,
    legendPos: 'b',
    legendFontFace: FONT_FAMILY,
    legendFontSize: 11.5,
    legendColor: EKSPOSE_COLORS.axisTextHex,
    showTitle: false,
  };

  slide.addChart(pres.ChartType.bar, chartSeries, chartOpts);

  // Tabel ringkasan frekuensi per rentang tepat di bawah grafik (selaras dengan preview web & fullscreen)
  const borderStyle = { pt: 0.75, color: 'CBD5E1' };
  const headerCellOpts: PptxGenJS.TableCellProps = {
    fill: { color: 'F1F5F9' },
    color: '0F172A',
    bold: true,
    fontFace: FONT_FAMILY,
    fontSize: 9.5,
    valign: 'middle',
    border: borderStyle,
  };
  const bodyNumOpts: PptxGenJS.TableCellProps = {
    fill: { color: 'FFFFFF' },
    color: '1E293B',
    fontFace: FONT_FAMILY,
    fontSize: 9.5,
    align: 'center',
    valign: 'middle',
    border: borderStyle,
  };
  const totalCellOpts: PptxGenJS.TableCellProps = {
    fill: { color: 'F8FAFC' },
    color: '0F172A',
    bold: true,
    fontFace: FONT_FAMILY,
    fontSize: 9.5,
    align: 'center',
    valign: 'middle',
    border: borderStyle,
  };

  const tableRows: PptxGenJS.TableRow[] = [
    [
      { text: 'Sumber (Nilai 0–100)', options: { ...headerCellOpts, align: 'left' } },
      ...categories.map((kat) => ({
        text: kat,
        options: { ...headerCellOpts, align: 'center' as const },
      })),
      {
        text: 'Total (peserta)',
        options: { ...headerCellOpts, fill: { color: 'E2E8F0' }, align: 'center' as const },
      },
    ],
    [
      {
        text: [
          { text: '■ ', options: { color: EKSPOSE_COLORS.orangeHex, bold: true } },
          { text: rekap.labelB || labelOrange, options: { color: '1E293B', bold: true } },
        ],
        options: { ...bodyNumOpts, align: 'left' },
      },
      ...valuesOrange.map((v) => ({ text: String(v), options: bodyNumOpts })),
      { text: String(rekap.totalB ?? valuesOrange.reduce((a, b) => a + b, 0)), options: totalCellOpts },
    ],
    [
      {
        text: [
          { text: '■ ', options: { color: EKSPOSE_COLORS.blueHex, bold: true } },
          { text: rekap.labelA || labelBlue, options: { color: '1E293B', bold: true } },
        ],
        options: { ...bodyNumOpts, align: 'left' },
      },
      ...valuesBlue.map((v) => ({ text: String(v), options: bodyNumOpts })),
      { text: String(rekap.totalA ?? valuesBlue.reduce((a, b) => a + b, 0)), options: totalCellOpts },
    ],
  ];

  slide.addTable(tableRows, {
    x: 0.48,
    y: 5.98,
    w: 7.36,
    colW: [2.76, 0.72, 0.72, 0.72, 0.66, 0.56, 1.22],
    rowH: [0.36, 0.38, 0.38],
    margin: [2, 4, 2, 4],
  });
}

/**
 * Menghasilkan file presentasi PowerPoint (.pptx) berisi 6 slide resmi Ekspose.
 */
export async function generateEksposePptxBuffer(input: EksposePptxInput): Promise<Buffer> {
  const pres = new PptxGenJS();
  pres.layout = 'LAYOUT_WIDE';
  pres.title = input.kegiatanNama
    ? `Ekspose - ${input.kegiatanNama}`
    : 'Ekspose Evaluasi Pasca Pelatihan';
  pres.subject = 'Hasil Evaluasi Pasca Pelatihan BPSDM Provinsi Jawa Barat';
  pres.company = 'BPSDM Provinsi Jawa Barat';
  pres.author = 'Sistem Evaluasi Pasca Pelatihan';

  const logoDataUri = await loadLogoDataUri();

  // Slide 1 - 5: Grafik Batang Horizontal + Kotak Pembahasan Biru Muda (#D9E1F2)
  for (const meta of EKSPOSE_GRAFIK_SLIDES) {
    const slide = pres.addSlide();
    slide.background = { color: 'FFFFFF' };

    addSlideHeader(slide, meta.slideTitle, logoDataUri);

    const rekap = input.rekapMap[meta.key];
    addHorizontalEksposeChart(
      pres,
      slide,
      meta.subtitle,
      meta.labelOrange,
      meta.labelBlue,
      rekap
    );

    const pItem = input.pembahasanMap[meta.key];
    const bulletItems = [pItem?.poin1, pItem?.poin2, pItem?.poin3, pItem?.poin4]
      .map((p) => (typeof p === 'string' ? p.trim() : ''))
      .filter(Boolean);

    addStyledNarrativePanel(slide, {
      x: 8.15,
      y: 1.32,
      w: 4.78,
      h: 5.82,
      fillHex: EKSPOSE_COLORS.pembahasanBgHex,
      heading: 'Pembahasan',
      items: bulletItems,
      bulletMode: 'bullet',
      emptyFallback: 'Pembahasan untuk slide ini belum tersedia.',
      denseThreshold: [600, 860],
      konfirmasiLines: buildKonfirmasiLines(
        input.konfirmasiMap,
        meta.key,
        pItem?.catatanKonfirmasi
      ),
    });
  }

  // Slide 6 (Slide 10): Kesimpulan dan Rekomendasi
  const closingSlide = pres.addSlide();
  closingSlide.background = { color: 'FFFFFF' };
  addSlideHeader(closingSlide, 'Kesimpulan dan Rekomendasi', logoDataUri);

  const kesimpulanItem = input.pembahasanMap.kesimpulan;
  const { pembahasanList, rekomendasiList } = extractKesimpulanContent(kesimpulanItem);

  addStyledNarrativePanel(closingSlide, {
    x: 0.56,
    y: 1.32,
    w: 5.92,
    h: 5.82,
    fillHex: EKSPOSE_COLORS.kesimpulanBgHex,
    heading: 'Pembahasan',
    items: pembahasanList,
    bulletMode: 'bullet',
    emptyFallback: 'Pembahasan kesimpulan belum dibuat.',
    denseThreshold: [740, 1020],
    konfirmasiLines: buildKonfirmasiLines(
      input.konfirmasiMap,
      'kesimpulan',
      kesimpulanItem?.catatanKonfirmasi
    ),
  });

  addStyledNarrativePanel(closingSlide, {
    x: 6.85,
    y: 1.32,
    w: 5.92,
    h: 5.82,
    fillHex: EKSPOSE_COLORS.rekomendasiBgHex,
    heading: 'Rekomendasi',
    items: rekomendasiList,
    bulletMode: 'number',
    emptyFallback:
      'Rekomendasi belum dibuat. Gunakan Buat Semua dengan AI atau sunting manual di halaman Ekspose.',
    denseThreshold: [740, 1020],
  });

  const output = await pres.write({ outputType: 'nodebuffer' });
  if (Buffer.isBuffer(output)) {
    return output;
  }
  if (output instanceof Uint8Array) {
    return Buffer.from(output);
  }
  if (output instanceof ArrayBuffer) {
    return Buffer.from(output);
  }
  return Buffer.from(output as string, 'binary');
}
