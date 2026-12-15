'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowDownIcon,
  ArrowRightIcon,
  CaretDownIcon,
  CaretSortIcon,
  CaretUpIcon,
  Cross2Icon,
  DownloadIcon,
} from '@radix-ui/react-icons';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { StatusBanner } from '@/components/ui/status-banner';
import { TablePagination } from '@/components/ui/table-pagination';
import { TableSectionSkeleton } from '@/components/ui/page-skeletons';
import { fetchJsonWithCache, getClientCache } from '@/lib/client-cache';
import { formatClientErrorMessage } from '@/lib/client-error';

export default function KegiatanPerbandinganClient({
  kegiatanId,
}: {
  kegiatanId: string;
}) {
  const apiUrl = `/api/ekspose?kegiatanId=${encodeURIComponent(kegiatanId)}`;
  const cached = getClientCache<{ success: boolean }>(apiUrl);

  const [data, setData] = useState<any>(cached?.data ?? null);
  const [loading, setLoading] = useState(!cached?.data);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [activeDeltaIdx, setActiveDeltaIdx] = useState<number | null>(null);
  const [selectedPesertaId, setSelectedPesertaId] = useState<string | null>(null);
  const [chartSortMode, setChartSortMode] = useState<'default' | 'selisih'>('default');
  const [chartInView, setChartInView] = useState(false);

  const chartBoxRef = useRef<HTMLDivElement>(null);
  const barRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const rowRefs = useRef<Record<string, HTMLTableRowElement | null>>({});

  const [filterSelisih, setFilterSelisih] = useState<
    'semua' | 'positif' | 'negatif' | 'kosong'
  >('semua');
  const [sortField, setSortField] = useState<'nama' | 'selisih' | 'L' | 'M'>('selisih');
  const [sortAsc, setSortAsc] = useState(false);
  const [page, setPage] = useState(1);
  const pageSize = 10;

  const fetchData = async (options?: { force?: boolean; silent?: boolean }) => {
    try {
      if (!options?.silent) setLoading(true);
      setFetchError(null);
      const { data: json } = await fetchJsonWithCache<any>(apiUrl, {
        force: options?.force,
      });
      if (!json.success) {
        if (!options?.silent) {
          setFetchError(
            json.error || 'Gagal memuat data perbandingan nilai. Coba muat ulang halaman.'
          );
        }
        return;
      }
      setData(json);
    } catch (err: any) {
      console.error('Error fetching perbandingan data:', err);
      if (!options?.silent) {
        setFetchError(
          formatClientErrorMessage(
            err,
            'Gagal memuat data perbandingan nilai. Coba muat ulang halaman.'
          )
        );
      }
    } finally {
      if (!options?.silent) setLoading(false);
    }
  };

  useEffect(() => {
    const existing = getClientCache<any>(apiUrl);
    if (existing?.data?.success) {
      setData(existing.data);
      setLoading(false);
      if (Date.now() - existing.fetchedAt > 20_000) {
        void fetchData({ force: true, silent: true });
      }
      return;
    }
    void fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kegiatanId]);

  const pesertaList: any[] = data?.peserta || [];
  const ringkasan = data?.ringkasan;

  const validDeltas = pesertaList.filter((p) => Number.isFinite(p.selisih));
  const chartDeltas =
    chartSortMode === 'selisih'
      ? [...validDeltas].sort((a, b) => (b.selisih || 0) - (a.selisih || 0))
      : validDeltas;

  const maxPos = Math.max(...validDeltas.map((p) => p.selisih || 0), 10);
  const minNeg = Math.min(...validDeltas.map((p) => p.selisih || 0), -10);
  const absExtreme = Math.max(Math.abs(maxPos), Math.abs(minNeg));

  useEffect(() => {
    const el = chartBoxRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setChartInView(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setChartInView(true);
          observer.disconnect();
        }
      },
      { threshold: 0.12 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [loading]);

  useEffect(() => {
    if (!selectedPesertaId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedPesertaId(null);
        setActiveDeltaIdx(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedPesertaId]);

  const compareRows = (a: any, b: any) => {
    const aVal = a[sortField];
    const bVal = b[sortField];

    if (aVal === null || aVal === undefined) return sortAsc ? 1 : -1;
    if (bVal === null || bVal === undefined) return sortAsc ? -1 : 1;

    if (typeof aVal === 'string') {
      return sortAsc ? aVal.localeCompare(bVal) : bVal.localeCompare(aVal);
    }
    return sortAsc ? aVal - bVal : bVal - aVal;
  };

  const getWawancaraStatus = (p: any): 'lengkap' | 'parsial' | 'kosong' => {
    const hasAnyWawancara = [
      p.w_menengah,
      p.w_panjang,
      p.w_tujuan,
      p.w_manfaat,
      p.w_komunikasi,
    ].some((v) => typeof v === 'number');
    if (!hasAnyWawancara) return 'kosong';
    if (typeof p.M === 'number' && typeof p.totalForm === 'number') return 'lengkap';
    return 'parsial';
  };

  const filteredPeserta = pesertaList.filter((p) => {
    if (filterSelisih === 'positif') return p.selisih !== null && p.selisih > 0;
    if (filterSelisih === 'negatif') return p.selisih !== null && p.selisih < 0;
    if (filterSelisih === 'kosong') return getWawancaraStatus(p) !== 'lengkap';
    return true;
  });

  const sortedPeserta = [...filteredPeserta].sort(compareRows);

  const selectedPeserta = selectedPesertaId
    ? pesertaList.find((p) => p.id === selectedPesertaId) ?? null
    : null;

  const syncTableToPeserta = (pesertaId: string, scrollIntoView = false) => {
    setSelectedPesertaId(pesertaId);
    const chartIndex = chartDeltas.findIndex((p) => p.id === pesertaId);
    if (chartIndex >= 0) {
      setActiveDeltaIdx(chartIndex);
    }
    const baseSorted =
      filterSelisih === 'semua' ? sortedPeserta : [...pesertaList].sort(compareRows);
    if (filterSelisih !== 'semua') {
      setFilterSelisih('semua');
    }
    const idxInTable = baseSorted.findIndex((p) => p.id === pesertaId);
    if (idxInTable >= 0) {
      setPage(Math.floor(idxInTable / pageSize) + 1);
    }
    if (scrollIntoView) {
      requestAnimationFrame(() => {
        setTimeout(() => {
          const reduced =
            typeof window !== 'undefined' &&
            window.matchMedia('(prefers-reduced-motion: reduce)').matches;
          rowRefs.current[pesertaId]?.scrollIntoView({
            behavior: reduced ? 'auto' : 'smooth',
            block: 'center',
          });
        }, 40);
      });
    }
  };

  const handleSort = (field: 'nama' | 'selisih' | 'L' | 'M') => {
    setPage(1);
    if (sortField === field) {
      setSortAsc(!sortAsc);
    } else {
      setSortField(field);
      setSortAsc(false);
    }
  };

  const renderSortIcon = (field: 'nama' | 'selisih' | 'L' | 'M') => {
    if (sortField !== field) {
      return <CaretSortIcon className="h-3.5 w-3.5 text-zinc-600" aria-hidden="true" />;
    }
    return sortAsc ? (
      <CaretUpIcon className="h-3.5 w-3.5 text-zinc-950" aria-hidden="true" />
    ) : (
      <CaretDownIcon className="h-3.5 w-3.5 text-zinc-950" aria-hidden="true" />
    );
  };

  const getAriaSort = (
    field: 'nama' | 'selisih' | 'L' | 'M'
  ): 'ascending' | 'descending' | 'none' => {
    if (sortField !== field) return 'none';
    return sortAsc ? 'ascending' : 'descending';
  };

  const topPositif = [...validDeltas]
    .sort((a, b) => (b.selisih || 0) - (a.selisih || 0))
    .slice(0, 2);
  const topNegatif = [...validDeltas]
    .sort((a, b) => (a.selisih || 0) - (b.selisih || 0))
    .slice(0, 2);
  const extremaList = [...topPositif, ...topNegatif];

  const handleExportCSV = () => {
    if (pesertaList.length === 0) return;
    const headers = [
      'No',
      'Nama Peserta',
      'Instansi',
      'Nilai Survei',
      'Nilai Wawancara',
      'Nilai Akhir Berbobot',
      'Selisih',
      'Status',
    ];

    const rows = sortedPeserta.map((p, idx) => {
      const status = getWawancaraStatus(p);
      return [
        idx + 1,
        `"${p.nama}"`,
        `"${p.instansi || '-'}"`,
        typeof p.L === 'number' ? p.L.toFixed(2) : 'Belum dinilai',
        typeof p.M === 'number' ? p.M.toFixed(2) : 'Belum dinilai',
        typeof p.totalForm === 'number' ? p.totalForm.toFixed(2) : 'Belum dinilai',
        typeof p.selisih === 'number' ? p.selisih.toFixed(2) : '-',
        status === 'kosong'
          ? 'Belum Ada Wawancara'
          : status === 'parsial'
            ? 'Sebagian Terisi'
            : 'Lengkap',
      ];
    });

    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Perbandingan_Nilai_${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
  };

  if (loading) {
    return <TableSectionSkeleton rows={6} />;
  }

  if (fetchError) {
    return (
      <div className="mx-auto max-w-6xl py-10">
        <StatusBanner
          tone="error"
          title="Gagal memuat data perbandingan"
          message={fetchError}
          onRetry={fetchData}
        />
      </div>
    );
  }

  const avgL = ringkasan?.rataRataSurveiL ?? 0;
  const avgM = ringkasan?.rataRataWawancaraM ?? 0;
  const stats = data?.polaSelisih;
  const avgDiff: number | null = stats?.rataSelisih ?? null;
  const angka = (n: number) => n.toLocaleString('id-ID', {minimumFractionDigits: 2, maximumFractionDigits: 2});

  const countPos = validDeltas.filter((p) => (p.selisih || 0) > 0).length;
  const countNeg = validDeltas.filter((p) => (p.selisih || 0) < 0).length;
  const countKosong = pesertaList.length - validDeltas.length;
  const countSama = validDeltas.length - countPos - countNeg;

  return (
    <div className="space-y-6 pb-12">
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-zinc-200 bg-white p-5 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-base font-semibold text-zinc-950">
            Perbandingan Survei &amp; Wawancara
          </h2>
          <p className="mt-1 text-xs text-zinc-600">
            Survei alumni memakai skala 25–100 dan wawancara evaluator memakai skala 0–100. Selisih dihitung untuk peserta yang memiliki kedua nilai.
          </p>
        </div>
        <button
          type="button"
          onClick={handleExportCSV}
          disabled={pesertaList.length === 0}
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-zinc-500 bg-white px-3.5 py-2 text-xs font-medium text-zinc-950 transition hover:bg-zinc-100 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <DownloadIcon className="h-3.5 w-3.5 text-zinc-700" aria-hidden="true" />
          Unduh CSV
        </button>
      </div>

      {/* 4 Kartu Metrik Ringkasan */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-zinc-200 bg-white p-5">
          <p className="text-xs font-medium text-[#1D4ED8]">Rata-rata survei (L)</p>
          <p className="mt-1.5 text-[26px] font-bold leading-tight tracking-tight text-[#1D4ED8] tabular-nums">
            {ringkasan?.totalValidSurvei ? angka(avgL) : "—"} <span className="text-xs font-normal text-zinc-500">poin</span>
          </p>
          <p className="mt-1 text-xs font-normal text-zinc-600">
            Survei Aksi Perubahan ({ringkasan?.totalValidSurvei ?? 0} peserta valid)
          </p>
        </div>

        <div className="rounded-2xl border border-zinc-200 bg-white p-5">
          <p className="text-xs font-medium text-[#087443]">Rata-rata wawancara (M)</p>
          <p className="mt-1.5 text-[26px] font-bold leading-tight tracking-tight text-[#087443] tabular-nums">
            {ringkasan?.totalValidWawancara ? angka(avgM) : "—"} <span className="text-xs font-normal text-zinc-500">poin</span>
          </p>
          <p className="mt-1 text-xs font-normal text-zinc-600">
            Wawancara oleh evaluator ({ringkasan?.totalValidWawancara ?? 0} peserta valid)
          </p>
        </div>

        <div className="rounded-2xl bg-[#126E55] p-5 text-white">
          <p className="text-xs font-medium text-emerald-100">Selisih rata-rata (wawancara − survei)</p>
          <p className="mt-1.5 text-[26px] font-bold leading-tight tracking-tight text-white tabular-nums">
            {avgDiff === null ? '—' : (avgDiff > 0 ? '+' : '') + angka(avgDiff) + ' poin'}
          </p>
          <p className="mt-1 text-xs font-normal text-emerald-100">
            {avgDiff === null ? 'Belum ada pasangan lengkap' :
              `${stats.totalBerpasangan} pasangan · Survei ${angka(stats.rataSurveiPasangan)} · Wawancara ${angka(stats.rataWawancaraPasangan)}`}
          </p>
          {avgDiff !== null && <p className="mt-2 text-xs text-emerald-100">
            <span className="block">Dalam batas aplikasi ±15 poin · {stats.selaras}</span>
            <span className="block">Survei lebih tinggi &gt;15 poin · {stats.surveiJauhLebihTinggi}</span>
            <span className="block">Wawancara lebih tinggi &gt;15 poin · {stats.wawancaraJauhLebihTinggi}</span>
          </p>}
        </div>

        <div className="rounded-2xl border border-zinc-200 bg-white p-5">
          <p className="text-xs font-medium text-zinc-600">Distribusi selisih</p>
          <p className="mt-1.5 text-xs font-normal leading-relaxed text-zinc-800 tabular-nums">
            <span className="block">
              <strong className="font-bold text-[#087443]">{countPos} peserta</strong> Positif
              (wawancara lebih tinggi)
            </span>
            <span className="block">
              <strong className="font-bold text-[#B91C1C]">{countNeg} peserta</strong> Negatif
              (survei lebih tinggi)
            </span>
            {countSama > 0 && <span className="block"><strong>{countSama} peserta</strong> Nilai sama</span>}
            <span className="block">
              <strong className="font-bold text-amber-800">{countKosong} peserta</strong> Belum berpasangan
            </span>
          </p>
          <p className="mt-1 text-xs font-normal text-zinc-600">
            Total {ringkasan?.totalPeserta ?? 0} peserta
          </p>
        </div>
      </div>

      {/* Grafik Deviasi Selisih dengan Radix Tooltip (hover, fokus keyboard, dan sentuhan) */}
      <div
        ref={chartBoxRef}
        className="space-y-4 rounded-2xl border border-zinc-200 bg-white p-6"
      >
        <div className="flex flex-col justify-between gap-3 border-b border-zinc-200 pb-3 lg:flex-row lg:items-center">
          <div>
            <h2 className="text-sm font-semibold text-zinc-950 sm:text-base">
              Grafik Selisih Nilai per Peserta
            </h2>
            <p className="mt-0.5 text-xs font-normal text-zinc-600">
              <span className="font-semibold text-[#087443]">Batang hijau (+):</span> nilai wawancara
              lebih tinggi · <span className="font-semibold text-[#B91C1C]">Batang merah bata (-):</span>{' '}
              nilai survei lebih tinggi
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div
              role="group"
              aria-label="Urutan tampilan grafik selisih"
              className="inline-flex rounded-lg border border-zinc-300 bg-zinc-50 p-0.5"
            >
              <button
                type="button"
                aria-pressed={chartSortMode === 'default'}
                onClick={() => {
                  setChartSortMode('default');
                  setActiveDeltaIdx(null);
                }}
                className={`min-h-[44px] rounded-md px-3 py-1 text-xs font-medium transition sm:min-h-[32px] sm:px-2.5 ${
                  chartSortMode === 'default'
                    ? 'bg-white text-zinc-950 shadow-sm'
                    : 'text-zinc-600 hover:text-zinc-950'
                }`}
              >
                Urutan Daftar
              </button>
              <button
                type="button"
                aria-pressed={chartSortMode === 'selisih'}
                onClick={() => {
                  setChartSortMode('selisih');
                  setActiveDeltaIdx(null);
                }}
                className={`min-h-[44px] rounded-md px-3 py-1 text-xs font-medium transition sm:min-h-[32px] sm:px-2.5 ${
                  chartSortMode === 'selisih'
                    ? 'bg-[#087443] text-white shadow-sm'
                    : 'text-zinc-600 hover:text-zinc-950'
                }`}
              >
                Urutkan Selisih (+ ke -)
              </button>
            </div>

            <span className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 font-mono text-xs font-medium text-slate-700">
              Garis 0,00 = survei dan wawancara sama
            </span>
          </div>
        </div>

        {chartDeltas.length === 0 ? (
          <div className="py-12 text-center text-xs font-normal text-zinc-600">
            Belum ada peserta dengan data survei dan wawancara lengkap untuk ditampilkan pada grafik
            selisih.
          </div>
        ) : (
          <div className="relative overflow-x-auto pb-2 pt-2 select-none">
            <div className="mb-2 flex min-h-[28px] items-center justify-center">
              {activeDeltaIdx !== null && chartDeltas[activeDeltaIdx] ? (
                <div
                  className={`flex flex-wrap items-center gap-2 rounded-lg border px-3 py-1 text-xs font-medium ${
                    (chartDeltas[activeDeltaIdx].selisih || 0) >= 0
                      ? 'border-[#126E55] bg-[#126E55] text-white'
                      : 'border-red-200 bg-red-50 text-[#991B1B]'
                  }`}
                >
                  <span>
                    #{activeDeltaIdx + 1} {chartDeltas[activeDeltaIdx].nama}:
                  </span>
                  <span className="font-mono tabular-nums">
                    Survei={chartDeltas[activeDeltaIdx].L?.toFixed(2)} | Wawancara=
                    {chartDeltas[activeDeltaIdx].M?.toFixed(2)} | Selisih=
                    {(chartDeltas[activeDeltaIdx].selisih || 0) > 0
                      ? `+${chartDeltas[activeDeltaIdx].selisih?.toFixed(2)}`
                      : chartDeltas[activeDeltaIdx].selisih?.toFixed(2)}
                  </span>
                </div>
              ) : (
                <span className="text-xs font-normal text-zinc-600">
                  Arahkan kursor, gunakan panah kiri/kanan, atau klik batang grafik untuk membuka rincian kriteria peserta.
                </span>
              )}
            </div>

            <div className="min-w-[700px] px-2">
              <div className="relative flex h-[212px] items-stretch justify-between gap-1 sm:gap-1.5">
                {/* Middle Zero Line */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-1/2 z-0 h-[1.5px] -translate-y-1/2 bg-zinc-400"
                >
                  <span className="absolute -left-4 -top-2 font-mono text-[10px] font-medium text-zinc-700">
                    0
                  </span>
                </div>

                {chartDeltas.map((p, idx) => {
                  const diff = p.selisih || 0;
                  const isPos = diff >= 0;
                  const hPx = Math.max((Math.abs(diff) / absExtreme) * 90, 6);
                  const formattedDiff = diff > 0 ? `+${diff.toFixed(2)}` : diff.toFixed(2);
                  const isFocusedOrSelected =
                    activeDeltaIdx === idx || selectedPesertaId === p.id;
                  const staggerMs = Math.min(idx * 12, 360);

                  return (
                    <Tooltip key={p.id || idx}>
                      <TooltipTrigger asChild>
                        <button
                          ref={(el) => {
                            barRefs.current[idx] = el;
                          }}
                          type="button"
                          aria-pressed={selectedPesertaId === p.id}
                          aria-label={`Peserta ${idx + 1} ${p.nama}: Nilai Survei ${p.L?.toFixed(
                            2
                          )}, Nilai Wawancara ${p.M?.toFixed(2)}, Selisih ${formattedDiff}`}
                          onMouseEnter={() => setActiveDeltaIdx(idx)}
                          onFocus={() => setActiveDeltaIdx(idx)}
                          onClick={() => syncTableToPeserta(p.id, false)}
                          onKeyDown={(e) => {
                            if (e.key === 'ArrowRight' && idx + 1 < chartDeltas.length) {
                              e.preventDefault();
                              setActiveDeltaIdx(idx + 1);
                              barRefs.current[idx + 1]?.focus();
                            } else if (e.key === 'ArrowLeft' && idx - 1 >= 0) {
                              e.preventDefault();
                              setActiveDeltaIdx(idx - 1);
                              barRefs.current[idx - 1]?.focus();
                            }
                          }}
                          className={`relative z-10 flex flex-1 flex-col items-center justify-center rounded-sm transition-colors focus-visible:bg-emerald-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#087443] ${
                            selectedPesertaId === p.id ? 'bg-emerald-50/70' : ''
                          }`}
                        >
                          {/* Top Positive Half */}
                          <div className="flex h-[100px] w-full items-end justify-center pb-[1px]">
                            {isPos && (
                              <span
                                data-animate={chartInView ? 'true' : undefined}
                                style={{
                                  height: `${hPx}px`,
                                  animationDelay: `${staggerMs}ms`,
                                }}
                                className={`chart-bar-y block w-full max-w-[18px] rounded-t-sm transition-colors ${
                                  isFocusedOrSelected
                                    ? 'bg-[#126E55] ring-2 ring-[#087443] ring-offset-1'
                                    : 'bg-[#087443] hover:bg-[#126E55]'
                                }`}
                              />
                            )}
                          </div>

                          {/* Bottom Negative Half */}
                          <div className="flex h-[100px] w-full items-start justify-center pt-[1px]">
                            {!isPos && (
                              <span
                                data-animate={chartInView ? 'true' : undefined}
                                style={{
                                  height: `${hPx}px`,
                                  transformOrigin: 'top',
                                  animationDelay: `${staggerMs}ms`,
                                }}
                                className={`chart-bar-y block w-full max-w-[18px] rounded-b-sm transition-colors ${
                                  isFocusedOrSelected
                                    ? 'bg-[#B91C1C] ring-2 ring-[#991B1B] ring-offset-1'
                                    : 'bg-[#B94A48] hover:bg-[#B91C1C]'
                                }`}
                              />
                            )}
                          </div>
                        </button>
                      </TooltipTrigger>
                      <TooltipContent>
                        <p className="font-medium">{p.nama}</p>
                        <p className="font-mono text-[10px]">
                          Survei: {p.L?.toFixed(2)} | Wawancara: {p.M?.toFixed(2)} | Selisih:{' '}
                          {formattedDiff}
                        </p>
                        <p className="mt-0.5 text-[10px] text-emerald-200">
                          Klik batang untuk rincian kriteria &amp; sorot tabel
                        </p>
                      </TooltipContent>
                    </Tooltip>
                  );
                })}
              </div>

              <div className="flex justify-between gap-1 border-t border-zinc-200 pt-2 font-mono text-[10px] font-normal text-zinc-600 sm:gap-1.5">
                {chartDeltas.map((p, idx) => (
                  <div
                    key={p.id || idx}
                    className={`flex-1 text-center tabular-nums ${
                      selectedPesertaId === p.id ? 'font-bold text-[#087443]' : ''
                    }`}
                  >
                    {idx + 1}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Panel Rincian Kriteria Peserta Terpilih */}
        {selectedPeserta && (
          <div
            role="region"
            aria-label={`Rincian nilai ${selectedPeserta.nama}`}
            className="panel-reveal rounded-xl border border-emerald-200 bg-emerald-50/45 p-4"
          >
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-emerald-200/80 pb-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-[#0E5A43]">
                  Rincian Skor Komponen Peserta Terpilih
                </p>
                <h3 className="mt-0.5 text-sm font-bold text-zinc-950">{selectedPeserta.nama}</h3>
                <p className="text-xs text-zinc-600">
                  {selectedPeserta.instansi || '-'} ·{' '}
                  <span className="font-mono font-semibold text-[#1D4ED8] tabular-nums">
                    Survei {typeof selectedPeserta.L === 'number' ? selectedPeserta.L.toFixed(2) : '-'}
                  </span>{' '}
                  vs{' '}
                  <span className="font-mono font-semibold text-[#087443] tabular-nums">
                    Wawancara{' '}
                    {typeof selectedPeserta.M === 'number' ? selectedPeserta.M.toFixed(2) : '-'}
                  </span>
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => syncTableToPeserta(selectedPeserta.id, true)}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-zinc-400 bg-white px-3 py-1.5 text-xs font-medium text-zinc-900 transition hover:bg-zinc-50"
                >
                  <ArrowDownIcon className="h-3.5 w-3.5 text-[#087443]" aria-hidden="true" />
                  <span>Gulir ke Baris Tabel</span>
                </button>
                <Link
                  href={`/kegiatan/${kegiatanId}/wawancara/${selectedPeserta.id}`}
                  prefetch={false}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-[#087443] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#065E36]"
                >
                  <span>Buka Form Wawancara</span>
                  <ArrowRightIcon className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedPesertaId(null);
                    setActiveDeltaIdx(null);
                  }}
                  aria-label="Tutup panel rincian peserta"
                  className="inline-flex h-[36px] w-[36px] items-center justify-center rounded-lg border border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-100"
                >
                  <Cross2Icon className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
              <div className="rounded-lg border border-zinc-200 bg-white p-3 text-xs">
                <p className="font-semibold text-[#1D4ED8]">Komponen Survei Alumni (Skala 1–4)</p>
                <dl className="mt-2 grid grid-cols-3 gap-2 tabular-nums">
                  <div>
                    <dt className="text-[11px] text-zinc-600">Jangka Panjang</dt>
                    <dd className="font-mono font-bold text-zinc-950">
                      {typeof selectedPeserta.s_panjang === 'number'
                        ? `${selectedPeserta.s_panjang} (${(selectedPeserta.s_panjang * 25).toFixed(0)})`
                        : '-'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11px] text-zinc-600">Tujuan</dt>
                    <dd className="font-mono font-bold text-zinc-950">
                      {typeof selectedPeserta.s_tujuan === 'number'
                        ? `${selectedPeserta.s_tujuan} (${(selectedPeserta.s_tujuan * 25).toFixed(0)})`
                        : '-'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11px] text-zinc-600">Manfaat</dt>
                    <dd className="font-mono font-bold text-zinc-950">
                      {typeof selectedPeserta.s_manfaat === 'number'
                        ? `${selectedPeserta.s_manfaat} (${(selectedPeserta.s_manfaat * 25).toFixed(0)})`
                        : '-'}
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="rounded-lg border border-zinc-200 bg-white p-3 text-xs">
                <p className="font-semibold text-[#087443]">Komponen Wawancara (Skala 0–100)</p>
                <dl className="mt-2 grid grid-cols-5 gap-1.5 tabular-nums">
                  {[
                    ['K1 Menengah', selectedPeserta.w_menengah],
                    ['K2 Panjang', selectedPeserta.w_panjang],
                    ['K3 Tujuan', selectedPeserta.w_tujuan],
                    ['K4 Manfaat', selectedPeserta.w_manfaat],
                    ['K5 Komunik.', selectedPeserta.w_komunikasi],
                  ].map(([lbl, val]) => (
                    <div key={String(lbl)}>
                      <dt className="truncate text-[10.5px] text-zinc-600">{lbl}</dt>
                      <dd className="font-mono font-bold text-zinc-950">
                        {typeof val === 'number' ? val.toFixed(0) : '-'}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 4 Peserta dengan Selisih Ekstrem */}
      {extremaList.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-xs font-medium text-zinc-700">
            Peserta dengan selisih paling besar (2 tertinggi dan 2 terendah · klik untuk menyorot di tabel)
          </h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {extremaList.map((p, idx) => {
              const isPos = (p.selisih || 0) >= 0;
              const isSelected = selectedPesertaId === p.id;
              return (
                <button
                  key={p.id || idx}
                  type="button"
                  onClick={() => syncTableToPeserta(p.id, true)}
                  aria-pressed={isSelected}
                  className={`interactive-card-lift flex flex-col justify-between rounded-2xl border p-4 text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087443] ${
                    isPos
                      ? 'border-emerald-200 bg-emerald-50 text-zinc-950 hover:border-[#087443]'
                      : 'border-red-200 bg-red-50 text-zinc-950 hover:border-[#B91C1C]'
                  } ${isSelected ? 'ring-2 ring-[#087443] ring-offset-1' : ''}`}
                >
                  <div className="w-full">
                    <div className="mb-1 flex items-center justify-between gap-2 text-xs">
                      <span className="max-w-[160px] truncate font-medium">
                        {p.nama}
                      </span>
                      <span
                        className={`font-mono font-semibold tabular-nums ${
                          isPos ? 'text-[#087443]' : 'text-[#B91C1C]'
                        }`}
                      >
                        {isPos ? `+${p.selisih?.toFixed(2)}` : p.selisih?.toFixed(2)}
                      </span>
                    </div>
                    <p className="truncate text-[11px] font-normal text-zinc-600">
                      {p.instansi || '-'}
                    </p>
                  </div>
                  <div
                    className={`mt-2.5 flex w-full justify-between border-t pt-2 font-mono text-[11px] font-normal tabular-nums ${
                      isPos ? 'border-emerald-200 text-zinc-700' : 'border-red-200 text-zinc-700'
                    }`}
                  >
                    <span>Survei: {p.L?.toFixed(2)}</span>
                    <span>Wawancara: {p.M?.toFixed(2)}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Tabel Komparasi Lengkap dengan Radix Tabs & Tombol Sort Aksesibel */}
      <div className="space-y-4 overflow-hidden rounded-2xl border border-zinc-200 bg-white p-6">
        <div className="flex flex-col items-stretch justify-between gap-4 md:flex-row md:items-center">
          <div>
            <h2 className="text-sm font-semibold text-zinc-950 sm:text-base">
              Tabel Perbandingan Semua Peserta
            </h2>
            <p className="mt-0.5 text-xs font-normal text-zinc-600">
              Pilih judul kolom untuk mengurutkan berdasarkan nama, nilai, atau selisih (Nilai Akhir
              Berbobot memakai bobot 5 kriteria: 20/20/20/30/10).
            </p>
          </div>

          <Tabs
            value={filterSelisih}
            onValueChange={(v) => {
              setFilterSelisih(v as 'semua' | 'positif' | 'negatif' | 'kosong');
              setPage(1);
            }}
          >
            <TabsList aria-label="Filter arah selisih nilai">
              <TabsTrigger value="semua">Semua</TabsTrigger>
              <TabsTrigger value="positif">Wawancara Lebih Tinggi (+)</TabsTrigger>
              <TabsTrigger value="negatif">Survei Lebih Tinggi (-)</TabsTrigger>
              <TabsTrigger value="kosong">Wawancara Belum Lengkap</TabsTrigger>
            </TabsList>
          </Tabs>
        </div>

        <div className="overflow-x-auto pt-1">
          <table className="w-full border-collapse text-left text-xs">
            <caption className="sr-only">
              Tabel perbandingan nilai survei, nilai wawancara, nilai akhir berbobot, dan selisih per peserta
            </caption>
            <thead>
              <tr className="border-b border-zinc-200 bg-sky-50 text-[11px] font-semibold uppercase tracking-wide text-slate-600">
                <th scope="col" className="w-12 px-3 py-3 text-center">No</th>
                <th scope="col" className="px-3 py-3" aria-sort={getAriaSort('nama')}>
                  <button
                    type="button"
                    onClick={() => handleSort('nama')}
                    className="inline-flex items-center gap-1 uppercase tracking-wide text-slate-700 hover:text-[#087443]"
                  >
                    <span>Nama Peserta</span>
                    {renderSortIcon('nama')}
                  </button>
                </th>
                <th scope="col" className="px-3 py-3">Jabatan &amp; Instansi</th>
                <th scope="col" className="px-3 py-3 text-center" aria-sort={getAriaSort('L')}>
                  <button
                    type="button"
                    onClick={() => handleSort('L')}
                    className="inline-flex items-center justify-center gap-1 uppercase tracking-wide text-slate-700 hover:text-[#087443]"
                  >
                    <span>Nilai Survei</span>
                    {renderSortIcon('L')}
                  </button>
                </th>
                <th scope="col" className="px-3 py-3 text-center" aria-sort={getAriaSort('M')}>
                  <button
                    type="button"
                    onClick={() => handleSort('M')}
                    className="inline-flex items-center justify-center gap-1 uppercase tracking-wide text-slate-700 hover:text-[#087443]"
                  >
                    <span>Nilai Wawancara</span>
                    {renderSortIcon('M')}
                  </button>
                </th>
                <th scope="col" className="px-3 py-3 text-center">Nilai Akhir Berbobot</th>
                <th scope="col" className="px-3 py-3 text-center" aria-sort={getAriaSort('selisih')}>
                  <button
                    type="button"
                    onClick={() => handleSort('selisih')}
                    className="inline-flex items-center justify-center gap-1 uppercase tracking-wide text-slate-700 hover:text-[#087443]"
                  >
                    <span>Selisih</span>
                    {renderSortIcon('selisih')}
                  </button>
                </th>
                <th scope="col" className="px-3 py-3 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200/70">
              {sortedPeserta.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-10 text-center text-xs font-normal text-zinc-600">
                    Tidak ada peserta pada kategori filter ini.
                  </td>
                </tr>
              ) : (
                sortedPeserta
                  .slice((page - 1) * pageSize, page * pageSize)
                  .map((p, idx) => {
                  const statusWawancara = getWawancaraStatus(p);
                  const jabatanText = p.jabatanSaatIni || p.jabatanPelatihan || null;
                  return (
                  <tr
                    key={p.id}
                    ref={(el) => {
                      if (p.id) rowRefs.current[p.id] = el;
                    }}
                    className={`transition-colors ${
                      selectedPesertaId === p.id
                        ? 'bg-emerald-50 ring-2 ring-inset ring-[#087443]'
                        : statusWawancara !== 'lengkap'
                          ? 'bg-amber-50 hover:bg-amber-100/70'
                          : 'hover:bg-slate-50'
                    }`}
                  >
                    <td className="px-3 py-3 text-center font-normal text-zinc-600 tabular-nums">
                      {(page - 1) * pageSize + idx + 1}
                    </td>
                    <td className="px-3 py-3">
                      <Link
                        href={`/kegiatan/${kegiatanId}/wawancara/${p.id}`}
                        prefetch={false}
                        className="font-bold text-[#0E5A43] underline-offset-4 transition hover:text-[#087443] hover:underline"
                      >
                        {p.nama}
                      </Link>
                      {p.nip && (
                        <div className="mt-0.5 text-[11.5px] text-zinc-500 tabular-nums">
                          {p.nip}
                        </div>
                      )}
                    </td>
                    <td className="px-3 py-3">
                      {jabatanText && (
                        <div className="font-bold text-zinc-900 leading-snug">{jabatanText}</div>
                      )}
                      <div
                        className={
                          jabatanText
                            ? 'mt-0.5 text-[11.5px] font-normal text-zinc-500'
                            : 'font-normal text-zinc-700'
                        }
                      >
                        {p.instansi || '-'}
                      </div>
                    </td>
                    <td className="px-3 py-3 text-center font-semibold text-[#1D4ED8] tabular-nums">
                      {typeof p.L === 'number' ? p.L.toFixed(2) : 'Belum dinilai'}
                    </td>
                    <td className="px-3 py-3 text-center">
                      {typeof p.M === 'number' ? (
                        <span className="font-bold text-[#087443] tabular-nums">
                          {p.M.toFixed(2)}
                        </span>
                      ) : (
                        <span className="inline-block rounded border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-900">
                          Belum dinilai
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-3 text-center font-bold text-zinc-950 tabular-nums">
                      {typeof p.totalForm === 'number' ? p.totalForm.toFixed(2) : 'Belum dinilai'}
                    </td>
                    <td className="px-3 py-3 text-center font-bold tabular-nums">
                      {typeof p.selisih === 'number' ? (
                        <span
                          className={
                            p.selisih > 0
                              ? 'font-bold text-[#087443]'
                              : p.selisih < 0
                              ? 'font-bold text-[#B91C1C]'
                              : 'text-zinc-700'
                          }
                        >
                          {p.selisih > 0 ? `+${p.selisih.toFixed(2)}` : p.selisih.toFixed(2)}
                        </span>
                      ) : (
                        <span className="font-normal text-zinc-600">-</span>
                      )}
                    </td>
                    <td className="px-3 py-3 text-center">
                      {statusWawancara === 'kosong' ? (
                        <span className="inline-block rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-900">
                          Belum Ada Wawancara
                        </span>
                      ) : statusWawancara === 'parsial' ? (
                        <span className="inline-block rounded-md border border-sky-200 bg-sky-50 px-2 py-0.5 text-[11px] font-semibold text-[#0C4A6E]">
                          Sebagian Terisi
                        </span>
                      ) : (
                        <span className="inline-block rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-[#0E5A43]">
                          Lengkap
                        </span>
                      )}
                    </td>
                  </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <TablePagination
          page={page}
          pageSize={pageSize}
          totalItems={sortedPeserta.length}
          onPageChange={setPage}
          itemLabel="peserta"
        />
      </div>
    </div>
  );
}
