'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { BarChartIcon, CheckCircledIcon, Cross2Icon } from '@radix-ui/react-icons';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';

interface ChartBarItem {
  label: string;
  fullName: string;
  value: number;
  validCount: number;
  barClass: string;
}

interface ChartColumnData {
  num: string;
  title: string;
  subtitle: string;
  numClass: string;
  swatchClass: string;
  bars: ChartBarItem[];
  legend: string;
}

interface ChartEksposeOverviewProps {
  peserta?: any[];
  eksposeHref?: string;
}

const TARGET_OPTIMAL = 76;

function hitungStatKolom(
  peserta: any[],
  field: string,
  pengali = 1
): { avg: number; count: number } {
  const valid = peserta
    .map((p) => p?.[field])
    .filter((v): v is number => typeof v === 'number' && !isNaN(v));
  if (valid.length === 0) return { avg: 0, count: 0 };
  const avg = (valid.reduce((acc, v) => acc + v, 0) / valid.length) * pengali;
  return { avg, count: valid.length };
}

function getKategoriLabel(val: number): string {
  if (val >= 76) return 'Optimal (76–100)';
  if (val >= 51) return 'Baik (51–75)';
  if (val > 0) return 'Perlu Ditingkatkan (< 51)';
  return 'Belum ada data';
}

