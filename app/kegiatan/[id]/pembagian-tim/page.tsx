'use client';

import React, { useDeferredValue, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRightIcon,
  CheckCircledIcon,
  CheckIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  CopyIcon,
  Link2Icon,
  MagnifyingGlassIcon,
  MixerHorizontalIcon,
  PersonIcon,
  PlusIcon,
  ReloadIcon,
  ShuffleIcon,
} from '@radix-ui/react-icons';
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { ConfirmDialog } from '@/components/ui/alert-dialog';
import { StatusBanner } from '@/components/ui/status-banner';
import { Skeleton } from '@/components/ui/skeleton';
import {
  fetchJsonWithCache,
  getClientCache,
  invalidateClientCache,
  invalidateKegiatanCache,
} from '@/lib/client-cache';
import { apiFetchJson, formatClientErrorMessage } from '@/lib/client-error';

interface GeneratedAcc {
  userId: string;
  timId: string;
  namaTim: string;
  nama: string;
  username: string;
  sandiAwal: string | null;
  status: 'created' | 'linked';
}

export default function PembagianTimPage({
  params,
}: {
  params: { id: string };
}) {
  const apiUrl = `/api/kegiatan/${params.id}/tim`;
  const cached = getClientCache<{ success: boolean; data: any }>(apiUrl);

  const [teams, setTeams] = useState<any[]>(cached?.data?.data?.teams ?? []);
  const [evaluators, setEvaluators] = useState<any[]>(cached?.data?.data?.evaluators ?? []);
  const [totalPeserta, setTotalPeserta] = useState(cached?.data?.data?.totalPeserta ?? 0);
  const [hasExcelTeams, setHasExcelTeams] = useState(Boolean(cached?.data?.data?.hasExcelTeams));

  const [loading, setLoading] = useState(!cached?.data?.data);
  const [busyMode, setBusyMode] = useState<string | null>(null);
  const [pendingGenerateMode, setPendingGenerateMode] = useState<
    'random' | 'from_excel' | 'auto_10' | null
  >(null);
  const [savingTimId, setSavingTimId] = useState<string | null>(null);
  const [savedNoticeId, setSavedNoticeId] = useState<string | null>(null);
  const [movingPesertaId, setMovingPesertaId] = useState<string | null>(null);
  const [banner, setBanner] = useState<{
    tone: 'success' | 'error';
    message: string;
  } | null>(null);
  const [generatedAccounts, setGeneratedAccounts] = useState<GeneratedAcc[]>([]);

  const [linkDrafts, setLinkDrafts] = useState<Record<string, string>>(() => {
    const nextLinks: Record<string, string> = {};
    for (const t of cached?.data?.data?.teams || []) {
      nextLinks[t.id] = t.linkMeeting || '';
    }
    return nextLinks;
  });
  const [evalDrafts, setEvalDrafts] = useState<Record<string, string>>(() => {
    const nextEvals: Record<string, string> = {};
    for (const t of cached?.data?.data?.teams || []) {
      nextEvals[t.id] = t.evaluatorId || '';
    }
    return nextEvals;
  });
  const [collapsedTeams, setCollapsedTeams] = useState<Record<string, boolean>>({});
  const [searchPeserta, setSearchPeserta] = useState('');
  const deferredSearchPeserta = useDeferredValue(searchPeserta);

  // Modal buat akun evaluator baru langsung pada tim
  const [createForTim, setCreateForTim] = useState<any>(null);
  const [newNama, setNewNama] = useState('');
  const [newNip, setNewNip] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [creatingEval, setCreatingEval] = useState(false);
  const [copiedPublicLink, setCopiedPublicLink] = useState(false);

  const handleCopyPublicLink = async () => {
    try {
      const origin = typeof window !== 'undefined' ? window.location.origin : '';
      await navigator.clipboard.writeText(`${origin}/unggah-inovasi`);
      setCopiedPublicLink(true);
      setTimeout(() => setCopiedPublicLink(false), 1800);
    } catch {
      // Abaikan bila clipboard dibatasi
    }
  };

  const loadData = async (options?: { force?: boolean; silent?: boolean }) => {
    try {
      if (!options?.silent) setLoading(true);
      const { data: json } = await fetchJsonWithCache<{
        success: boolean;
        data?: any;
        error?: string;
      }>(apiUrl, { force: options?.force });
      if (!json.success) {
        if (!options?.silent) {
          setBanner({
            tone: 'error',
            message: json.error || 'Gagal memuat pembagian tim. Coba muat ulang halaman.',
          });
        }
        return;
      }
      const d = json.data;
      setTeams(d.teams || []);
      setEvaluators(d.evaluators || []);
      setTotalPeserta(d.totalPeserta || 0);
      setHasExcelTeams(Boolean(d.hasExcelTeams));

      const nextLinks: Record<string, string> = {};
      const nextEvals: Record<string, string> = {};
      for (const t of d.teams || []) {
        nextLinks[t.id] = t.linkMeeting || '';
        nextEvals[t.id] = t.evaluatorId || '';
      }
      setLinkDrafts(nextLinks);
      setEvalDrafts(nextEvals);
    } catch (err: any) {
      if (!options?.silent) {
        setBanner({
          tone: 'error',
          message: formatClientErrorMessage(
            err,
            'Gagal memuat pembagian tim. Coba muat ulang halaman.'
          ),
        });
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

  const handleGenerateTeams = async (mode: 'random' | 'from_excel' | 'auto_10') => {
    try {
      setBusyMode(mode);
      setBanner(null);
      setPendingGenerateMode(null);
      const json = await apiFetchJson<{
        success: boolean;
        data?: any;
        message?: string;
        error?: string;
      }>(`/api/kegiatan/${params.id}/tim`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode }),
        fallbackError: 'Gagal membagi tim. Muat ulang halaman, lalu coba lagi.',
      });
      if (!json.success) {
        setBanner({
          tone: 'error',
          message: json.error || 'Gagal membagi tim. Muat ulang halaman, lalu coba lagi.',
        });
        return;
      }
      invalidateKegiatanCache(params.id);
      setGeneratedAccounts(json.data?.evaluatorAccounts || []);
      setBanner({ tone: 'success', message: json.message || 'Pembagian tim selesai.' });
      await loadData({ force: true, silent: true });
    } catch (err: unknown) {
      setBanner({
        tone: 'error',
        message: formatClientErrorMessage(err, 'Gagal membagi tim.'),
      });
    } finally {
      setBusyMode(null);
    }
  };

  const handleQuickAssignEvaluator = async (timId: string, nextEvaluatorId: string) => {
    setEvalDrafts((prev) => ({ ...prev, [timId]: nextEvaluatorId }));
    try {
      setSavingTimId(timId);
      setBanner(null);
      const json = await apiFetchJson<{ success: boolean; error?: string }>(
        `/api/kegiatan/${params.id}/tim`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            timId,
            evaluatorId: nextEvaluatorId || null,
          }),
          fallbackError: 'Gagal menautkan evaluator ke tim.',
        }
      );
      if (!json.success) {
        setBanner({
          tone: 'error',
          message: json.error || 'Gagal menautkan evaluator ke tim.',
        });
        await loadData({ force: true, silent: true });
        return;
      }
      invalidateKegiatanCache(params.id);
      setSavedNoticeId(timId);
      setTimeout(() => setSavedNoticeId((prev) => (prev === timId ? null : prev)), 2000);
      await loadData({ force: true, silent: true });
    } catch (err: unknown) {
      setBanner({
        tone: 'error',
        message: formatClientErrorMessage(err, 'Gagal menautkan evaluator ke tim.'),
      });
    } finally {
      setSavingTimId(null);
    }
  };

  const handleSaveMeetingLink = async (timId: string) => {
    try {
      setSavingTimId(timId);
      setBanner(null);
      const json = await apiFetchJson<{ success: boolean; error?: string }>(
        `/api/kegiatan/${params.id}/tim`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            timId,
            linkMeeting: (linkDrafts[timId] || '').trim() || null,
          }),
          fallbackError: 'Gagal menyimpan tautan meeting.',
        }
      );
      if (!json.success) {
        setBanner({
          tone: 'error',
          message: json.error || 'Gagal menyimpan tautan meeting.',
        });
        return;
      }
      invalidateKegiatanCache(params.id);
      setSavedNoticeId(timId);
      setTimeout(() => setSavedNoticeId((prev) => (prev === timId ? null : prev)), 2000);
      await loadData({ force: true, silent: true });
    } catch (err: unknown) {
      setBanner({
        tone: 'error',
        message: formatClientErrorMessage(err, 'Gagal menyimpan tautan meeting.'),
      });
    } finally {
      setSavingTimId(null);
    }
  };

  const handleMovePeserta = async (pesertaId: string, targetTimId: string) => {
    if (!targetTimId) return;
    try {
      setMovingPesertaId(pesertaId);
      setBanner(null);
      const json = await apiFetchJson<{
        success: boolean;
        message?: string;
        error?: string;
      }>(`/api/kegiatan/${params.id}/tim`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          movePeserta: { pesertaId, targetTimId },
        }),
        fallbackError: 'Gagal memindahkan peserta.',
      });
      if (!json.success) {
        setBanner({ tone: 'error', message: json.error || 'Gagal memindahkan peserta.' });
        return;
      }
      invalidateKegiatanCache(params.id);
      setBanner({ tone: 'success', message: json.message || 'Peserta dipindahkan.' });
      await loadData({ force: true, silent: true });
    } catch (err: unknown) {
      setBanner({
        tone: 'error',
        message: formatClientErrorMessage(err, 'Gagal memindahkan peserta.'),
      });
    } finally {
      setMovingPesertaId(null);
    }
  };

  const handleCreateEvaluatorForTim = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!createForTim) return;
    if (newPassword.trim().length > 0 && newPassword.length < 6) {
      setBanner({
        tone: 'error',
        message:
          'Kata sandi awal minimal 6 karakter (atau kosongkan untuk memakai default Evaluator123).',
      });
      return;
    }
    try {
      setCreatingEval(true);
      setBanner(null);
      const json = await apiFetchJson<{
        success: boolean;
        createdAccount?: {
          nama: string;
          nip: string;
          sandiAwal: string;
          usedDefaultPassword: boolean;
        };
        error?: string;
      }>(`/api/kegiatan/${params.id}/tim`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          timId: createForTim.id,
          newEvaluator: {
            nama: newNama.trim(),
            nip: newNip.trim(),
            email: newEmail.trim() || undefined,
            password: newPassword,
          },
        }),
        fallbackError:
          'Gagal membuat dan menautkan akun evaluator. Periksa isian, lalu coba lagi.',
      });
      if (!json.success) {
        setBanner({
          tone: 'error',
          message:
            json.error ||
            'Gagal membuat dan menautkan akun evaluator. Periksa isian, lalu coba lagi.',
        });
        return;
      }
      invalidateKegiatanCache(params.id);
      invalidateClientCache('/api/users');
      setCreateForTim(null);
      setNewNama('');
      setNewNip('');
      setNewEmail('');
      setNewPassword('');
      const acc = json.createdAccount;
      setBanner({
        tone: 'success',
        message: acc
          ? `Akun Evaluator ${acc.nama} (${acc.nip}) dibuat dan langsung ditugaskan ke tim. Kata sandi awal: ${acc.sandiAwal}${
              acc.usedDefaultPassword ? ' (default)' : ''
            }.`
          : 'Akun Evaluator baru dibuat dan langsung ditugaskan ke tim.',
      });
      await loadData({ force: true, silent: true });
    } catch (err: unknown) {
      setBanner({
        tone: 'error',
        message: formatClientErrorMessage(
          err,
          'Gagal membuat dan menautkan akun evaluator. Periksa isian, lalu coba lagi.'
        ),
      });
    } finally {
      setCreatingEval(false);
    }
  };

  const assignedCount = useMemo(
    () => teams.filter((t) => Boolean(t.evaluatorId)).length,
    [teams]
  );

  const normalizedQuery = deferredSearchPeserta.trim().toLowerCase();

  return (
    <div className="space-y-6 pb-12">
      {/* Header Aksi 1-Klik */}
      <div className="space-y-4 rounded-2xl border border-zinc-200 bg-white p-5">
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <MixerHorizontalIcon className="h-4 w-4 text-[#087443]" aria-hidden="true" />
              <h2 className="text-base font-semibold text-zinc-950">
                Pembagian Tim &amp; Penugasan Evaluator
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-700">
              <span className="rounded-md border border-zinc-200 bg-slate-50 px-2.5 py-1">
                Peserta: <strong className="text-zinc-950">{totalPeserta}</strong>
              </span>
              <span className="rounded-md border border-zinc-200 bg-slate-50 px-2.5 py-1">
                Tim: <strong className="text-zinc-950">{teams.length}</strong>
              </span>
              <span className="rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[#0E5A43]">
                Evaluator Siap:{' '}
                <strong className="text-[#087443]">
                  {assignedCount}/{teams.length}
                </strong>
              </span>
            </div>
          </div>

          <p className="max-w-3xl text-xs leading-relaxed text-zinc-600">
            Klik <strong>Acak Peserta &amp; Evaluator</strong> untuk membagi peserta secara acak
            (~10/tim) sekaligus memasangkan akun Evaluator otomatis. Pengubahan Evaluator pada
            kartu tim tersimpan langsung tanpa tombol simpan tambahan.
          </p>

          <div className="flex flex-wrap items-center gap-2 pt-0.5">
            <button
              type="button"
              disabled={busyMode !== null || totalPeserta === 0}
              onClick={() => {
                if (teams.length > 0) setPendingGenerateMode('random');
                else void handleGenerateTeams('random');
              }}
              className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg bg-[#087443] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#065E36] disabled:opacity-50"
            >
              <ShuffleIcon className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {busyMode === 'random'
                  ? 'Mengacak Tim & Evaluator...'
                  : 'Acak Peserta & Evaluator (1-Klik)'}
              </span>
            </button>

            {hasExcelTeams && (
              <button
                type="button"
                disabled={busyMode !== null || totalPeserta === 0}
                onClick={() => {
                  if (teams.length > 0) setPendingGenerateMode('from_excel');
                  else void handleGenerateTeams('from_excel');
                }}
                className="inline-flex min-h-[40px] items-center justify-center rounded-lg border border-zinc-300 bg-white px-4 py-2 text-xs font-semibold text-zinc-900 transition hover:bg-zinc-100 disabled:opacity-50"
              >
                {busyMode === 'from_excel' ? 'Memproses...' : 'Pakai Tim dari Excel'}
              </button>
            )}

            <button
              type="button"
              disabled={busyMode !== null || totalPeserta === 0}
              onClick={() => {
                if (teams.length > 0) setPendingGenerateMode('auto_10');
                else void handleGenerateTeams('auto_10');
              }}
              className="inline-flex min-h-[40px] items-center justify-center rounded-lg border border-zinc-300 bg-white px-4 py-2 text-xs font-medium text-zinc-800 transition hover:bg-zinc-100 disabled:opacity-50"
            >
              {busyMode === 'auto_10' ? 'Membagi...' : 'Bagi Urut Abjad (10/tim)'}
            </button>
          </div>
        </div>

        {/* Pencarian Peserta + Tautan & Langkah Berikutnya */}
        {teams.length > 0 && (
          <div className="flex flex-col justify-between gap-3 border-t border-zinc-200 pt-3.5 lg:flex-row lg:items-center">
            <div className="relative w-full lg:w-72">
              <MagnifyingGlassIcon
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500"
                aria-hidden="true"
              />
              <input
                type="search"
                aria-label="Cari peserta dalam tim"
                value={searchPeserta}
                onChange={(e) => setSearchPeserta(e.target.value)}
                placeholder="Cari peserta atau NIP..."
                className="min-h-[38px] w-full rounded-lg border border-zinc-300 bg-white pl-9 pr-3 text-xs text-zinc-950 placeholder:text-zinc-500 focus:border-[#087443] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087443]"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleCopyPublicLink}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-[#0E5A43] transition hover:bg-emerald-100"
              >
                {copiedPublicLink ? (
                  <CheckIcon className="h-3.5 w-3.5 text-[#087443]" aria-hidden="true" />
                ) : (
                  <CopyIcon className="h-3.5 w-3.5 text-[#087443]" aria-hidden="true" />
                )}
                <span>
                  {copiedPublicLink ? 'Tautan Peserta Disalin' : 'Salin Tautan Unggah Peserta'}
                </span>
              </button>
              <Link
                href={`/kegiatan/${params.id}/pantau-wawancara`}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#087443] px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-[#065E36]"
              >
                <span>Lanjut ke 4. Pantau Wawancara</span>
                <ArrowRightIcon className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>
        )}
      </div>

      {banner && (
        <StatusBanner
          tone={banner.tone}
          title={banner.tone === 'success' ? 'Berhasil' : 'Perhatian'}
          message={banner.message}
          onDismiss={() => setBanner(null)}
        />
      )}

      {generatedAccounts.length > 0 && (
        <section className="space-y-3 rounded-2xl border border-emerald-200 bg-white p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold text-[#0E5A43]">
                Akun Evaluator Terpasang ({generatedAccounts.length} tim)
              </h3>
              <p className="mt-0.5 text-xs text-zinc-600">
                Sandi juga bisa dilihat dan disalin kapan saja melalui menu{' '}
                <strong>Akun Evaluator</strong>.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setGeneratedAccounts([])}
              className="rounded-lg border border-zinc-300 bg-white px-2.5 py-1 text-[11px] font-medium text-zinc-800 transition hover:bg-zinc-100"
            >
              Tutup
            </button>
          </div>
          <div className="overflow-x-auto rounded-xl border border-zinc-200">
            <table className="min-w-full divide-y divide-zinc-200 text-left text-xs">
              <caption className="sr-only">
                Daftar akun evaluator yang terpasang atau dibuat otomatis saat pembagian tim
              </caption>
              <thead className="bg-sky-50 text-[11px] font-semibold uppercase tracking-wide text-slate-600">
                <tr>
                  <th scope="col" className="px-3 py-2">Tim</th>
                  <th scope="col" className="px-3 py-2">Nama Evaluator</th>
                  <th scope="col" className="px-3 py-2">Username / NIP</th>
                  <th scope="col" className="px-3 py-2">Kata Sandi</th>
                  <th scope="col" className="px-3 py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200">
                {generatedAccounts.map((acc) => (
                  <tr key={acc.timId} className="hover:bg-slate-50/70">
                    <td className="px-3 py-2">
                      <span className="inline-flex items-center rounded-lg border border-emerald-600 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold uppercase text-[#0E5A43]">
                        {acc.namaTim}
                      </span>
                    </td>
                    <td className="px-3 py-2 font-bold text-[#0E5A43]">{acc.nama}</td>
                    <td className="px-3 py-2 text-zinc-900 tabular-nums">{acc.username}</td>
                    <td className="px-3 py-2 font-semibold text-zinc-950 tabular-nums">
                      {acc.sandiAwal || 'Sudah ada (cek menu Akun Evaluator)'}
                    </td>
                    <td className="px-3 py-2">
                      <span className="inline-flex rounded border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-[#0E5A43]">
                        {acc.status === 'created' ? 'Akun baru dibuat' : 'Akun aktif terpasang'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {loading ? (
        <div className="grid gap-4 lg:grid-cols-2" aria-busy="true" aria-label="Memuat daftar tim">
          {Array.from({ length: 2 }).map((_, idx) => (
            <div key={idx} className="space-y-3 rounded-2xl border border-zinc-200 bg-white p-5">
              <Skeleton className="h-6 w-40" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ))}
        </div>
      ) : teams.length === 0 ? (
        <div className="rounded-2xl border border-zinc-200 bg-white p-10 text-center text-sm text-zinc-600">
          {totalPeserta === 0
            ? 'Belum ada peserta terimpor. Impor file Excel terlebih dahulu.'
            : 'Belum ada tim. Klik "Acak Peserta & Evaluator (1-Klik)" untuk membentuk tim secara instan.'}
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {teams.map((tim) => {
            const allAnggota: any[] = tim.peserta || [];
            const anggota = normalizedQuery
              ? allAnggota.filter(
                  (p) =>
                    p.nama.toLowerCase().includes(normalizedQuery) ||
                    (p.nip || '').toLowerCase().includes(normalizedQuery)
                )
              : allAnggota;
            const isCollapsed = Boolean(collapsedTeams[tim.id]) && !normalizedQuery;
            const currentMeetingChanged =
              (linkDrafts[tim.id] || '').trim() !== (tim.linkMeeting || '').trim();

            return (
              <div
                key={tim.id}
                className="flex flex-col justify-between rounded-2xl border border-zinc-200 bg-white p-5"
              >
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-2 border-b border-zinc-200 pb-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-semibold text-zinc-950">
                          {tim.namaTim}
                        </h3>
                        {savedNoticeId === tim.id && (
                          <span className="inline-flex items-center gap-1 rounded border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-[#0E5A43]">
                            <CheckCircledIcon className="h-3 w-3" aria-hidden="true" />
                            Tersimpan
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-xs text-zinc-600">
                        {allAnggota.length} peserta dalam tim
                        {tim.evaluator ? ` · Evaluator: ${tim.evaluator.nama}` : ' · Belum ada evaluator'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setCreateForTim(tim)}
                      className="inline-flex min-h-[36px] shrink-0 items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-medium text-[#0E5A43] transition hover:bg-emerald-100"
                    >
                      <PlusIcon className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Buat Akun Baru</span>
                    </button>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor={`evaluator-${tim.id}`}
                        className="mb-1 flex items-center gap-1.5 text-xs font-medium text-zinc-800"
                      >
                        <PersonIcon className="h-3.5 w-3.5 text-[#087443]" aria-hidden="true" />
                        <span>Evaluator (otomatis simpan)</span>
                      </label>
                      <select
                        id={`evaluator-${tim.id}`}
                        disabled={savingTimId === tim.id}
                        value={evalDrafts[tim.id] || ''}
                        onChange={(e) => void handleQuickAssignEvaluator(tim.id, e.target.value)}
                        className="min-h-[40px] w-full rounded-lg border border-zinc-300 bg-white px-3 text-xs text-zinc-950 focus:border-[#087443] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087443] disabled:opacity-50"
                      >
                        <option value="">-- Belum ditugaskan --</option>
                        {evaluators.map((ev) => (
                          <option key={ev.id} value={ev.id}>
                            {ev.nama} ({ev.nip})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor={`meeting-${tim.id}`}
                        className="mb-1 flex items-center gap-1.5 text-xs font-medium text-zinc-800"
                      >
                        <Link2Icon className="h-3.5 w-3.5 text-[#087443]" aria-hidden="true" />
                        <span>Tautan Meeting Daring</span>
                      </label>
                      <div className="flex gap-1.5">
                        <input
                          id={`meeting-${tim.id}`}
                          type="url"
                          value={linkDrafts[tim.id] || ''}
                          onChange={(e) =>
                            setLinkDrafts((prev) => ({ ...prev, [tim.id]: e.target.value }))
                          }
                          placeholder="https://zoom.us/j/... (opsional)"
                          className="min-h-[40px] min-w-0 flex-1 rounded-lg border border-zinc-300 bg-white px-3 text-xs text-zinc-950 placeholder:text-zinc-500 focus:border-[#087443] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087443]"
                        />
                        {currentMeetingChanged && (
                          <button
                            type="button"
                            disabled={savingTimId === tim.id}
                            onClick={() => void handleSaveMeetingLink(tim.id)}
                            className="min-h-[40px] shrink-0 rounded-lg bg-[#087443] px-3 text-xs font-semibold text-white transition hover:bg-[#065E36] disabled:opacity-50"
                          >
                            {savingTimId === tim.id ? '...' : 'Simpan'}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="rounded-xl border border-zinc-200 bg-slate-50 p-3">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[11px] font-semibold text-zinc-700">
                        Daftar Peserta Tim ({anggota.length})
                      </p>
                      <button
                        type="button"
                        onClick={() =>
                          setCollapsedTeams((prev) => ({ ...prev, [tim.id]: !prev[tim.id] }))
                        }
                        aria-expanded={!isCollapsed}
                        className="inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] font-medium text-zinc-700 transition hover:bg-emerald-50 hover:text-[#087443]"
                      >
                        <span>{isCollapsed ? 'Tampilkan' : 'Lipat'}</span>
                        {isCollapsed ? (
                          <ChevronDownIcon className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : (
                          <ChevronUpIcon className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                      </button>
                    </div>

                    {!isCollapsed && (
                      <ol className="mt-2 max-h-60 space-y-1.5 overflow-y-auto text-xs">
                        {anggota.length === 0 ? (
                          <li className="py-2 text-center text-[11px] text-zinc-600">
                            Tidak ada peserta yang cocok.
                          </li>
                        ) : (
                          anggota.map((p, idx) => (
                            <li
                              key={p.id}
                              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5"
                            >
                              <div className="min-w-0 flex-1">
                                <p className="truncate font-semibold text-[#0E5A43]">
                                  {idx + 1}. {p.nama}
                                </p>
                                <p
                                  className={`text-[10.5px] font-semibold ${
                                    p.inovasiProper && p.wawancaraSelesaiAt
                                      ? 'text-[#0E5A43]'
                                      : !p.inovasiProper
                                        ? 'text-amber-700'
                                        : 'text-zinc-600'
                                  }`}
                                >
                                  {p.inovasiProper && p.wawancaraSelesaiAt
                                    ? 'Selesai'
                                    : !p.inovasiProper
                                      ? 'Belum Unggah Proper'
                                      : 'Wawancara Belum Selesai'}
                                </p>
                              </div>

                              {teams.length > 1 && (
                                <select
                                  aria-label={`Pindahkan ${p.nama} ke tim lain`}
                                  disabled={movingPesertaId === p.id}
                                  value={tim.id}
                                  onChange={(e) => void handleMovePeserta(p.id, e.target.value)}
                                  className="min-h-[30px] rounded border border-zinc-300 bg-white px-2 text-[11px] font-medium text-zinc-800 focus:border-[#087443] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#087443]"
                                >
                                  {teams.map((optTim) => (
                                    <option key={optTim.id} value={optTim.id}>
                                      {optTim.id === tim.id ? optTim.namaTim : `Pindah -> ${optTim.namaTim}`}
                                    </option>
                                  ))}
                                </select>
                              )}
                            </li>
                          ))
                        )}
                      </ol>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={pendingGenerateMode !== null}
        onOpenChange={(open) => {
          if (!open && busyMode === null) setPendingGenerateMode(null);
        }}
        title={
          pendingGenerateMode === 'random'
            ? 'Acak Ulang Peserta & Evaluator?'
            : pendingGenerateMode === 'from_excel'
            ? 'Kembalikan Tim Sesuai Excel?'
            : 'Bagi Ulang Tim Urut Abjad?'
        }
        description={
          pendingGenerateMode === 'random'
            ? 'Seluruh peserta pada kegiatan ini akan dibagi ulang secara acak (~10 peserta/tim) dan dipasangkan otomatis dengan Evaluator secara acak (termasuk membuat akun baru jika Evaluator aktif kurang).'
            : pendingGenerateMode === 'from_excel'
            ? 'Susunan tim dan penugasan Evaluator saat ini akan ditimpa mengikuti nama tim dari kolom file Excel yang diimpor.'
            : 'Susunan tim saat ini akan ditimpa menjadi kelompok urut abjad (~10 peserta/tim).'
        }
        confirmLabel={
          pendingGenerateMode === 'random'
            ? 'Ya, Acak Sekarang'
            : pendingGenerateMode === 'from_excel'
            ? 'Ya, Pakai Tim Excel'
            : 'Ya, Bagi Ulang'
        }
        tone="warning"
        loading={busyMode !== null}
        onConfirm={() => {
          if (pendingGenerateMode) {
            void handleGenerateTeams(pendingGenerateMode);
          }
        }}
      />

      {/* Modal Buat Akun Evaluator Baru langsung saat pembagian tim */}
      <Dialog
        open={Boolean(createForTim)}
        onOpenChange={(open) => {
          if (!open) setCreateForTim(null);
        }}
      >
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Buat Akun Evaluator Baru</DialogTitle>
            <DialogDescription>
              Akun akan langsung ditugaskan ke <strong>{createForTim?.namaTim}</strong>. Evaluator
              masuk memakai NIP/username sebagai login dan wajib ganti kata sandi saat pertama
              masuk.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreateEvaluatorForTim} className="flex min-h-0 flex-1 flex-col">
            <DialogBody className="space-y-4">
              <div>
                <label
                  htmlFor="tim-ev-nama"
                  className="mb-1.5 block text-xs font-semibold text-zinc-900"
                >
                  Nama Lengkap Evaluator <span className="text-zinc-600">*</span>
                </label>
                <input
                  id="tim-ev-nama"
                  name="nama"
                  type="text"
                  autoComplete="name"
                  required
                  value={newNama}
                  onChange={(e) => setNewNama(e.target.value)}
                  placeholder="Contoh: Budi Santoso, S.Sos"
                  className="min-h-[42px] w-full rounded-lg border border-zinc-300 bg-white px-3.5 text-sm text-zinc-950 placeholder:text-zinc-500 focus:border-[#087443] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087443]"
                />
              </div>

              <div>
                <label
                  htmlFor="tim-ev-nip"
                  className="mb-1.5 block text-xs font-semibold text-zinc-900"
                >
                  NIP / Username Login <span className="text-zinc-600">*</span>
                </label>
                <input
                  id="tim-ev-nip"
                  name="nip"
                  type="text"
                  autoComplete="off"
                  required
                  value={newNip}
                  onChange={(e) => setNewNip(e.target.value)}
                  placeholder="198501012010011001"
                  className="min-h-[42px] w-full rounded-lg border border-zinc-300 bg-white px-3.5 font-mono text-sm text-zinc-950 placeholder:text-zinc-500 focus:border-[#087443] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087443]"
                />
              </div>

              <div>
                <label
                  htmlFor="tim-ev-email"
                  className="mb-1.5 block text-xs font-semibold text-zinc-900"
                >
                  Email (Opsional)
                </label>
                <input
                  id="tim-ev-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  spellCheck={false}
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="Contoh: evaluator@bpsdm.jabarprov.go.id"
                  className="min-h-[42px] w-full rounded-lg border border-zinc-300 bg-white px-3.5 text-sm text-zinc-950 placeholder:text-zinc-500 focus:border-[#087443] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087443]"
                />
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <label
                    htmlFor="tim-ev-pass"
                    className="block text-xs font-semibold text-zinc-900"
                  >
                    Kata Sandi Awal (Opsional · Bebas)
                  </label>
                  <button
                    type="button"
                    onClick={() => setNewPassword('Evaluator123')}
                    className="rounded border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-[#0E5A43] transition hover:bg-emerald-100"
                  >
                    Isi Default (Evaluator123)
                  </button>
                </div>
                <input
                  id="tim-ev-pass"
                  name="new-password"
                  type="text"
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Kosongkan untuk default: Evaluator123"
                  className="min-h-[42px] w-full rounded-lg border border-zinc-300 bg-white px-3.5 font-mono text-sm text-zinc-950 placeholder:text-zinc-500 focus:border-[#087443] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087443]"
                />
                <p className="mt-1 text-[11px] text-zinc-600">
                  Bebas isi kata sandi sendiri (min. 6 karakter) atau kosongkan untuk otomatis
                  memakai <span className="font-mono font-semibold text-zinc-900">Evaluator123</span>.
                </p>
              </div>
            </DialogBody>

            <DialogFooter>
              <button
                type="button"
                onClick={() => setCreateForTim(null)}
                className="min-h-[40px] rounded-lg border border-zinc-300 bg-white px-4 py-2 text-xs font-medium text-zinc-900 transition hover:bg-zinc-100"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={creatingEval}
                className="min-h-[40px] rounded-lg bg-[#087443] px-5 py-2 text-xs font-semibold text-white transition hover:bg-[#065E36] disabled:opacity-50"
              >
                {creatingEval ? 'Menyimpan...' : 'Buat & Tugaskan'}
              </button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
