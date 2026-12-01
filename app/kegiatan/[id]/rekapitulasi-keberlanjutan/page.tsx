'use client';

import React, { useEffect, useState } from 'react';
import { DownloadIcon, ReloadIcon } from '@radix-ui/react-icons';
import { StatusBanner } from '@/components/ui/status-banner';
import { Skeleton } from '@/components/ui/skeleton';
import { fetchJsonWithCache, getClientCache } from '@/lib/client-cache';
import {
  CLIENT_NETWORK_ERROR_MESSAGE,
  formatClientErrorMessage,
  isBrowserOffline,
  parseApiErrorFromResponse,
} from '@/lib/client-error';
import type { RekapKeberlanjutanResponse } from '@/lib/rekapitulasi-keberlanjutan';

function formatPctId(val: number | null): string {
  if (typeof val !== 'number' || Number.isNaN(val)) return '-';
  return `${val.toLocaleString('id-ID', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}%`;
}

export default function RekapitulasiKeberlanjutanPage({
  params,
}: {
  params: { id: string };
}) {
  const apiUrl = `/api/kegiatan/${params.id}/rekapitulasi-keberlanjutan`;
  const cached = getClientCache<{ success: boolean; data?: RekapKeberlanjutanResponse }>(apiUrl);

  const [data, setData] = useState<RekapKeberlanjutanResponse | null>(
    cached?.data?.data ?? null
  );
  const [loading, setLoading] = useState(!cached?.data?.data);
  const [error, setError] = useState<string | null>(null);
  const [downloadingPdf, setDownloadingPdf] = useState(false);

  const loadData = async (options?: { force?: boolean; silent?: boolean }) => {
    try {
      if (!options?.silent) setLoading(true);
      setError(null);
      const { data: json } = await fetchJsonWithCache<{
        success: boolean;
        data?: RekapKeberlanjutanResponse;
        error?: string;
      }>(apiUrl, { force: options?.force });

      if (!json.success || !json.data) {
        if (!options?.silent) {
          setError(
            json.error || 'Gagal memuat rekapitulasi keberlanjutan. Coba muat ulang halaman.'
          );
        }
        return;
      }
      setData(json.data);
    } catch (err: unknown) {
      if (!options?.silent) {
        setError(
          formatClientErrorMessage(
            err,
            'Gagal memuat rekapitulasi keberlanjutan. Coba muat ulang halaman.'
          )
        );
      }
    } finally {
      if (!options?.silent) setLoading(false);
    }
  };

  useEffect(() => {
    const existing = getClientCache<{ success: boolean; data?: RekapKeberlanjutanResponse }>(
      apiUrl
    );
    if (existing?.data?.data) {
      void loadData({ force: true, silent: true });
    } else {
      void loadData();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.id]);

  const handleDownloadPdf = async () => {
    if (isBrowserOffline()) {
      setError(CLIENT_NETWORK_ERROR_MESSAGE);
      return;
    }
    try {
      setDownloadingPdf(true);
      setError(null);
      const res = await fetch(
        `/api/kegiatan/${encodeURIComponent(params.id)}/rekapitulasi-keberlanjutan/pdf`,
        { cache: 'no-store' }
      );
      if (!res.ok) {
        throw await parseApiErrorFromResponse(res);
      }
      const blob = await res.blob();
      const disposition = res.headers.get('Content-Disposition') || '';
      const match = /filename="([^"]+)"/i.exec(disposition);
      const filename = match?.[1] || `Rekapitulasi-Keberlanjutan-${params.id}.pdf`;
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1500);
    } catch (err: unknown) {
      setError(
        formatClientErrorMessage(
          err,
          'Gagal mengunduh PDF Rekapitulasi Keberlanjutan. Silakan coba lagi.'
        )
      );
    } finally {
      setDownloadingPdf(false);
    }
  };

  return (
    <div className="space-y-5 pb-12">
      {/* Header Rekapitulasi Keberlanjutan */}
      <section className="space-y-3 rounded-2xl border border-zinc-200 bg-white p-5 sm:p-6 shadow-[0_1px_2px_rgba(9,9,11,0.04)]">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
          <div className="space-y-2">
            <h2 className="text-xl font-bold tracking-tight text-zinc-950">
              Rekapitulasi keberlanjutan
            </h2>
            <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-600">
              {data ? (
                <>
                  <span className="font-semibold text-zinc-900">{data.kegiatan.nama}</span>
                  <span className="inline-flex items-center rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-[#0E5A43]">
                    {data.scopeLabel}
                    {data.viewerRole === 'EVALUATOR' && data.timNames.length > 0
                      ? ` (${data.timNames.join(', ')})`
                      : ''}
                  </span>
                </>
              ) : (
                <span>Memuat cakupan peserta...</span>
              )}
            </div>
          </div>

          <button
            type="button"
            disabled={loading || !data || data.totalPeserta === 0 || downloadingPdf}
            onClick={() => void handleDownloadPdf()}
            className="inline-flex min-h-[42px] shrink-0 items-center justify-center gap-2 rounded-xl bg-[#087443] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#065E36] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {downloadingPdf ? (
              <ReloadIcon className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <DownloadIcon className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>{downloadingPdf ? 'Menyiapkan PDF...' : 'Unduh PDF Rekapitulasi'}</span>
          </button>
        </div>

        <p className="text-xs leading-relaxed text-zinc-600">
          <strong className="text-[#0E5A43]">YA</strong> = masih berlanjut / tercapai,{' '}
          <strong className="text-[#991B1B]">TIDAK</strong> = tidak berlanjut / tidak tercapai.
          Data yang belum dikonfirmasi dipisahkan. Rerata persentase hanya memakai nilai terisi pada
          jawaban YA. Jawaban draf ikut rekap dan masih bersifat sementara.
        </p>
      </section>

      {error && (
        <StatusBanner
          tone="error"
          title="Perhatian"
          message={error}
          onDismiss={() => setError(null)}
        />
      )}

      {loading ? (
        <div className="space-y-4" aria-busy="true" aria-label="Memuat rekapitulasi keberlanjutan">
          {Array.from({ length: 5 }).map((_, idx) => (
            <div key={idx} className="space-y-3 rounded-2xl border border-zinc-200 bg-white p-5">
              <Skeleton className="h-5 w-48" />
              <Skeleton className="h-3 w-full" />
              <Skeleton className="h-3 w-full" />
              <Skeleton className="h-3 w-full" />
              <Skeleton className="h-4 w-80" />
            </div>
          ))}
        </div>
      ) : !data || data.totalPeserta === 0 ? (
        <div className="rounded-2xl border border-zinc-200 bg-white p-10 text-center">
          <p className="text-sm font-semibold text-zinc-950">Belum ada peserta untuk direkap</p>
          <p className="mt-1 text-xs text-zinc-600">
            Rekapitulasi keberlanjutan akan tampil setelah peserta ditugaskan dan penilaian wawancara
            mulai diisi.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {data.items.map((item) => {
            const denom = Math.max(1, item.totalPeserta);
            const yaPct = (item.ya / denom) * 100;
            const tidakPct = (item.tidak / denom) * 100;
            const belumPct = (item.belumDikonfirmasi / denom) * 100;

            return (
              <section
                key={item.kriteria}
                aria-labelledby={`rekap-judul-${item.kriteria}`}
                className="space-y-4 rounded-2xl border border-zinc-200 bg-white p-5 shadow-[0_1px_2px_rgba(9,9,11,0.04)] transition hover:border-emerald-300 sm:p-6"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3
                    id={`rekap-judul-${item.kriteria}`}
                    className="text-base font-bold text-zinc-950"
                  >
                    {item.judul}
                  </h3>
                  <span className="rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-[#0E5A43] tabular-nums">
                    Bobot {item.bobot}%
                  </span>
                </div>

                {/* 3 Bilah Proporsi Konfirmasi */}
                <div className="space-y-3">
                  <div>
                    <div className="mb-1 flex items-center justify-between text-xs">
                      <span className="font-medium text-[#0E5A43]">
                        YA:{' '}
                        <strong className="font-bold text-zinc-950 tabular-nums">
                          {item.ya} orang
                        </strong>
                      </span>
                      <span className="text-[11px] font-bold text-[#0E5A43] tabular-nums">
                        {Math.round(yaPct)}%
                      </span>
                    </div>
                    <div
                      aria-hidden="true"
                      className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100"
                    >
                      <div
                        className="h-full rounded-full bg-[#16805C] transition-all"
                        style={{ width: `${yaPct}%` }}
                      />
                    </div>
                  </div>

                  <div>
                    <div className="mb-1 flex items-center justify-between text-xs">
                      <span className="font-medium text-[#991B1B]">
                        TIDAK:{' '}
                        <strong className="font-bold text-zinc-950 tabular-nums">
                          {item.tidak} orang
                        </strong>
                      </span>
                      <span className="text-[11px] font-bold text-[#991B1B] tabular-nums">
                        {Math.round(tidakPct)}%
                      </span>
                    </div>
                    <div
                      aria-hidden="true"
                      className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100"
                    >
                      <div
                        className="h-full rounded-full bg-[#B94A48] transition-all"
                        style={{ width: `${tidakPct}%` }}
                      />
                    </div>
                  </div>

                  <div>
                    <div className="mb-1 flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-700">
                        Belum dikonfirmasi:{' '}
                        <strong className="font-bold text-zinc-900 tabular-nums">
                          {item.belumDikonfirmasi} orang
                        </strong>
                      </span>
                      <span className="text-[11px] font-semibold text-slate-600 tabular-nums">
                        {Math.round(belumPct)}%
                      </span>
                    </div>
                    <div
                      aria-hidden="true"
                      className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100"
                    >
                      <div
                        className="h-full rounded-full bg-[#64748B] transition-all"
                        style={{ width: `${belumPct}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* Ringkasan Rerata YA & Draf */}
                <div className="space-y-2 border-t border-zinc-200 pt-3.5 text-xs text-zinc-700">
                  <p>
                    Rerata persentase jawaban YA:{' '}
                    <strong className="font-bold text-[#087443] tabular-nums">
                      {formatPctId(item.rerataPersentaseYa)}
                    </strong>{' '}
                    ({item.yaDenganPersentase} dari {item.ya} jawaban YA memiliki persentase). Total{' '}
                    {item.totalPeserta} peserta; {item.jumlahDraf} jawaban masih draf.
                  </p>
                  <div className="flex flex-wrap items-center gap-2 text-[11px]">
                    <span className="font-semibold text-zinc-800">Sebaran persentase YA:</span>
                    <span className="inline-flex items-center rounded-md border border-red-200 bg-red-50 px-2 py-0.5 text-red-900">
                      0–25% · Kurang:{' '}
                      <strong className="ml-1 font-semibold tabular-nums">
                        {item.sebaranYa.kurang} orang
                      </strong>
                    </span>
                    <span className="inline-flex items-center rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 text-amber-900">
                      &gt;25–50% · Cukup:{' '}
                      <strong className="ml-1 font-semibold tabular-nums">
                        {item.sebaranYa.cukup} orang
                      </strong>
                    </span>
                    <span className="inline-flex items-center rounded-md border border-sky-200 bg-sky-50 px-2 py-0.5 text-sky-900">
                      &gt;50–75% · Baik:{' '}
                      <strong className="ml-1 font-semibold tabular-nums">
                        {item.sebaranYa.baik} orang
                      </strong>
                    </span>
                    <span className="inline-flex items-center rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[#0E5A43]">
                      &gt;75–100% · Sangat Baik:{' '}
                      <strong className="ml-1 font-semibold tabular-nums">
                        {item.sebaranYa.sangatBaik} orang
                      </strong>
                    </span>
                  </div>
                </div>
              </section>
            );
          })}

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-zinc-200 pt-3 text-[11px] text-zinc-600">
            <span>Ekspose · Evaluasi Pasca Pelatihan</span>
            <span>Nilai kosong: belum dinilai. Nilai 0: nilai sah yang ikut dihitung.</span>
          </div>
        </div>
      )}
    </div>
  );
}
