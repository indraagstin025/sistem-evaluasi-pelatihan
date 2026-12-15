'use client';
import { dokumenSimulasi, kegiatanDemo } from '@/lib/simulasi';

import React, { Suspense, useDeferredValue, useEffect, useId, useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  CheckCircledIcon,
  DownloadIcon,
  ExternalLinkIcon,
  Link2Icon,
  MagnifyingGlassIcon,
  ReloadIcon,
} from '@radix-ui/react-icons';
import { StatusBanner } from '@/components/ui/status-banner';
import { TablePagination } from '@/components/ui/table-pagination';
import { Skeleton } from '@/components/ui/skeleton';
import {
  fetchJsonWithCache,
  getClientCache,
  invalidateKegiatanCache,
} from '@/lib/client-cache';
import {
  apiFetchJson,
  CLIENT_NETWORK_ERROR_MESSAGE,
  formatClientErrorMessage,
  isBrowserOffline,
  parseApiErrorFromResponse,
} from '@/lib/client-error';

function getInitials(nama: string): string {
  const clean = String(nama || '').trim();
  if (!clean) return 'PS';
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  const first = parts[0].replace(/[^a-zA-Z0-9]/g, '');
  const second = parts[1].replace(/[^a-zA-Z0-9]/g, '');
  const combined = `${first[0] || ''}${second[0] || ''}`.toUpperCase();
  return combined || clean.slice(0, 2).toUpperCase();
}

