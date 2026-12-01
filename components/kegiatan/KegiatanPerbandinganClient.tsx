'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  CaretDownIcon,
  CaretSortIcon,
  CaretUpIcon,
  DownloadIcon,
  ReloadIcon,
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

  const validDeltas = pesertaList.filter((p) => p.selisih !== null);

  const maxPos = Math.max(...validDeltas.map((p) => p.selisih || 0), 10);
  const minNeg = Math.min(...validDeltas.map((p) => p.selisih || 0), -10);
  const absExtreme = Math.max(Math.abs(maxPos), Math.abs(minNeg));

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

  const sortedPeserta = [...filteredPeserta].sort((a, b) => {
    const aVal = a[sortField];
    const bVal = b[sortField];

    if (aVal === null || aVal === undefined) return sortAsc ? 1 : -1;
    if (bVal === null || bVal === undefined) return sortAsc ? -1 : 1;

    if (typeof aVal === 'string') {
      return sortAsc ? aVal.localeCompare(bVal) : bVal.localeCompare(aVal);
    }
    return sortAsc ? aVal - bVal : bVal - aVal;
  });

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
  const avgDiff = avgM - avgL;

  const countPos = validDeltas.filter((p) => (p.selisih || 0) > 0).length;
  const countNeg = validDeltas.filter((p) => (p.selisih || 0) < 0).length;
  const countKosong = pesertaList.filter((p) => p.isWawancaraKosong).length;

  return (
    <div className="space-y-6 pb-12">
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-zinc-200 bg-white p-5 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-base font-semibold text-zinc-950">
            Perbandingan Survei &amp; Wawancara
          </h2>
          <p className="mt-1 text-xs text-zinc-600">
            Perbandingan hasil Survei alumni dan Wawancara evaluator untuk setiap peserta (skala
            0–100)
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
            {avgL.toFixed(2)} <span className="text-xs font-normal text-zinc-500">poin</span>
          </p>
          <p className="mt-1 text-xs font-normal text-zinc-600">
            Survei Aksi Perubahan ({ringkasan?.totalValidSurvei ?? 0} peserta valid)
          </p>
        </div>

        <div className="rounded-2xl border border-zinc-200 bg-white p-5">
          <p className="text-xs font-medium text-[#087443]">Rata-rata wawancara (M)</p>
          <p className="mt-1.5 text-[26px] font-bold leading-tight tracking-tight text-[#087443] tabular-nums">
            {avgM.toFixed(2)} <span className="text-xs font-normal text-zinc-500">poin</span>
          </p>
          <p className="mt-1 text-xs font-normal text-zinc-600">
            Wawancara oleh evaluator ({ringkasan?.totalValidWawancara ?? 0} peserta valid)
          </p>
        </div>

        <div className="rounded-2xl bg-[#126E55] p-5 text-white">
          <p className="text-xs font-medium text-emerald-100">Rata-rata selisih (M - L)</p>
          <p className="mt-1.5 text-[26px] font-bold leading-tight tracking-tight text-white tabular-nums">
            {avgDiff > 0 ? `+${avgDiff.toFixed(2)}` : avgDiff.toFixed(2)}{' '}
            <span className="text-xs font-normal text-emerald-200">poin</span>
          </p>
          <p className="mt-1 text-xs font-normal text-emerald-100">
            {(ringkasan?.totalPeserta ?? 0) === 0
              ? 'Belum ada data'
              : avgDiff > 0
              ? 'Evaluator rata-rata lebih tinggi'
              : avgDiff < 0
              ? 'Survei alumni rata-rata lebih tinggi'
              : 'Nilai rata-rata survei dan wawancara sama'}
          </p>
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
            <span className="block">
              <strong className="font-bold text-amber-800">{countKosong} peserta</strong> Belum ada
              wawancara
            </span>
          </p>
          <p className="mt-1 text-xs font-normal text-zinc-600">
            Total {ringkasan?.totalPeserta ?? 0} peserta
          </p>
        </div>
      </div>

      {/* Grafik Deviasi Selisih dengan Radix Tooltip (hover, fokus keyboard, dan sentuhan) */}
      <div className="space-y-4 rounded-2xl border border-zinc-200 bg-white p-6">
        <div className="flex flex-col justify-between gap-2 border-b border-zinc-200 pb-3 sm:flex-row sm:items-center">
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
          <span className="self-start rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 font-mono text-xs font-medium text-slate-700 sm:self-auto">
            Garis 0,00 = survei dan wawancara sama
          </span>
        </div>

        {validDeltas.length === 0 ? (
          <div className="py-12 text-center text-xs font-normal text-zinc-600">
            Belum ada peserta dengan data survei dan wawancara lengkap untuk ditampilkan pada grafik
            selisih.
          </div>
        ) : (
          <div className="relative overflow-x-auto pb-2 pt-2 select-none">
            <div className="mb-2 flex min-h-[28px] items-center justify-center">
              {activeDeltaIdx !== null && validDeltas[activeDeltaIdx] ? (
                <div
                  className={`flex flex-wrap items-center gap-2 rounded-lg border px-3 py-1 text-xs font-medium ${
                    (validDeltas[activeDeltaIdx].selisih || 0) >= 0
                      ? 'border-[#126E55] bg-[#126E55] text-white'
                      : 'border-red-200 bg-red-50 text-[#991B1B]'
                  }`}
                >
                  <span>
                    #{activeDeltaIdx + 1} {validDeltas[activeDeltaIdx].nama}:
                  </span>
                  <span className="font-mono tabular-nums">
                    Survei={validDeltas[activeDeltaIdx].L?.toFixed(2)} | Wawancara=
                    {validDeltas[activeDeltaIdx].M?.toFixed(2)} | Selisih=
                    {(validDeltas[activeDeltaIdx].selisih || 0) > 0
                      ? `+${validDeltas[activeDeltaIdx].selisih?.toFixed(2)}`
                      : validDeltas[activeDeltaIdx].selisih?.toFixed(2)}
                  </span>
                </div>
              ) : (
                <span className="text-xs font-normal text-zinc-600">
                  Arahkan kursor, sentuh, atau tekan Tab pada batang grafik untuk melihat rincian
                  peserta.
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

                {validDeltas.map((p, idx) => {
                  const diff = p.selisih || 0;
                  const isPos = diff >= 0;
                  const hPx = Math.max((Math.abs(diff) / absExtreme) * 90, 6);
                  const formattedDiff = diff > 0 ? `+${diff.toFixed(2)}` : diff.toFixed(2);

                  return (
                    <Tooltip key={p.id || idx}>
                      <TooltipTrigger asChild>
                        <button
                          type="button"
                          aria-label={`Peserta ${idx + 1} ${p.nama}: Nilai Survei ${p.L?.toFixed(
                            2
                          )}, Nilai Wawancara ${p.M?.toFixed(2)}, Selisih ${formattedDiff}`}
                          onMouseEnter={() => setActiveDeltaIdx(idx)}
                          onFocus={() => setActiveDeltaIdx(idx)}
                          onClick={() => setActiveDeltaIdx(idx)}
                          className="relative z-10 flex flex-1 flex-col items-center justify-center rounded-sm focus-visible:bg-emerald-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#087443]"
                        >
                          {/* Top Positive Half */}
                          <div className="flex h-[100px] w-full items-end justify-center pb-[1px]">
                            {isPos && (
                              <span
                                style={{ height: `${hPx}px` }}
                                className={`block w-full max-w-[18px] rounded-t-sm transition-colors ${
                                  activeDeltaIdx === idx
                                    ? 'bg-[#126E55]'
                                    : 'bg-[#087443] hover:bg-[#126E55]'
                                }`}
                              />
                            )}
                          </div>

                          {/* Bottom Negative Half */}
                          <div className="flex h-[100px] w-full items-start justify-center pt-[1px]">
                            {!isPos && (
                              <span
                                style={{ height: `${hPx}px` }}
                                className={`block w-full max-w-[18px] rounded-b-sm transition-colors ${
                                  activeDeltaIdx === idx
                                    ? 'bg-[#B91C1C] ring-1 ring-[#991B1B]'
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
                      </TooltipContent>
                    </Tooltip>
                  );
                })}
              </div>

              <div className="flex justify-between gap-1 border-t border-zinc-200 pt-2 font-mono text-[10px] font-normal text-zinc-600 sm:gap-1.5">
                {validDeltas.map((_, idx) => (
                  <div key={idx} className="flex-1 text-center tabular-nums">
                    {idx + 1}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 4 Peserta dengan Selisih Ekstrem */}
      {extremaList.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-xs font-medium text-zinc-700">
            Peserta dengan selisih paling besar (2 tertinggi dan 2 terendah)
          </h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {extremaList.map((p, idx) => {
              const isPos = (p.selisih || 0) >= 0;
              return (
                <div
                  key={p.id || idx}
                  className={`flex flex-col justify-between rounded-2xl border p-4 ${
                    isPos
                      ? 'border-emerald-200 bg-emerald-50 text-zinc-950'
                      : 'border-red-200 bg-red-50 text-zinc-950'
                  }`}
                >
                  <div>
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
                    className={`mt-2.5 flex justify-between border-t pt-2 font-mono text-[11px] font-normal tabular-nums ${
                      isPos ? 'border-emerald-200 text-zinc-700' : 'border-red-200 text-zinc-700'
                    }`}
                  >
                    <span>Survei: {p.L?.toFixed(2)}</span>
                    <span>Wawancara: {p.M?.toFixed(2)}</span>
                  </div>
                </div>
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
                    className={`transition-colors hover:bg-slate-50 ${
                      statusWawancara !== 'lengkap' ? 'bg-amber-50' : ''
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