export default function ChartEksposeOverview({
  peserta = [],
  eksposeHref = '/ekspose',
}: ChartEksposeOverviewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [enteredViewport, setEnteredViewport] = useState(false);
  const [showTargetLine, setShowTargetLine] = useState(true);
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);
  const [pinnedKey, setPinnedKey] = useState<string | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setEnteredViewport(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setEnteredViewport(true);
          observer.disconnect();
        }
      },
      { threshold: 0.15 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const totalPeserta = peserta.length;

  const p1 = hitungStatKolom(peserta, 's_panjang', 25);
  const p2 = hitungStatKolom(peserta, 's_tujuan', 25);
  const p3 = hitungStatKolom(peserta, 's_manfaat', 25);
  const k1 = hitungStatKolom(peserta, 'w_menengah');
  const k2 = hitungStatKolom(peserta, 'w_panjang');
  const k3 = hitungStatKolom(peserta, 'w_tujuan');
  const k4 = hitungStatKolom(peserta, 'w_manfaat');
  const k5 = hitungStatKolom(peserta, 'w_komunikasi');

  const columns: ChartColumnData[] = [
    {
      num: '01',
      title: 'Survei alumni',
      subtitle: 'Hasil Aksi Perubahan',
      numClass: 'text-[#1D4ED8]',
      swatchClass: 'bg-[#1D4ED8]',
      bars: [
        {
          label: 'P1',
          fullName: 'Survei: Target Jangka Panjang',
          value: p1.avg,
          validCount: p1.count,
          barClass: 'bg-[#1D4ED8]',
        },
        {
          label: 'P2',
          fullName: 'Survei: Pencapaian Tujuan',
          value: p2.avg,
          validCount: p2.count,
          barClass: 'bg-[#2563EB]',
        },
        {
          label: 'P3',
          fullName: 'Survei: Manfaat Aksi Perubahan',
          value: p3.avg,
          validCount: p3.count,
          barClass: 'bg-[#0369A1]',
        },
      ],
      legend: 'P1 = Jangka Panjang, P2 = Tujuan, P3 = Manfaat',
    },
    {
      num: '02',
      title: 'Wawancara',
      subtitle: 'Target Menengah & Panjang',
      numClass: 'text-[#087443]',
      swatchClass: 'bg-[#087443]',
      bars: [
        {
          label: 'K1',
          fullName: 'Wawancara: Target Jangka Menengah',
          value: k1.avg,
          validCount: k1.count,
          barClass: 'bg-[#087443]',
        },
        {
          label: 'K2',
          fullName: 'Wawancara: Target Jangka Panjang',
          value: k2.avg,
          validCount: k2.count,
          barClass: 'bg-[#16805C]',
        },
      ],
      legend: 'K1 = Jangka Menengah, K2 = Jangka Panjang',
    },
    {
      num: '03',
      title: 'Wawancara',
      subtitle: 'Pencapaian Seluruh Tujuan',
      numClass: 'text-[#047857]',
      swatchClass: 'bg-[#047857]',
      bars: [
        {
          label: 'K3',
          fullName: 'Wawancara: Pencapaian Seluruh Tujuan',
          value: k3.avg,
          validCount: k3.count,
          barClass: 'bg-[#047857]',
        },
      ],
      legend: 'K3 = Seluruh Tujuan',
    },
    {
      num: '04',
      title: 'Wawancara',
      subtitle: 'Manfaat Aksi Perubahan',
      numClass: 'text-[#0F766E]',
      swatchClass: 'bg-[#0F766E]',
      bars: [
        {
          label: 'K4',
          fullName: 'Wawancara: Manfaat Aksi Perubahan',
          value: k4.avg,
          validCount: k4.count,
          barClass: 'bg-[#0F766E]',
        },
      ],
      legend: 'K4 = Manfaat Aksi',
    },
    {
      num: '05',
      title: 'Wawancara',
      subtitle: 'Teknik Komunikasi',
      numClass: 'text-[#0E7490]',
      swatchClass: 'bg-[#0E7490]',
      bars: [
        {
          label: 'K5',
          fullName: 'Wawancara: Teknik Komunikasi',
          value: k5.avg,
          validCount: k5.count,
          barClass: 'bg-[#0E7490]',
        },
      ],
      legend: 'K5 = Teknik Komunikasi',
    },
  ];

  const activeKey = pinnedKey ?? hoveredKey;
  const activeDetail = (() => {
    if (!activeKey) return null;
    for (const col of columns) {
      for (const bar of col.bars) {
        if (`${col.num}-${bar.label}` === activeKey) {
          return { col, bar };
        }
      }
    }
    return null;
  })();

  let runningBarIndex = 0;

  return (
    <div
      ref={containerRef}
      className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-[0_1px_2px_rgba(9,9,11,0.04)] sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200 pb-4">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-emerald-200 bg-emerald-50 text-[#087443]">
            <BarChartIcon className="h-4 w-4" aria-hidden="true" />
          </span>
          <h2 className="text-sm font-bold text-zinc-950">
            Ringkasan grafik untuk Ekspose (presentasi hasil evaluasi)
          </h2>
          <span className="rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-[#0E5A43]">
            Skor 0–100 (poin)
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            aria-pressed={showTargetLine}
            onClick={() => setShowTargetLine((prev) => !prev)}
            className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087443] sm:min-h-[36px] ${
              showTargetLine
                ? 'border-[#087443] bg-emerald-50 text-[#0E5A43]'
                : 'border-zinc-400 bg-white text-zinc-800 hover:bg-zinc-50'
            }`}
          >
            <CheckCircledIcon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Garis Target Optimal (76)</span>
          </button>

          <Link
            href={eksposeHref}
            className="inline-flex min-h-[44px] items-center rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-[#087443] transition hover:border-emerald-300 hover:bg-emerald-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087443] sm:min-h-[36px]"
          >
            Lihat Semua Slide Ekspose
          </Link>
        </div>
      </div>

      {/* Bilah Fokus Interaktif Indikator */}
      <div className="mt-3 flex min-h-[34px] flex-wrap items-center justify-between gap-2 rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2 text-xs">
        {activeDetail ? (
          <>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded bg-[#126E55] px-1.5 py-0.5 font-mono text-[11px] font-bold text-white">
                {activeDetail.bar.label}
              </span>
              <span className="font-semibold text-zinc-950">{activeDetail.bar.fullName}</span>
              <span className="font-mono font-bold text-[#087443] tabular-nums">
                {activeDetail.bar.value.toFixed(2)} poin
              </span>
              <span className="text-zinc-600 tabular-nums">
                ({activeDetail.bar.validCount}/{totalPeserta} peserta valid ·{' '}
                {getKategoriLabel(activeDetail.bar.value)})
              </span>
              {showTargetLine && activeDetail.bar.validCount > 0 && (
                <span
                  className={`rounded border px-1.5 py-0.5 font-mono text-[10.5px] font-semibold tabular-nums ${
                    activeDetail.bar.value >= TARGET_OPTIMAL
                      ? 'border-emerald-200 bg-emerald-50 text-[#0E5A43]'
                      : 'border-amber-200 bg-amber-50 text-amber-900'
                  }`}
                >
                  {activeDetail.bar.value >= TARGET_OPTIMAL
                    ? `+${(activeDetail.bar.value - TARGET_OPTIMAL).toFixed(1)} vs target 76`
                    : `${(activeDetail.bar.value - TARGET_OPTIMAL).toFixed(1)} menuju target 76`}
                </span>
              )}
            </div>
            {pinnedKey && (
              <button
                type="button"
                onClick={() => setPinnedKey(null)}
                aria-label="Lepas sorotan indikator"
                className="inline-flex min-h-[28px] items-center gap-1 rounded-md border border-zinc-300 bg-white px-2 py-0.5 text-[11px] font-medium text-zinc-700 hover:bg-zinc-100"
              >
                <Cross2Icon className="h-3 w-3" aria-hidden="true" />
                <span>Reset</span>
              </button>
            )}
          </>
        ) : (
          <p className="text-zinc-600">
            Arahkan kursor, tekan Tab, atau klik salah satu batang grafik untuk melihat rincian
            skor indikator dan cakupan peserta.
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 gap-3 pt-4 md:grid-cols-3 lg:grid-cols-5">
        {columns.map((col, idx) => {
          const isColActive =
            activeDetail !== null && activeDetail.col.num === col.num;
          const isAnyActive = activeDetail !== null;

          return (
            <div
              key={col.num}
              className={`flex flex-col justify-between rounded-xl border p-3 transition-colors ${
                isColActive
                  ? 'border-emerald-300 bg-emerald-50/45'
                  : 'border-zinc-200/80 bg-white'
              }`}
            >
              <div className="mb-3 flex items-baseline gap-2">
                <span className={`font-mono text-xs font-bold tabular-nums ${col.numClass}`}>
                  {col.num}
                </span>
                <div>
                  <p className="text-xs font-semibold leading-tight text-zinc-950">{col.title}</p>
                  <p className="text-[11px] font-normal leading-tight text-zinc-600">{col.subtitle}</p>
                </div>
              </div>

              <div className="pb-1 pt-6">
                <div className="relative h-40">
                  <div className="pointer-events-none absolute inset-0 text-[10px] font-normal text-zinc-600">
                    {[100, 80, 60, 40, 20, 0].map((tick) => (
                      <div
                        key={tick}
                        style={{ bottom: `${tick}%` }}
                        className="absolute inset-x-0 flex h-0 items-center"
                      >
                        <span className="w-5 shrink-0 text-right font-mono leading-none tabular-nums">
                          {tick}
                        </span>
                        <div className="ml-1.5 h-px flex-1 bg-slate-200" />
                      </div>
                    ))}

                    {showTargetLine && (
                      <div
                        aria-hidden="true"
                        style={{ bottom: `${TARGET_OPTIMAL}%` }}
                        className="absolute inset-x-0 z-[5] ml-6 border-t-[1.5px] border-dashed border-[#087443]"
                      />
                    )}
                  </div>

                  <div className="relative z-10 ml-7 flex h-full items-end justify-center gap-3">
                    {col.bars.map((bar) => {
                      const barHeightPercent = Math.min(Math.max(bar.value, 0), 100);
                      const barKey = `${col.num}-${bar.label}`;
                      const isBarActive = activeKey === barKey;
                      const delayMs = runningBarIndex++ * 40;
                      const deltaTarget = bar.value - TARGET_OPTIMAL;

                      return (
                        <Tooltip key={bar.label}>
                          <TooltipTrigger asChild>
                            <button
                              type="button"
                              aria-pressed={pinnedKey === barKey}
                              aria-label={`${bar.fullName}: ${bar.value.toFixed(1)} poin dari ${bar.validCount} peserta valid`}
                              onMouseEnter={() => setHoveredKey(barKey)}
                              onMouseLeave={() =>
                                setHoveredKey((curr) => (curr === barKey ? null : curr))
                              }
                              onFocus={() => setHoveredKey(barKey)}
                              onBlur={() =>
                                setHoveredKey((curr) => (curr === barKey ? null : curr))
                              }
                              onClick={() =>
                                setPinnedKey((curr) => (curr === barKey ? null : barKey))
                              }
                              className="group flex h-full min-w-[28px] max-w-[40px] flex-1 flex-col items-center justify-end rounded-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087443]"
                            >
                              <div
                                data-animate={enteredViewport ? 'true' : undefined}
                                style={{
                                  height: `${barHeightPercent}%`,
                                  animationDelay: `${delayMs}ms`,
                                }}
                                className={`chart-bar-y relative w-full rounded-t-md ${bar.barClass} transition-[opacity,transform,box-shadow] duration-150 ${
                                  isBarActive
                                    ? 'opacity-100 ring-2 ring-[#087443] ring-offset-1'
                                    : isAnyActive
                                      ? 'opacity-55 group-hover:opacity-95'
                                      : 'opacity-100 group-hover:brightness-110'
                                }`}
                              >
                                <span className="absolute bottom-full left-1/2 mb-1 -translate-x-1/2 whitespace-nowrap font-mono text-[10px] font-semibold leading-none text-zinc-950 tabular-nums">
                                  {bar.value.toFixed(1)}
                                </span>
                              </div>
                            </button>
                          </TooltipTrigger>
                          <TooltipContent>
                            <p className="font-semibold">{bar.fullName}</p>
                            <p className="mt-0.5 font-mono text-[10px]">
                              Rata-rata: {bar.value.toFixed(2)} poin · {bar.validCount}/
                              {totalPeserta} peserta
                            </p>
                            <p className="mt-0.5 text-[10px] text-emerald-200">
                              {bar.validCount === 0
                                ? 'Belum ada skor terisi'
                                : `${getKategoriLabel(bar.value)} (${
                                    deltaTarget >= 0
                                      ? `+${deltaTarget.toFixed(1)}`
                                      : deltaTarget.toFixed(1)
                                  } vs 76)`}
                            </p>
                          </TooltipContent>
                        </Tooltip>
                      );
                    })}
                  </div>
                </div>

                <div className="ml-7 mt-1.5 flex items-center justify-center gap-3">
                  {col.bars.map((bar) => {
                    const barKey = `${col.num}-${bar.label}`;
                    const isSelected = activeKey === barKey;
                    return (
                      <span
                        key={bar.label}
                        className={`max-w-[40px] flex-1 text-center font-mono text-[10px] ${
                          isSelected
                            ? 'font-bold text-[#087443]'
                            : 'font-medium text-zinc-600'
                        }`}
                      >
                        {bar.label}
                      </span>
                    );
                  })}
                </div>
              </div>

              <div className="mt-2.5 flex items-center justify-center gap-1.5 border-t border-zinc-100 pt-2">
                <span
                  className={`h-2 w-2 shrink-0 rounded-sm ${col.swatchClass}`}
                  aria-hidden="true"
                />
                <span className="text-[11px] font-medium text-zinc-700">{col.legend}</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