function formatSkorId(value: number | null | undefined): string {
  if (typeof value !== 'number' || Number.isNaN(value)) return '-';
  return value.toLocaleString('id-ID', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function formatTimestamp(iso?: string | null): string | null {
  if (!iso) return null;
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return null;
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())} ${pad(
    dt.getHours()
  )}:${pad(dt.getMinutes())}:${pad(dt.getSeconds())}`;
}

type PantauStatusFilter =
  | 'semua'
  | 'selesai'
  | 'belum'
  | 'sudah_proper'
  | 'belum_proper'
  | 'ada_kosong';

const VALID_STATUS_FILTERS: PantauStatusFilter[] = [
  'semua',
  'selesai',
  'belum',
  'sudah_proper',
  'belum_proper',
  'ada_kosong',
];

function parseStatusFilterParam(raw: string | null): PantauStatusFilter {
  if (raw && (VALID_STATUS_FILTERS as string[]).includes(raw)) {
    return raw as PantauStatusFilter;
  }
  return 'semua';
}

function PantauWawancaraContent({
  params,
}: {
  params: { id: string };
}) {
  const searchParams = useSearchParams();
  const statusParam = searchParams.get('status');
  const tableCaptionId = useId();
  const apiUrl = `/api/kegiatan/${params.id}/pantau-wawancara`;
  const cached = getClientCache<{ success: boolean; data: any }>(apiUrl);

  const [viewerRole, setViewerRole] = useState<'SUPER_ADMIN' | 'EVALUATOR'>(
    cached?.data?.data?.viewerRole === 'EVALUATOR' ? 'EVALUATOR' : 'SUPER_ADMIN'
  );
  const [kegiatanInfo, setKegiatanInfo] = useState<{
    nama: string;
    penyelenggara: string;
    lokasi: string;
  } | null>(cached?.data?.data?.kegiatan ?? null);
  const [ringkasan, setRingkasan] = useState<{
    totalPeserta: number;
    wawancaraSelesai: number;
    rerataSurvei: number | null;
    rerataAkhirBerbobot: number | null;
  } | null>(cached?.data?.data?.ringkasan ?? null);
  const [syncedAt, setSyncedAt] = useState<string | null>(cached?.data?.data?.syncedAt ?? null);
  const [teams, setTeams] = useState<any[]>(cached?.data?.data?.teams ?? []);
  const [peserta, setPeserta] = useState<any[]>(cached?.data?.data?.peserta ?? []);
  const [loading, setLoading] = useState(!cached?.data?.data);
  const [error, setError] = useState<string | null>(null);

  const [linkDrafts, setLinkDrafts] = useState<Record<string, string>>(() => {
    const drafts: Record<string, string> = {};
    for (const t of cached?.data?.data?.teams || []) {
      drafts[t.id] = t.linkMeeting || '';
    }
    return drafts;
  });
  const [savingTimId, setSavingTimId] = useState<string | null>(null);
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);
  const [downloadingPdfId, setDownloadingPdfId] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const deferredSearch = useDeferredValue(search);
  const [teamFilter, setTeamFilter] = useState<string>('semua');
  const [statusFilter, setStatusFilter] = useState<PantauStatusFilter>(() =>
    parseStatusFilterParam(statusParam)
  );
  const [page, setPage] = useState(1);
  const pageSize = 10;

  useEffect(() => {
    if (statusParam) {
      setStatusFilter(parseStatusFilterParam(statusParam));
      setPage(1);
    }
  }, [statusParam]);

  const loadData = async (options?: { force?: boolean; silent?: boolean }) => {
    try {
      if (!options?.silent) setLoading(true);
      setError(null);
      const { data: json } = await fetchJsonWithCache<{
        success: boolean;
        data?: any;
        error?: string;
      }>(apiUrl, { force: options?.force });
      if (!json.success) {
        if (!options?.silent) {
          setError(
            json.error || 'Gagal memuat pemantauan wawancara. Coba muat ulang halaman.'
          );
        }
        return;
      }
      setViewerRole(json.data?.viewerRole === 'EVALUATOR' ? 'EVALUATOR' : 'SUPER_ADMIN');
      setKegiatanInfo(json.data?.kegiatan ?? null);
      setRingkasan(json.data?.ringkasan ?? null);
      setSyncedAt(json.data?.syncedAt ?? null);
      setTeams(json.data?.teams || []);
      setPeserta(json.data?.peserta || []);
      const drafts: Record<string, string> = {};
      for (const t of json.data?.teams || []) {
        drafts[t.id] = t.linkMeeting || '';
      }
      setLinkDrafts(drafts);
    } catch (err: any) {
      if (!options?.silent) {
        setError(
          formatClientErrorMessage(
            err,
            'Gagal memuat pemantauan wawancara. Coba muat ulang halaman.'
          )
        );
      }
    } finally {
      if (!options?.silent) setLoading(false);
    }
  };

  useEffect(() => {
    const existing = getClientCache<{ success: boolean; data: any }>(apiUrl);
    if (existing?.data?.data) {
      void loadData({ force: true, silent: true });
    } else {
      void loadData();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.id]);

  const handleSaveMeetingLink = async (timId: string) => {
    try {
      setSavingTimId(timId);
      setError(null);
      setSaveFeedback(null);
      const json = await apiFetchJson<{ success: boolean; error?: string }>(
        `/api/kegiatan/${params.id}/pantau-wawancara`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            timId,
            linkMeeting: (linkDrafts[timId] || '').trim() || null,
          }),
          fallbackError: 'Gagal memperbarui tautan meeting. Periksa tautan, lalu coba lagi.',
        }
      );
      if (!json.success) {
        setError(
          json.error || 'Gagal memperbarui tautan meeting. Periksa tautan, lalu coba lagi.'
        );
        return;
      }
      invalidateKegiatanCache(params.id);
      setSaveFeedback('Tautan meeting tim berhasil diperbarui.');
      await loadData({ force: true, silent: true });
    } catch (err: unknown) {
      setError(
        formatClientErrorMessage(
          err,
          'Gagal memperbarui tautan meeting. Periksa tautan, lalu coba lagi.'
        )
      );
    } finally {
      setSavingTimId(null);
    }
  };

  const handleDownloadPesertaPdf = async (pesertaId: string, pesertaNama: string) => {
    if (isBrowserOffline()) {
      setError(CLIENT_NETWORK_ERROR_MESSAGE);
      return;
    }
    try {
      setDownloadingPdfId(pesertaId);
      setError(null);
      const res = await fetch(
        `/api/ekspose/pdf?kegiatanId=${encodeURIComponent(params.id)}&pesertaId=${encodeURIComponent(pesertaId)}`,
        { cache: 'no-store' }
      );
      if (!res.ok) {
        throw await parseApiErrorFromResponse(res);
      }
      const blob = await res.blob();
      const disposition = res.headers.get('Content-Disposition') || '';
      const match = /filename="([^"]+)"/i.exec(disposition);
      const fallbackName = `Ekspose-${pesertaNama.replace(/[^a-zA-Z0-9]+/g, '-').slice(0, 48)}.pdf`;
      const filename = match?.[1] || fallbackName;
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
          `Gagal mengunduh PDF laporan untuk ${pesertaNama}. Silakan coba lagi.`
        )
      );
    } finally {
      setDownloadingPdfId(null);
    }
  };

  const isSelesaiLengkap = (p: any) => Boolean(p.hasProper && p.wawancaraSelesaiAt);

  const isEvaluator = viewerRole === 'EVALUATOR';

  const filtered = useMemo(() => {
    const q = deferredSearch.trim().toLowerCase();
    return peserta.filter((p) => {
      if (!isEvaluator && teamFilter !== 'semua' && p.timId !== teamFilter) {
        return false;
      }
      const selesai = isSelesaiLengkap(p);
      if (statusFilter === 'selesai' && !selesai) return false;
      if (statusFilter === 'belum' && selesai) return false;
      if (statusFilter === 'sudah_proper' && !p.hasProper) return false;
      if (statusFilter === 'belum_proper' && p.hasProper) return false;
      if (
        statusFilter === 'ada_kosong' &&
        !(typeof p.filledNilai === 'number' && p.filledNilai < 5)
      ) {
        return false;
      }
      if (!q) return true;
      return (
        String(p.nama || '').toLowerCase().includes(q) ||
        String(p.nip || '').toLowerCase().includes(q) ||
        String(p.instansi || '').toLowerCase().includes(q) ||
        String(p.timNama || '').toLowerCase().includes(q) ||
        String(p.evaluatorNama || '').toLowerCase().includes(q) ||
        String(p.properJudul || '').toLowerCase().includes(q)
      );
    });
  }, [peserta, deferredSearch, statusFilter, teamFilter, isEvaluator]);

  const selesaiCount = peserta.filter((p) => isSelesaiLengkap(p)).length;
  const simulasi = (p: any) => p.hasProper && (kegiatanDemo(kegiatanInfo?.nama) || dokumenSimulasi(p.properDokumenNama));
  const simulasiCount = peserta.filter(simulasi).length;
  const properCount = peserta.filter((p) => Boolean(p.hasProper)).length;
  const adaKosongCount = peserta.filter(
    (p) => typeof p.filledNilai === 'number' && p.filledNilai < 5
  ).length;
  const pagedPeserta = filtered.slice((page - 1) * pageSize, page * pageSize);
  const meetingTeams = teams.filter((t) => Boolean(t.linkMeeting));
  const syncedClock = syncedAt
    ? new Date(syncedAt).toLocaleTimeString('id-ID', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false,
      })
    : null;
  const selesaiPct =
    peserta.length > 0 ? Math.round((selesaiCount / peserta.length) * 100) : 0;

  return (
    <div className="space-y-6">
      {error && <StatusBanner tone="error" title="Perhatian" message={error} />}
      {saveFeedback && (
        <StatusBanner
          tone="success"
          title="Berhasil"
          message={saveFeedback}
          onDismiss={() => setSaveFeedback(null)}
        />
      )}

      {isEvaluator ? (
        <>
          {/* Pintasan Cepat Evaluator */}
          <div className="grid gap-3 md:grid-cols-2">
            <div className="rounded-2xl border border-zinc-200 bg-white p-4 space-y-2">
              <Link
                href={`/kegiatan/${params.id}/ekspose`}
                className="inline-flex min-h-[38px] items-center justify-center rounded-xl bg-[#087443] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#065E36]"
              >
                Buka tabel ekspose data
              </Link>
              <p className="text-xs text-zinc-600">
                Lihat hasil survei dan wawancara peserta yang ditugaskan kepada tim Anda.
              </p>
            </div>

            <div className="rounded-2xl border border-zinc-200 bg-white p-4 space-y-2">
              <Link
                href={`/kegiatan/${params.id}/hasil-survei`}
                className="inline-flex min-h-[38px] items-center justify-center rounded-xl border border-emerald-600 bg-white px-4 py-2 text-xs font-semibold text-[#087443] transition hover:bg-emerald-50"
              >
                Lihat hasil survei tim &amp; grafik
              </Link>
              <p className="text-xs text-zinc-600">
                Ringkasan tiga indikator survei, grafik capaian, dan status pengisian alumni serta
                atasan untuk peserta tim Anda.
              </p>
            </div>
          </div>

          {/* Header Tim Evaluator */}
          <section className="space-y-2.5">
            {teams.length > 0 && (
              <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-600">
                {teams.map((t) => t.namaTim).join(' · ')}
              </p>
            )}
            <h2 className="text-xl font-semibold tracking-tight text-zinc-950">
              {kegiatanInfo?.nama || 'Pantau Wawancara Tim'}
            </h2>
            {kegiatanInfo && (
              <p className="text-xs text-zinc-600">
                {kegiatanInfo.penyelenggara} · {kegiatanInfo.lokasi}
              </p>
            )}
            <div className="flex flex-wrap items-center gap-2.5 pt-0.5">
              <span className="inline-flex rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-[#0E5A43]">
                Peserta yang ditugaskan ke tim Anda
              </span>
              {syncedClock && (
                <span className="text-[11px] text-zinc-600 tabular-nums">
                  Tersinkron {syncedClock}
                </span>
              )}
              {meetingTeams.map((t) => (
                <a
                  key={t.id}
                  href={t.linkMeeting}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-emerald-300 bg-white px-2.5 py-1 text-[11px] font-medium text-[#0E5A43] transition hover:bg-emerald-50"
                >
                  <ExternalLinkIcon className="h-3 w-3" aria-hidden="true" />
                  <span>Buka Meeting {t.namaTim}</span>
                </a>
              ))}
            </div>
          </section>

          {/* 4 Kartu Statistik Tim Evaluator */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-zinc-200 bg-white p-5">
              <p className="text-xs font-medium text-zinc-600">Peserta</p>
              <p className="mt-2 text-2xl font-bold text-zinc-950 tabular-nums">
                {ringkasan?.totalPeserta ?? peserta.length}
              </p>
              <p className="mt-1 text-[11px] text-zinc-600">Dalam lingkup akses Anda</p>
            </div>

            <div className="rounded-2xl border border-zinc-200 bg-white p-5">
              <p className="text-xs font-medium text-zinc-600">Wawancara selesai</p>
              <p className="mt-2 text-2xl font-bold text-[#087443] tabular-nums">
                {selesaiCount}
                <span className="ml-1 text-sm font-normal text-zinc-600">
                  / {peserta.length}
                </span>
              </p>
              <div
                aria-hidden="true"
                className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-slate-100"
              >
                <div
                  className="h-full rounded-full bg-[#087443] transition-all"
                  style={{ width: `${selesaiPct}%` }}
                />
              </div>
            </div>

            <div className="rounded-2xl border border-zinc-200 bg-white p-5">
              <p className="text-xs font-medium text-zinc-600">Rerata survei</p>
              <p className="mt-2 text-2xl font-bold text-zinc-950 tabular-nums">
                {formatSkorId(ringkasan?.rerataSurvei)}
              </p>
              <p className="mt-1 text-[11px] text-zinc-600">Tiga indikator · skala 0–100</p>
            </div>

            <div className="rounded-2xl border border-zinc-200 bg-white p-5">
              <p className="text-xs font-medium text-zinc-600">Rerata akhir berbobot</p>
              <p className="mt-2 text-2xl font-bold text-zinc-950 tabular-nums">
                {formatSkorId(ringkasan?.rerataAkhirBerbobot)}
              </p>
              <p className="mt-1 text-[11px] text-zinc-600">
                Dari peserta dengan lima nilai terisi
              </p>
            </div>
          </div>
        </>
      ) : (
        /* Ringkasan & Tautan Meeting Daring (Khusus Super Admin) */
        <section className="rounded-2xl border border-zinc-200 bg-white p-5">
        <div className="flex flex-col justify-between gap-2 border-b border-zinc-200 pb-3.5 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-base font-semibold text-zinc-950">
              Tautan Meeting Daring
            </h2>
            <p className="mt-0.5 text-xs text-zinc-600">
              Boleh dikosongkan. Isi tautan Zoom atau Google Meet tiap tim; bila kosong, hanya tombol
              formulir wawancara dan unduh laporan yang tampil.
            </p>
          </div>
          <div className="text-xs font-medium text-zinc-700">
            Wawancara selesai:{' '}
            <strong className="text-zinc-950">
              {selesaiCount} dari {peserta.length} peserta
            </strong>{' '}
            · Dokumen Proper tercatat{' '}
            <strong className="text-zinc-950">
              {properCount} dari {peserta.length} peserta · {simulasiCount} simulasi · {properCount - simulasiCount} tanpa penanda simulasi
            </strong>
          </div>
        </div>

        {loading ? (
          <div className="mt-4 grid gap-3 lg:grid-cols-3" aria-busy="true" aria-label="Memuat daftar tim">
            {Array.from({ length: 3 }).map((_, idx) => (
              <Skeleton key={idx} className="h-24 w-full rounded-xl" />
            ))}
          </div>
        ) : teams.length === 0 ? (
          <div className="py-6 text-xs text-zinc-600">
            Belum ada tim. Buat tim dulu di menu Pembagian Tim.
          </div>
        ) : (
          <div className="mt-4 grid gap-3 lg:grid-cols-3">
            {teams.map((tim) => (
              <div
                key={tim.id}
                className="space-y-2.5 rounded-xl border border-zinc-200 bg-zinc-50 p-3.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-semibold text-zinc-950">{tim.namaTim}</p>
                    <p className="text-[11px] text-zinc-600">
                      {tim.evaluator?.nama || 'Belum ada evaluator'} ({tim._count?.peserta || 0}{' '}
                      peserta)
                    </p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <input
                    type="url"
                    aria-label={`Tautan meeting daring ${tim.namaTim}`}
                    value={linkDrafts[tim.id] || ''}
                    onChange={(e) =>
                      setLinkDrafts((prev) => ({ ...prev, [tim.id]: e.target.value }))
                    }
                    placeholder="https://zoom.us/j/..."
                    className="min-h-[38px] w-full rounded-xl border border-zinc-300 bg-white px-2.5 text-xs text-zinc-950 placeholder:text-zinc-500 focus:border-[#087443] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087443]"
                  />
                  <button
                    type="button"
                    disabled={savingTimId === tim.id}
                    onClick={() => handleSaveMeetingLink(tim.id)}
                    className="min-h-[38px] shrink-0 rounded-xl bg-[#087443] px-3 text-xs font-semibold text-white transition hover:bg-[#065E36] disabled:opacity-50"
                  >
                    {savingTimId === tim.id ? '...' : 'Simpan'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
      )}

      {/* Tabel Pantau Wawancara per Peserta */}
      <section className="rounded-2xl border border-zinc-200 bg-white p-5">
        <div className="flex flex-col justify-between gap-3 border-b border-zinc-200 pb-4 lg:flex-row lg:items-center">
          <div>
            <h2 className="text-base font-semibold text-zinc-950">
              Pantau Nilai &amp; Status Wawancara Peserta
            </h2>
            <p className="mt-0.5 text-xs text-zinc-600">
              Ringkasan nilai Survei (L), Wawancara Ekspose (M), dan Nilai Akhir Berbobot tiap
              peserta. Klik <strong>Buka Form</strong> untuk melihat atau melengkapi penilaian.
            </p>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
            <div className="relative">
              <MagnifyingGlassIcon
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500"
                aria-hidden="true"
              />
              <input
                type="search"
                aria-label="Cari peserta, NIP, instansi, tim, atau evaluator"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Cari peserta, NIP, tim..."
                className="min-h-[40px] w-full rounded-xl border border-zinc-300 bg-white pl-9 pr-3 text-xs text-zinc-950 placeholder:text-zinc-500 focus:border-[#087443] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087443] sm:w-52"
              />
            </div>

            {!isEvaluator && teams.length > 1 && (
              <select
                value={teamFilter}
                onChange={(e) => {
                  setTeamFilter(e.target.value);
                  setPage(1);
                }}
                aria-label="Filter tim evaluator"
                className="min-h-[40px] rounded-xl border border-zinc-300 bg-white px-3 text-xs font-medium text-zinc-950 focus:border-[#087443] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087443]"
              >
                <option value="semua">Semua Tim</option>
                {teams.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.namaTim}
                  </option>
                ))}
              </select>
            )}

            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as PantauStatusFilter);
                setPage(1);
              }}
              aria-label="Filter status wawancara"
              className="min-h-[40px] rounded-xl border border-zinc-300 bg-white px-3 text-xs font-medium text-zinc-950 focus:border-[#087443] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087443]"
            >
              <option value="semua">Semua ({peserta.length} peserta)</option>
              <option value="selesai">Wawancara Selesai ({selesaiCount})</option>
              <option value="belum">
                Belum Selesai ({peserta.length - selesaiCount})
              </option>
              <option value="ada_kosong">Ada Nilai Kosong ({adaKosongCount})</option>
              <option value="sudah_proper">Ada dokumen, termasuk simulasi ({properCount})</option>
              <option value="belum_proper">
                Belum Unggah Proper ({peserta.length - properCount})
              </option>
            </select>
          </div>
        </div>

        {loading ? (
          <div className="mt-4 space-y-2.5" aria-busy="true" aria-label="Memuat daftar peserta">
            {Array.from({ length: 6 }).map((_, idx) => (
              <Skeleton key={idx} className="h-14 w-full rounded-lg" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-10 text-center">
            <p className="text-sm font-semibold text-zinc-950">
              {peserta.length === 0
                ? 'Belum ada peserta pada kegiatan ini'
                : 'Tidak ada peserta yang sesuai dengan pencarian atau filter'}
            </p>
            <p className="mt-1 text-xs text-zinc-600">
              {peserta.length === 0
                ? 'Impor data peserta dari Excel terlebih dahulu di menu Input Data.'
                : 'Kosongkan kolom pencarian atau pilih filter "Semua" untuk menampilkan seluruh peserta.'}
            </p>
          </div>
        ) : (
          <div
            tabIndex={0}
            role="region"
            aria-labelledby={tableCaptionId}
            className="mt-4 overflow-x-auto focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-950"
          >
            <table className="min-w-[1040px] w-full divide-y divide-zinc-200 text-left text-xs">
              <caption id={tableCaptionId} className="sr-only">
                Daftar peserta beserta jabatan, instansi, tim, nilai survei, nilai wawancara, nilai akhir berbobot,
                status, dan tindakan formulir wawancara serta unduh PDF
              </caption>
              <thead className="sticky top-0 z-10 bg-sky-50 text-[11px] font-semibold uppercase tracking-wide text-slate-600">
                <tr>
                  <th scope="col" className="px-3 py-3">
                    Peserta / NIP
                  </th>
                  <th scope="col" className="px-3 py-3">
                    Jabatan &amp; Instansi
                  </th>
                  <th scope="col" className="px-3 py-3">
                    Tim
                  </th>
                  <th scope="col" className="px-3 py-3 text-right whitespace-nowrap">
                    Survei
                  </th>
                  <th scope="col" className="px-3 py-3 text-right whitespace-nowrap">
                    Wawancara
                  </th>
                  <th scope="col" className="px-3 py-3 text-right whitespace-nowrap">
                    Akhir Berbobot
                  </th>
                  <th scope="col" className="px-3 py-3 text-center whitespace-nowrap">
                    Status
                  </th>
                  <th scope="col" className="px-3 py-3 text-right whitespace-nowrap">
                    Tindakan
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200">
                {pagedPeserta.map((p) => {
                  const selesai = isSelesaiLengkap(p);
                  const waktuSelesai = formatTimestamp(p.wawancaraSelesaiAt);
                  const waktuUpdate = formatTimestamp(p.lastWawancaraUpdatedAt);
                  const jabatanText = p.jabatanSaatIni || p.jabatanPelatihan || null;
                  const instansiText = p.instansi || '-';
                  const hasTeam = Boolean(p.timId || (p.timNama && p.timNama !== 'Belum Dibagi'));

                  return (
                    <tr key={p.id} className="transition-colors hover:bg-slate-50">
                      <th scope="row" className="px-3 py-3.5 text-left font-normal align-middle">
                        <div className="flex items-start gap-2.5">
                          <span
                            aria-hidden="true"
                            className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-emerald-200 bg-emerald-50 text-[11px] font-bold text-[#0E5A43]"
                          >
                            {getInitials(p.nama)}
                          </span>
                          <div className="min-w-0 max-w-[220px]">
                            <div className="font-bold leading-snug text-[#0E5A43]">
                              {p.nama}
                            </div>
                            <div className="mt-0.5 text-[11.5px] font-normal text-zinc-500 tabular-nums">
                              NIP {p.nip || '-'}
                            </div>
                            {p.hasProper && (
                              <div
                                className="mt-1 inline-flex max-w-full items-center gap-1 rounded border border-emerald-200 bg-emerald-50 px-1.5 py-0.5 text-[10.5px] font-medium text-[#0E5A43]"
                                title={p.properDokumenNama || p.properJudul || 'Dokumen Proper terunggah'}
                              >
                                <CheckCircledIcon className="h-3 w-3 shrink-0 text-[#087443]" aria-hidden="true" />
                                <span className="truncate">
                                  {simulasi(p) ? 'Simulasi · Dokumen contoh' : p.properDokumenNama || 'Dokumen Proper terunggah'}
                                </span>
                              </div>
                            )}
                          </div>
                        </div>
                      </th>

                      <td className="max-w-[260px] px-3 py-3.5 align-middle">
                        {jabatanText ? (
                          <>
                            <div className="font-bold leading-snug text-zinc-900">
                              {jabatanText}
                            </div>
                            <div className="mt-0.5 text-[11.5px] font-normal text-zinc-500">
                              {instansiText}
                            </div>
                          </>
                        ) : (
                          <div className="font-bold leading-snug text-zinc-900">
                            {instansiText}
                          </div>
                        )}
                      </td>

                      <td className="px-3 py-3.5 align-middle">
                        <span
                          className={`inline-flex whitespace-nowrap rounded-lg border px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide ${
                            hasTeam
                              ? 'border-emerald-600 bg-emerald-50 text-[#0E5A43]'
                              : 'border-slate-300 bg-slate-50 text-slate-600'
                          }`}
                        >
                          {p.timNama}
                        </span>
                        {p.evaluatorNama && p.evaluatorNama !== p.timNama && (
                          <div className="mt-1 text-[11px] font-normal text-zinc-500">
                            {p.evaluatorNama}
                          </div>
                        )}
                      </td>

                      <td className="px-3 py-3.5 text-right align-middle font-medium text-zinc-700 tabular-nums">
                        {formatSkorId(p.rataSurveiL)}
                      </td>

                      <td className="px-3 py-3.5 text-right align-middle font-medium text-zinc-800 tabular-nums">
                        <div>{formatSkorId(p.rataWawancaraM)}</div>
                        {typeof p.filledNilai === 'number' && p.filledNilai < 5 && (
                          <div className="mt-0.5 text-[10.5px] font-normal text-zinc-500">
                            {5 - p.filledNilai} dari 5 kriteria belum diisi
                          </div>
                        )}
                      </td>

                      <td className="px-3 py-3.5 text-right align-middle font-bold text-zinc-950 tabular-nums">
                        {formatSkorId(p.totalForm)}
                      </td>

                      <td className="px-3 py-3.5 text-center align-middle">
                        {selesai ? (
                          <div className="inline-flex flex-col items-center">
                            <span className="inline-flex rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-[#0E5A43]">
                              Selesai
                            </span>
                            {waktuSelesai && (
                              <span className="mt-1 text-[11px] font-normal text-zinc-500 tabular-nums">
                                {waktuSelesai}
                              </span>
                            )}
                          </div>
                        ) : (
                          <div className="inline-flex flex-col items-center">
                            <span className="inline-flex rounded-md border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-900">
                              Draf · {p.filledNilai}/5
                            </span>
                            <span className="mt-1 text-[11px] font-normal text-zinc-500 tabular-nums">
                              {!p.hasProper
                                ? 'Belum Unggah Proper'
                                : waktuUpdate || 'Wawancara Belum Selesai'}
                            </span>
                          </div>
                        )}
                      </td>

                      <td className="px-3 py-3.5 text-right align-middle">
                        <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                          <Link
                            href={p.linkInternalWawancara}
                            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-[#087443] px-3 py-1.5 text-[11.5px] font-semibold text-white transition hover:bg-[#065E36]"
                          >
                            <Link2Icon className="h-3 w-3" aria-hidden="true" />
                            <span>Buka Form</span>
                          </Link>

                          <button
                            type="button"
                            disabled={downloadingPdfId === p.id}
                            onClick={() => void handleDownloadPesertaPdf(p.id, p.nama)}
                            title={`Unduh laporan PDF Ekspose untuk ${p.nama}`}
                            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-sky-200 bg-sky-50 px-3 py-1.5 text-[11.5px] font-medium text-[#0C4A6E] transition hover:bg-sky-100 disabled:cursor-not-allowed disabled:opacity-55"
                          >
                            {downloadingPdfId === p.id ? (
                              <ReloadIcon className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                            ) : (
                              <DownloadIcon className="h-3.5 w-3.5" aria-hidden="true" />
                            )}
                            <span>{downloadingPdfId === p.id ? 'Menyiapkan...' : 'Unduh PDF'}</span>
                          </button>

                          {p.linkMeeting && (
                            <a
                              href={p.linkMeeting}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-zinc-500 bg-white px-2.5 py-1.5 text-[11px] font-medium text-zinc-950 transition hover:bg-zinc-100"
                            >
                              <ExternalLinkIcon className="h-3 w-3" aria-hidden="true" />
                              <span>Buka Meeting</span>
                            </a>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <TablePagination
          page={page}
          pageSize={pageSize}
          totalItems={filtered.length}
          onPageChange={setPage}
          itemLabel="peserta"
        />
      </section>
    </div>
  );
}

export default function PantauWawancaraPage({
  params,
}: {
  params: { id: string };
}) {
  return (
    <Suspense
      fallback={
        <div className="space-y-4">
          <Skeleton className="h-40 w-full rounded-2xl" />
          <Skeleton className="h-72 w-full rounded-2xl" />
        </div>
      }
    >
      <PantauWawancaraContent params={params} />
    </Suspense>
  );
}
