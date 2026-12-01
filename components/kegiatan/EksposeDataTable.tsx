'use client';

import React, { useId, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeftIcon,
  DownloadIcon,
  MagnifyingGlassIcon,
  ReaderIcon,
} from '@radix-ui/react-icons';
import { PrinterIcon } from '@/components/ui/icons';

export interface EksposeDataPesertaRow {
  id: string;
  nama: string;
  nip?: string | null;
  jabatanPelatihan?: string | null;
  jabatanSaatIni?: string | null;
  instansi?: string | null;
  timNama?: string | null;
  hasProper?: boolean;
  wawancaraSelesaiAt?: string | null;
  filledNilai?: number;
  isSelesai?: boolean;
  s_panjang?: number | null;
  s_tujuan?: number | null;
  s_manfaat?: number | null;
  w_menengah?: number | null;
  w_panjang?: number | null;
  w_tujuan?: number | null;
  w_manfaat?: number | null;
  w_komunikasi?: number | null;
  L?: number | null;
  M?: number | null;
  totalForm?: number | null;
  isSurveiKosong?: boolean;
  isWawancaraKosong?: boolean;
}

type StatusFilterValue = 'semua' | 'selesai' | 'draf' | 'belum_lengkap';

function formatSkorId(value: number | null | undefined): string {
  if (typeof value !== 'number' || Number.isNaN(value)) return '-';
  return value.toLocaleString('id-ID', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function konversiSurveiKeSkala100(skor: number | null | undefined): number | null {
  if (typeof skor !== 'number' || Number.isNaN(skor)) return null;
  return skor <= 4 ? skor * 25 : skor;
}

export default function EksposeDataTable({
  kegiatanId,
  kegiatanNama,
  peserta,
  onOpenPaparanSlide,
  onPrintPaparan,
  onDownloadPdfKeseluruhan,
  downloadingPdfKeseluruhan = false,
  isEvaluatorMode = false,
}: {
  kegiatanId: string;
  kegiatanNama: string;
  peserta: EksposeDataPesertaRow[];
  onOpenPaparanSlide?: () => void;
  onPrintPaparan?: () => void;
  onDownloadPdfKeseluruhan?: () => void;
  downloadingPdfKeseluruhan?: boolean;
  isEvaluatorMode?: boolean;
}) {
  const captionId = useId();
  const [searchInput, setSearchInput] = useState('');
  const [statusInput, setStatusInput] = useState<StatusFilterValue>('semua');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [appliedStatus, setAppliedStatus] = useState<StatusFilterValue>('semua');

  const handleApplyFilter = (e: React.FormEvent) => {
    e.preventDefault();
    setAppliedSearch(searchInput.trim());
    setAppliedStatus(statusInput);
  };

  const handleResetFilter = () => {
    setSearchInput('');
    setStatusInput('semua');
    setAppliedSearch('');
    setAppliedStatus('semua');
  };

  const filteredPeserta = useMemo(() => {
    const q = appliedSearch.toLowerCase();
    return peserta.filter((p) => {
      const selesai = Boolean(p.isSelesai);
      const belumLengkap = Boolean(p.isSurveiKosong || p.isWawancaraKosong);

      if (appliedStatus === 'selesai' && !selesai) return false;
      if (appliedStatus === 'draf' && selesai) return false;
      if (appliedStatus === 'belum_lengkap' && !belumLengkap) return false;

      if (!q) return true;
      return (
        String(p.nama || '').toLowerCase().includes(q) ||
        String(p.nip || '').toLowerCase().includes(q) ||
        String(p.instansi || '').toLowerCase().includes(q) ||
        String(p.timNama || '').toLowerCase().includes(q)
      );
    });
  }, [peserta, appliedSearch, appliedStatus]);

  const hasActiveFilter = appliedSearch !== '' || appliedStatus !== 'semua';
  const pdfReady = Boolean(onDownloadPdfKeseluruhan);

  return (
    <div className="space-y-5">
      {/* Aksi Utama Unduh PDF Ekspose Keseluruhan (Khusus Super Admin) */}
      {!isEvaluatorMode && (
        <div className="flex flex-col gap-1.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onDownloadPdfKeseluruhan}
              disabled={!pdfReady || peserta.length === 0 || downloadingPdfKeseluruhan}
              title={
                pdfReady
                  ? 'Unduh laporan PDF A4 landscape untuk seluruh peserta kegiatan'
                  : 'Generator PDF Landscape akan diaktifkan pada tahap Bagian C'
              }
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#087443] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#065E36] disabled:cursor-not-allowed disabled:opacity-55 sm:min-h-[40px]"
            >
              <DownloadIcon className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {downloadingPdfKeseluruhan
                  ? 'Menyiapkan PDF Ekspose...'
                  : 'Unduh PDF Ekspose Keseluruhan'}
              </span>
            </button>
            {!pdfReady && (
              <span className="inline-flex rounded-md border border-zinc-300 bg-zinc-50 px-2.5 py-1 text-[11px] font-medium text-zinc-700">
                Aktif di tahap Bagian C (PDF Landscape)
              </span>
            )}
          </div>
          <p className="text-xs text-zinc-600">
            PDF landscape berisi seluruh peserta kegiatan, tanpa filter pencarian atau status.
          </p>
        </div>
      )}

      {/* Header Ekspose Data */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-zinc-200 bg-white p-5 sm:flex-row sm:items-end">
        <div className="min-w-0">
          <Link
            href={
              isEvaluatorMode
                ? `/kegiatan/${kegiatanId}/pantau-wawancara`
                : `/kegiatan/${kegiatanId}`
            }
            className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-600 underline-offset-4 transition hover:text-[#087443] hover:underline"
          >
            <ArrowLeftIcon className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{isEvaluatorMode ? 'Kembali ke Pantau Wawancara' : 'Kembali ke kegiatan'}</span>
          </Link>
          <p className="mt-2.5 text-[11px] font-semibold uppercase tracking-wider text-[#087443]">
            Ekspose Data
          </p>
          <h2 className="mt-0.5 text-2xl font-semibold tracking-tight text-zinc-950">
            Hasil survei dan wawancara
          </h2>
          <p className="mt-1 text-sm text-zinc-600">{kegiatanNama}</p>
          {isEvaluatorMode && (
            <div className="mt-2">
              <span className="inline-flex rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-medium text-[#0E5A43]">
                Hanya peserta yang ditugaskan kepada tim Anda
              </span>
            </div>
          )}
        </div>

        {!isEvaluatorMode && (
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            {onOpenPaparanSlide && (
              <button
                type="button"
                onClick={onOpenPaparanSlide}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-[#087443] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#065E36] sm:min-h-[38px]"
              >
                <ReaderIcon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Paparan Slide</span>
              </button>
            )}
            {onPrintPaparan && (
              <button
                type="button"
                onClick={onPrintPaparan}
                disabled={peserta.length === 0}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3.5 py-2 text-xs font-medium text-zinc-900 transition hover:bg-zinc-100 disabled:cursor-not-allowed disabled:opacity-50 sm:min-h-[38px]"
              >
                <PrinterIcon className="h-3.5 w-3.5 text-zinc-700" />
                <span>PDF Paparan</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* Bar Pencarian & Filter */}
      <section className="rounded-2xl border border-zinc-200 bg-white p-5">
        <form
          onSubmit={handleApplyFilter}
          className="flex flex-col gap-2.5 lg:flex-row lg:items-center"
        >
          <div className="relative min-w-0 flex-1">
            <MagnifyingGlassIcon
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500"
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label="Cari nama, NIP, instansi, atau tim"
              value={searchInput}
              onChange={(e) => {
                const next = e.target.value;
                setSearchInput(next);
                setAppliedSearch(next.trim());
              }}
              placeholder="Cari nama, NIP, instansi, atau tim..."
              className="min-h-[42px] w-full rounded-lg border border-zinc-300 bg-white pl-9 pr-3 text-xs text-zinc-950 placeholder:text-zinc-500 focus:border-[#087443] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087443]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filter status data ekspose"
              value={statusInput}
              onChange={(e) => {
                const next = e.target.value as StatusFilterValue;
                setStatusInput(next);
                setAppliedStatus(next);
              }}
              className="min-h-[42px] rounded-lg border border-zinc-300 bg-white px-3 text-xs font-medium text-zinc-950 focus:border-[#087443] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087443]"
            >
              <option value="semua">Semua data ({peserta.length})</option>
              <option value="selesai">Selesai</option>
              <option value="draf">Draf / Belum selesai</option>
              <option value="belum_lengkap">Nilai belum lengkap</option>
            </select>

            <button
              type="submit"
              className="inline-flex min-h-[42px] items-center justify-center rounded-lg bg-[#087443] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#065E36]"
            >
              Tampilkan
            </button>

            <button
              type="button"
              onClick={handleResetFilter}
              disabled={!hasActiveFilter && searchInput === '' && statusInput === 'semua'}
              className="inline-flex min-h-[42px] items-center justify-center rounded-lg border border-zinc-300 bg-white px-3.5 py-2 text-xs font-medium text-zinc-900 transition hover:bg-zinc-100 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Reset
            </button>
          </div>
        </form>

        <p className="mt-3 text-xs text-zinc-600">
          Menampilkan <strong className="font-semibold text-zinc-950">{filteredPeserta.length}</strong>{' '}
          {filteredPeserta.length !== peserta.length ? `dari ${peserta.length} ` : ''}
          peserta. Nilai survei dikonversi dari skala 1–4 menjadi skala 25–100 agar dapat
          dibandingkan dengan wawancara.
        </p>
      </section>

      {/* Tabel 13 Kolom Ekspose Data */}
      <section className="overflow-hidden rounded-2xl border border-zinc-200 bg-white">
        {peserta.length === 0 ? (
          <div className="p-8 text-center">
            <p className="text-sm font-semibold text-zinc-950">Belum ada peserta pada kegiatan ini</p>
            <p className="mt-1 text-xs text-zinc-600">
              Impor file Excel Form Penilaian dan Olah Data Survei untuk menampilkan tabel Ekspose Data.
            </p>
            <Link
              href={`/kegiatan/${kegiatanId}/input-data`}
              className="mt-4 inline-flex min-h-[40px] items-center rounded-lg bg-[#087443] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#065E36]"
            >
              Buka Menu Impor Excel
            </Link>
          </div>
        ) : filteredPeserta.length === 0 ? (
          <div className="p-8 text-center">
            <p className="text-sm font-semibold text-zinc-950">
              Tidak ada peserta yang cocok dengan filter saat ini
            </p>
            <p className="mt-1 text-xs text-zinc-600">
              Ubah kata kunci pencarian atau pilih &ldquo;Semua data&rdquo; untuk menampilkan seluruh peserta.
            </p>
            <button
              type="button"
              onClick={handleResetFilter}
              className="mt-4 inline-flex min-h-[40px] items-center rounded-lg border border-zinc-500 bg-white px-4 py-2 text-xs font-semibold text-zinc-950 transition hover:bg-zinc-100"
            >
              Reset Filter
            </button>
          </div>
        ) : (
          <div
            tabIndex={0}
            role="region"
            aria-labelledby={captionId}
            className="overflow-x-auto focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-zinc-950"
          >
            <table className="min-w-[980px] w-full border-collapse text-left text-xs">
              <caption id={captionId} className="sr-only">
                Tabel Ekspose Data 13 kolom: perbandingan nilai hasil survei dan hasil wawancara seluruh peserta {kegiatanNama}
              </caption>
              <thead className="sticky top-0 z-10 bg-sky-50 text-[11px] font-semibold uppercase tracking-wide text-slate-600">
                <tr className="border-b border-zinc-200">
                  <th
                    scope="col"
                    rowSpan={2}
                    className="w-10 border-r border-zinc-200/80 px-2 py-2.5 text-center align-middle"
                  >
                    No.
                  </th>
                  <th
                    scope="col"
                    rowSpan={2}
                    className="min-w-[195px] max-w-[235px] border-r border-zinc-200/80 px-2.5 py-2.5 align-middle"
                  >
                    Peserta &amp; Jabatan
                  </th>
                  <th
                    scope="col"
                    rowSpan={2}
                    className="min-w-[110px] border-r border-zinc-200 px-2 py-2.5 align-middle"
                  >
                    Tim / Status
                  </th>
                  <th
                    scope="colgroup"
                    colSpan={4}
                    className="border-b border-r border-zinc-200 bg-sky-50 px-2.5 py-2 text-left text-[#0C4A6E]"
                  >
                    Hasil Survei
                  </th>
                  <th
                    scope="colgroup"
                    colSpan={7}
                    className="border-b border-zinc-200 bg-emerald-50 px-2.5 py-2 text-left text-[#0E5A43]"
                  >
                    Hasil Wawancara
                  </th>
                </tr>
                <tr className="border-b border-zinc-300 text-[10px] leading-tight">
                  <th scope="col" className="bg-sky-50/70 px-2 py-2 text-right text-slate-600">
                    Jangka Panjang
                  </th>
                  <th scope="col" className="bg-sky-50/70 px-2 py-2 text-right text-slate-600">
                    Seluruh Tujuan
                  </th>
                  <th scope="col" className="bg-sky-50/70 px-2 py-2 text-right text-slate-600">
                    Manfaat
                  </th>
                  <th
                    scope="col"
                    className="border-r border-zinc-200 bg-sky-50/70 px-2 py-2 text-right text-[#1D4ED8]"
                  >
                    Rerata
                  </th>
                  <th scope="col" className="bg-sky-50/70 px-2 py-2 text-right text-slate-600">
                    Jangka Menengah
                  </th>
                  <th scope="col" className="bg-sky-50/70 px-2 py-2 text-right text-slate-600">
                    Jangka Panjang
                  </th>
                  <th scope="col" className="bg-sky-50/70 px-2 py-2 text-right text-slate-600">
                    Seluruh Tujuan
                  </th>
                  <th scope="col" className="bg-sky-50/70 px-2 py-2 text-right text-slate-600">
                    Manfaat
                  </th>
                  <th scope="col" className="bg-sky-50/70 px-2 py-2 text-right text-slate-600">
                    Komunikasi
                  </th>
                  <th scope="col" className="bg-sky-50/70 px-2 py-2 text-right text-[#087443]">
                    Ekspose
                  </th>
                  <th scope="col" className="bg-sky-50/70 px-2.5 py-2 text-right text-zinc-950">
                    Akhir Berbobot
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200">
                {filteredPeserta.map((p, index) => {
                  const surveiPanjang = konversiSurveiKeSkala100(p.s_panjang);
                  const surveiTujuan = konversiSurveiKeSkala100(p.s_tujuan);
                  const surveiManfaat = konversiSurveiKeSkala100(p.s_manfaat);
                  const filledCount = typeof p.filledNilai === 'number' ? p.filledNilai : 0;
                  const jabatanText = p.jabatanSaatIni || p.jabatanPelatihan || null;
                  const metaLine = [p.nip || null, p.instansi || null].filter(Boolean).join(' · ');

                  return (
                    <tr
                      key={p.id}
                      className="transition-colors hover:bg-slate-50"
                    >
                      <td className="border-r border-zinc-100 px-2 py-3 text-center text-zinc-600 tabular-nums align-top">
                        {index + 1}
                      </td>
                      <th
                        scope="row"
                        className="max-w-[235px] border-r border-zinc-100 px-2.5 py-3 text-left font-normal align-top"
                      >
                        <div className="font-bold text-[#0E5A43] leading-snug">{p.nama}</div>
                        {jabatanText && (
                          <div className="mt-1 text-xs font-bold text-zinc-900 leading-snug">
                            {jabatanText}
                          </div>
                        )}
                        {metaLine && (
                          <div className="mt-0.5 text-[11.5px] leading-snug text-zinc-500 tabular-nums">
                            {metaLine}
                          </div>
                        )}
                      </th>
                      <td className="border-r border-zinc-200 px-2 py-3 align-top">
                        <span
                          className={`inline-flex max-w-[130px] items-center justify-center rounded-lg border px-2.5 py-1 text-center text-[11px] font-bold uppercase leading-tight ${
                            p.timNama
                              ? 'border-emerald-600 bg-emerald-50 text-[#0E5A43]'
                              : 'border-slate-300 bg-slate-100 text-slate-700'
                          }`}
                        >
                          {p.timNama || 'Belum Dibagi'}
                        </span>
                        <div className="mt-1.5 text-[11px] text-zinc-600">
                          {p.isSelesai ? (
                            <span className="font-semibold text-[#0E5A43]">Selesai</span>
                          ) : (
                            <span className="font-semibold text-amber-800">
                              Draf · {filledCount}/5
                              {p.hasProper === false ? ' · Belum Proper' : ''}
                            </span>
                          )}
                        </div>
                      </td>

                      {/* HASIL SURVEI */}
                      <td className="px-2 py-3 text-right text-zinc-800 tabular-nums align-middle">
                        {formatSkorId(surveiPanjang)}
                      </td>
                      <td className="px-2 py-3 text-right text-zinc-800 tabular-nums align-middle">
                        {formatSkorId(surveiTujuan)}
                      </td>
                      <td className="px-2 py-3 text-right text-zinc-800 tabular-nums align-middle">
                        {formatSkorId(surveiManfaat)}
                      </td>
                      <td className="border-r border-zinc-200 px-2 py-3 text-right font-bold text-[#1D4ED8] tabular-nums align-middle">
                        {formatSkorId(p.L)}
                      </td>

                      {/* HASIL WAWANCARA */}
                      <td className="px-2 py-3 text-right text-zinc-800 tabular-nums align-middle">
                        {formatSkorId(p.w_menengah)}
                      </td>
                      <td className="px-2 py-3 text-right text-zinc-800 tabular-nums align-middle">
                        {formatSkorId(p.w_panjang)}
                      </td>
                      <td className="px-2 py-3 text-right text-zinc-800 tabular-nums align-middle">
                        {formatSkorId(p.w_tujuan)}
                      </td>
                      <td className="px-2 py-3 text-right text-zinc-800 tabular-nums align-middle">
                        {formatSkorId(p.w_manfaat)}
                      </td>
                      <td className="px-2 py-3 text-right text-zinc-800 tabular-nums align-middle">
                        {formatSkorId(p.w_komunikasi)}
                      </td>
                      <td className="px-2 py-3 text-right font-bold text-[#087443] tabular-nums align-middle">
                        {formatSkorId(p.M)}
                      </td>
                      <td className="px-2.5 py-3 text-right font-bold text-zinc-950 tabular-nums align-middle">
                        {formatSkorId(p.totalForm)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
