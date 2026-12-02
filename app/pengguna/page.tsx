'use client';

import React, { useEffect, useState } from 'react';
import {
  CheckIcon,
  CopyIcon,
  EyeClosedIcon,
  EyeOpenIcon,
  LockClosedIcon,
  Pencil1Icon,
  PlusIcon,
  TrashIcon,
} from '@radix-ui/react-icons';
import Topbar from '@/components/Topbar';
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { StatusBanner } from '@/components/ui/status-banner';
import { ConfirmDialog } from '@/components/ui/alert-dialog';
import { TablePagination } from '@/components/ui/table-pagination';
import { Skeleton } from '@/components/ui/skeleton';
import {
  fetchJsonWithCache,
  getClientCache,
  invalidateClientCache,
} from '@/lib/client-cache';
import { apiFetchJson, formatClientErrorMessage } from '@/lib/client-error';

interface EvaluatorUser {
  id: string;
  nama: string;
  nip: string | null;
  email: string | null;
  revealedPassword?: string | null;
  mustChangePassword: boolean;
  aktif: boolean;
  timDiampu: Array<{
    id: string;
    namaTim: string;
    kegiatan: { id: string; nama: string };
  }>;
}

export default function KelolaEvaluatorPage() {
  const cachedUsers = getClientCache<{ success: boolean; data: EvaluatorUser[] }>('/api/users');
  const [users, setUsers] = useState<EvaluatorUser[]>(cachedUsers?.data?.data ?? []);
  const [loading, setLoading] = useState(!cachedUsers?.data?.data);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [banner, setBanner] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);

  const [page, setPage] = useState(1);
  const pageSize = 10;

  const [createOpen, setCreateOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [showCreatePass, setShowCreatePass] = useState(false);
  const [form, setForm] = useState({ nama: '', nip: '', email: '', password: '' });

  const [resetTarget, setResetTarget] = useState<EvaluatorUser | null>(null);
  const [resetPassword, setResetPassword] = useState('');
  const [resetting, setResetting] = useState(false);
  const [resetError, setResetError] = useState<string | null>(null);
  const [showResetPass, setShowResetPass] = useState(false);

  const [deactivateTarget, setDeactivateTarget] = useState<EvaluatorUser | null>(null);
  const [togglingAktif, setTogglingAktif] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<EvaluatorUser | null>(null);
  const [deleting, setDeleting] = useState(false);

  const invalidateEvaluatorRelatedCaches = () => {
    invalidateClientCache('/api/users');
    invalidateClientCache('/api/kegiatan');
    invalidateClientCache('/api/peserta');
  };

  const [visiblePassIds, setVisiblePassIds] = useState<Record<string, boolean>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [editTarget, setEditTarget] = useState<EvaluatorUser | null>(null);
  const [editForm, setEditForm] = useState({ nama: '', nip: '', email: '' });
  const [savingEdit, setSavingEdit] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  const handleCopyPassword = async (id: string, pwd: string) => {
    try {
      await navigator.clipboard.writeText(pwd);
      setCopiedId(id);
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1800);
    } catch {
      setBanner({ tone: 'error', text: 'Gagal menyalin kata sandi ke clipboard.' });
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTarget) return;
    setSavingEdit(true);
    setEditError(null);
    setBanner(null);
    try {
      const json = await apiFetchJson<{ success: boolean; data?: any; error?: string }>(
        `/api/users/${editTarget.id}`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(editForm),
          fallbackError: 'Gagal memperbarui profil Evaluator.',
        }
      );
      if (!json.success) {
        setEditError(json.error || 'Gagal memperbarui profil Evaluator.');
        return;
      }
      invalidateEvaluatorRelatedCaches();
      setEditTarget(null);
      setBanner({ tone: 'success', text: `Data Evaluator ${json.data.nama} berhasil diperbarui.` });
      await loadUsers({ force: true, silent: true });
    } catch (err: unknown) {
      setEditError(formatClientErrorMessage(err, 'Gagal memperbarui profil Evaluator.'));
    } finally {
      setSavingEdit(false);
    }
  };

  const loadUsers = async (options?: { force?: boolean; silent?: boolean }) => {
    if (!options?.silent) setLoading(true);
    setFetchError(null);
    try {
      const { data: json } = await fetchJsonWithCache<{
        success: boolean;
        data?: EvaluatorUser[];
        error?: string;
      }>('/api/users', { force: options?.force });
      if (!json.success) {
        if (!options?.silent) {
          setFetchError(
            json.error || 'Gagal memuat daftar Evaluator. Coba muat ulang halaman.'
          );
        }
        return;
      }
      setUsers(json.data || []);
    } catch (err: any) {
      if (!options?.silent) {
        setFetchError(
          formatClientErrorMessage(
            err,
            'Gagal memuat daftar Evaluator. Coba muat ulang halaman.'
          )
        );
      }
    } finally {
      if (!options?.silent) setLoading(false);
    }
  };

  useEffect(() => {
    const existing = getClientCache<{ success: boolean; data: EvaluatorUser[] }>('/api/users');
    if (existing?.data?.data) {
      void loadUsers({ force: true, silent: true });
    } else {
      void loadUsers();
    }
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError(null);
    setBanner(null);
    if (form.password.trim().length > 0 && form.password.length < 6) {
      setCreateError(
        'Kata sandi awal minimal 6 karakter (atau kosongkan untuk memakai sandi default Evaluator123).'
      );
      return;
    }
    setCreating(true);
    try {
      const json = await apiFetchJson<{
        success: boolean;
        message?: string;
        error?: string;
      }>('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
        fallbackError: 'Gagal membuat akun Evaluator. Periksa isian, lalu coba lagi.',
      });
      if (!json.success) {
        setCreateError(
          json.error || 'Gagal membuat akun Evaluator. Periksa isian, lalu coba lagi.'
        );
        return;
      }
      invalidateEvaluatorRelatedCaches();
      setCreateOpen(false);
      setCreateError(null);
      setForm({ nama: '', nip: '', email: '', password: '' });
      setBanner({ tone: 'success', text: json.message || 'Akun Evaluator berhasil dibuat.' });
      setPage(1);
      await loadUsers({ force: true, silent: true });
    } catch (err: unknown) {
      setCreateError(formatClientErrorMessage(err, 'Gagal membuat akun Evaluator.'));
    } finally {
      setCreating(false);
    }
  };

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetTarget) return;
    setResetting(true);
    setResetError(null);
    setBanner(null);
    try {
      const json = await apiFetchJson<{
        success: boolean;
        message?: string;
        error?: string;
      }>(`/api/users/${resetTarget.id}/reset-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ newPassword: resetPassword }),
        fallbackError: 'Gagal mereset kata sandi. Periksa kata sandi baru, lalu coba lagi.',
      });
      if (!json.success) {
        setResetError(
          json.error || 'Gagal mereset kata sandi. Periksa kata sandi baru, lalu coba lagi.'
        );
        return;
      }
      invalidateEvaluatorRelatedCaches();
      setResetTarget(null);
      setResetPassword('');
      setResetError(null);
      setBanner({ tone: 'success', text: json.message || 'Kata sandi berhasil direset.' });
      await loadUsers({ force: true, silent: true });
    } catch (err: unknown) {
      setResetError(formatClientErrorMessage(err, 'Gagal mereset kata sandi.'));
    } finally {
      setResetting(false);
    }
  };

  const handleToggleAktif = async (u: EvaluatorUser) => {
    setBanner(null);
    setTogglingAktif(true);
    try {
      const json = await apiFetchJson<{ success: boolean; error?: string }>(
        `/api/users/${u.id}`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ aktif: !u.aktif }),
          fallbackError: 'Gagal mengubah keaktifan akun. Coba muat ulang halaman.',
        }
      );
      if (!json.success) {
        setBanner({
          tone: 'error',
          text: json.error || 'Gagal mengubah keaktifan akun. Coba muat ulang halaman.',
        });
        return;
      }
      invalidateEvaluatorRelatedCaches();
      setDeactivateTarget(null);
      await loadUsers({ force: true, silent: true });
    } catch (err: unknown) {
      setBanner({
        tone: 'error',
        text: formatClientErrorMessage(err, 'Gagal mengubah keaktifan akun.'),
      });
    } finally {
      setTogglingAktif(false);
    }
  };

  const handleDeleteUser = async (u: EvaluatorUser) => {
    setBanner(null);
    setDeleting(true);
    try {
      const json = await apiFetchJson<{
        success: boolean;
        message?: string;
        error?: string;
      }>(`/api/users/${u.id}`, {
        method: 'DELETE',
        fallbackError: 'Gagal menghapus akun Evaluator. Coba muat ulang halaman.',
      });
      if (!json.success) {
        setBanner({
          tone: 'error',
          text: json.error || 'Gagal menghapus akun Evaluator.',
        });
        return;
      }
      invalidateEvaluatorRelatedCaches();
      setDeleteTarget(null);
      setBanner({
        tone: 'success',
        text: json.message || `Akun Evaluator ${u.nama} berhasil dihapus.`,
      });
      await loadUsers({ force: true, silent: true });
    } catch (err: unknown) {
      setBanner({
        tone: 'error',
        text: formatClientErrorMessage(err, 'Gagal menghapus akun Evaluator.'),
      });
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6 pb-12">
      <Topbar
        title="Kelola Akun Evaluator"
        subtitle="Buat akun Evaluator (masuk dengan NIP atau Nomor Induk Pegawai dan kata sandi awal) serta reset kata sandi bila perlu"
      >
        <button
          type="button"
          onClick={() => {
            setCreateError(null);
            setShowCreatePass(false);
            setCreateOpen(true);
          }}
          className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg bg-[#087443] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#065E36]"
        >
          <PlusIcon className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Tambah Evaluator</span>
        </button>
      </Topbar>

      {banner && (
        <StatusBanner
          tone={banner.tone}
          message={banner.text}
          onDismiss={() => setBanner(null)}
        />
      )}

      {loading ? (
        <div className="space-y-2.5 rounded-2xl border border-zinc-200 bg-white p-5" aria-busy="true" aria-label="Memuat akun Evaluator">
          {Array.from({ length: 6 }).map((_, idx) => (
            <Skeleton key={idx} className="h-12 w-full" />
          ))}
        </div>
      ) : fetchError ? (
        <StatusBanner tone="error" message={fetchError} onRetry={loadUsers} />
      ) : users.length === 0 ? (
        <div className="rounded-2xl border border-zinc-200 bg-white p-10 text-center">
          <p className="text-sm font-semibold text-zinc-950">Belum Ada Akun Evaluator</p>
          <p className="mt-1 text-xs text-zinc-600">
            Klik &quot;Tambah Evaluator&quot; di atas, atau buat lewat menu Pembagian Tim di
            halaman kegiatan.
          </p>
        </div>
      ) : (
        <div className="rounded-2xl border border-zinc-200 bg-white p-5">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <caption className="sr-only">
                Daftar akun evaluator beserta NIP, tim yang ditangani, status kata sandi, dan status keaktifan
              </caption>
              <thead>
                <tr className="border-b border-zinc-200 bg-sky-50 text-[11px] font-semibold uppercase tracking-wide text-slate-600">
                  <th scope="col" className="px-4 py-3">Nama Evaluator</th>
                  <th scope="col" className="px-4 py-3">NIP / Username</th>
                  <th scope="col" className="px-4 py-3">Tim yang Ditangani</th>
                  <th scope="col" className="px-4 py-3">Kata Sandi Saat Ini</th>
                  <th scope="col" className="px-4 py-3">Status Sandi &amp; Akun</th>
                  <th scope="col" className="px-4 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200">
                {users
                  .slice((page - 1) * pageSize, page * pageSize)
                  .map((u) => {
                    const isVisible = Boolean(visiblePassIds[u.id]);
                    const hasVaultPass = Boolean(u.revealedPassword);
                    return (
                    <tr key={u.id} className="transition-colors hover:bg-slate-50">
                      <td className="px-4 py-3">
                        <p className="font-bold text-[#0E5A43]">{u.nama}</p>
                        {u.email && <p className="mt-0.5 text-[11.5px] text-zinc-500">{u.email}</p>}
                      </td>
                      <td className="px-4 py-3 font-medium text-zinc-900 tabular-nums">{u.nip || '-'}</td>
                      <td className="px-4 py-3 text-zinc-700">
                        {u.timDiampu.length > 0 ? (
                          <div className="flex flex-wrap gap-1.5">
                            {u.timDiampu.map((t) => (
                              <span
                                key={`${t.namaTim}-${t.kegiatan.nama}`}
                                className="inline-flex items-center rounded-lg border border-emerald-600 bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-[#0E5A43]"
                              >
                                {t.namaTim} · {t.kegiatan.nama}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <span className="text-zinc-500">Belum ditugaskan ke tim mana pun</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        {hasVaultPass ? (
                          <div className="inline-flex items-center gap-1.5">
                            <span className="min-w-[96px] rounded border border-zinc-200 bg-slate-50 px-2.5 py-1 text-[11.5px] font-semibold text-zinc-950 tabular-nums">
                              {isVisible ? u.revealedPassword : '••••••••'}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                setVisiblePassIds((prev) => ({
                                  ...prev,
                                  [u.id]: !prev[u.id],
                                }))
                              }
                              aria-label={isVisible ? `Sembunyikan sandi ${u.nama}` : `Lihat sandi ${u.nama}`}
                              aria-pressed={isVisible}
                              className="inline-flex h-[44px] w-[44px] items-center justify-center rounded-lg border border-zinc-300 bg-white text-zinc-700 transition hover:bg-zinc-100 hover:text-[#087443] sm:h-8 sm:w-8"
                            >
                              {isVisible ? (
                                <EyeClosedIcon className="h-3.5 w-3.5" aria-hidden="true" />
                              ) : (
                                <EyeOpenIcon className="h-3.5 w-3.5" aria-hidden="true" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleCopyPassword(u.id, u.revealedPassword!)}
                              aria-label={`Salin sandi ${u.nama}`}
                              className="inline-flex h-[44px] w-[44px] items-center justify-center rounded-lg border border-zinc-300 bg-white text-zinc-700 transition hover:bg-zinc-100 hover:text-[#087443] sm:h-8 sm:w-8"
                            >
                              {copiedId === u.id ? (
                                <CheckIcon className="h-3.5 w-3.5 text-[#087443]" aria-hidden="true" />
                              ) : (
                                <CopyIcon className="h-3.5 w-3.5" aria-hidden="true" />
                              )}
                            </button>
                          </div>
                        ) : (
                          <span className="text-[11px] text-zinc-600">
                            Belum terekam (reset sandi untuk rekam ulang)
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`inline-flex rounded border px-2 py-0.5 text-[11px] font-semibold ${
                              u.aktif
                                ? 'border-emerald-200 bg-emerald-50 text-[#0E5A43]'
                                : 'border-slate-200 bg-slate-100 text-slate-700'
                            }`}
                          >
                            {u.aktif ? 'Aktif' : 'Nonaktif'}
                          </span>
                          <span
                            className={`inline-flex rounded border px-2 py-0.5 text-[11px] font-semibold ${
                              u.mustChangePassword
                                ? 'border-amber-200 bg-amber-50 text-amber-900'
                                : 'border-zinc-300 bg-white text-zinc-700'
                            }`}
                          >
                            {u.mustChangePassword
                              ? 'Wajib ganti saat masuk'
                              : 'Sudah diubah sendiri'}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setEditTarget(u);
                              setEditForm({
                                nama: u.nama || '',
                                nip: u.nip || '',
                                email: u.email || '',
                              });
                              setEditError(null);
                            }}
                            className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-zinc-300 bg-white px-2.5 py-1 text-[11px] font-medium text-zinc-900 transition hover:bg-zinc-100"
                          >
                            <Pencil1Icon className="h-3 w-3" aria-hidden="true" />
                            <span>Ubah</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setResetTarget(u);
                              setResetPassword('');
                              setResetError(null);
                              setShowResetPass(false);
                            }}
                            className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-zinc-300 bg-white px-2.5 py-1 text-[11px] font-medium text-zinc-900 transition hover:bg-zinc-100"
                          >
                            <LockClosedIcon className="h-3 w-3" aria-hidden="true" />
                            <span>Reset Sandi</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (u.aktif) {
                                setDeactivateTarget(u);
                              } else {
                                void handleToggleAktif(u);
                              }
                            }}
                            title={
                              u.aktif
                                ? 'Nonaktifkan (Evaluator tidak bisa masuk)'
                                : 'Aktifkan kembali akun Evaluator'
                            }
                            className="min-h-[34px] rounded-lg border border-zinc-300 bg-white px-2.5 py-1 text-[11px] font-medium text-zinc-800 transition hover:bg-zinc-100 hover:text-zinc-950"
                          >
                            {u.aktif ? 'Nonaktifkan' : 'Aktifkan'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(u)}
                            title={`Hapus permanen akun Evaluator ${u.nama}`}
                            className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 text-[11px] font-medium text-[#991B1B] transition hover:bg-red-100"
                          >
                            <TrashIcon className="h-3 w-3" aria-hidden="true" />
                            <span>Hapus</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>

          <TablePagination
            page={page}
            pageSize={pageSize}
            totalItems={users.length}
            onPageChange={setPage}
            itemLabel="akun evaluator"
          />
        </div>
      )}

      {/* Modal Tambah Evaluator */}
      <Dialog
        open={createOpen}
        onOpenChange={(open) => {
          setCreateOpen(open);
          if (!open) setCreateError(null);
        }}
      >
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Tambah Akun Evaluator</DialogTitle>
            <DialogDescription>
              Evaluator akan login menggunakan NIP (Nomor Induk Pegawai) dan kata sandi awal ini,
              lalu wajib mengganti kata sandi pada login pertama. Tanda * berarti wajib diisi.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreate} className="flex min-h-0 flex-1 flex-col">
            <DialogBody className="space-y-4">
              {createError && (
                <StatusBanner
                  tone="error"
                  message={createError}
                  onDismiss={() => setCreateError(null)}
                />
              )}

              <div>
                <label
                  htmlFor="ev-nama"
                  className="mb-1.5 block text-xs font-semibold text-zinc-900"
                >
                  Nama Lengkap Evaluator <span className="text-zinc-600">*</span>
                </label>
                <input
                  id="ev-nama"
                  name="nama"
                  type="text"
                  autoComplete="name"
                  required
                  value={form.nama}
                  onChange={(e) => setForm({ ...form, nama: e.target.value })}
                  placeholder="Contoh: Budi Santoso"
                  className="min-h-[42px] w-full rounded-lg border border-zinc-300 bg-white px-3.5 text-sm text-zinc-950 placeholder:text-zinc-500 focus:border-[#087443] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087443]"
                />
              </div>

              <div>
                <label
                  htmlFor="ev-nip"
                  className="mb-1.5 block text-xs font-semibold text-zinc-900"
                >
                  NIP / Username Login <span className="text-zinc-600">*</span>
                </label>
                <input
                  id="ev-nip"
                  name="nip"
                  type="text"
                  autoComplete="off"
                  inputMode="text"
                  required
                  value={form.nip}
                  onChange={(e) => setForm({ ...form, nip: e.target.value })}
                  placeholder="Contoh: 197905012009021001 atau budisantoso"
                  className="min-h-[42px] w-full rounded-lg border border-zinc-300 bg-white px-3.5 font-mono text-sm text-zinc-950 placeholder:text-zinc-500 focus:border-[#087443] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087443]"
                />
                <p className="mt-1 text-[11px] text-zinc-600">
                  Bisa diisi NIP 18 digit atau username singkat tanpa spasi.
                </p>
              </div>

              <div>
                <label
                  htmlFor="ev-email"
                  className="mb-1.5 block text-xs font-semibold text-zinc-900"
                >
                  Email (Opsional)
                </label>
                <input
                  id="ev-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  spellCheck={false}
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="Contoh: evaluator@bpsdm.jabarprov.go.id"
                  className="min-h-[42px] w-full rounded-lg border border-zinc-300 bg-white px-3.5 text-sm text-zinc-950 placeholder:text-zinc-500 focus:border-[#087443] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087443]"
                />
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <label
                    htmlFor="ev-pass"
                    className="block text-xs font-semibold text-zinc-900"
                  >
                    Kata Sandi Awal (Opsional · Bebas)
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setForm({ ...form, password: 'Evaluator123' });
                      setShowCreatePass(true);
                    }}
                    className="rounded border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-[#0E5A43] transition hover:bg-emerald-100"
                  >
                    Isi Default (Evaluator123)
                  </button>
                </div>
                <div className="relative">
                  <input
                    id="ev-pass"
                    name="new-password"
                    type={showCreatePass ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    placeholder="Kosongkan untuk default: Evaluator123"
                    className="min-h-[42px] w-full rounded-lg border border-zinc-300 bg-white pl-3.5 pr-12 font-mono text-sm text-zinc-950 placeholder:text-zinc-500 focus:border-[#087443] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087443]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowCreatePass((prev) => !prev)}
                    aria-label={showCreatePass ? 'Sembunyikan kata sandi' : 'Lihat kata sandi'}
                    aria-pressed={showCreatePass}
                    className="absolute right-0.5 top-1/2 inline-flex h-[44px] w-[44px] -translate-y-1/2 items-center justify-center rounded-md text-zinc-600 transition hover:bg-zinc-100 hover:text-zinc-950 sm:right-1 sm:h-8 sm:w-8"
                  >
                    {showCreatePass ? (
                      <EyeClosedIcon className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <EyeOpenIcon className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
                <p className="mt-1 text-[11px] text-zinc-600">
                  Bebas ketik kata sandi sendiri (min. 6 karakter) atau biarkan kosong untuk otomatis
                  memakai <span className="font-mono font-semibold text-zinc-900">Evaluator123</span>.
                </p>
              </div>
            </DialogBody>

            <DialogFooter>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="min-h-[40px] rounded-lg border border-zinc-300 bg-white px-4 py-2 text-xs font-medium text-zinc-900 transition hover:bg-zinc-100"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={creating}
                className="min-h-[40px] rounded-lg bg-[#087443] px-5 py-2 text-xs font-semibold text-white transition hover:bg-[#065E36] disabled:opacity-50"
              >
                {creating ? 'Menyimpan...' : 'Buat Akun'}
              </button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Modal Reset Kata Sandi Evaluator */}
      <Dialog
        open={resetTarget !== null}
        onOpenChange={(open) => {
          if (!open && !resetting) {
            setResetTarget(null);
            setResetError(null);
          }
        }}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Reset Kata Sandi Evaluator</DialogTitle>
            <DialogDescription>
              Tetapkan kata sandi sementara baru untuk {resetTarget?.nama} (NIP{' '}
              {resetTarget?.nip || '-'}). Evaluator wajib mengganti kata sandi saat login berikutnya.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleReset} className="flex min-h-0 flex-1 flex-col">
            <DialogBody className="space-y-4">
              {resetError && (
                <StatusBanner
                  tone="error"
                  message={resetError}
                  onDismiss={() => setResetError(null)}
                />
              )}

              <div>
                <label
                  htmlFor="reset-pass"
                  className="mb-1.5 block text-xs font-semibold text-zinc-900"
                >
                  Kata Sandi Sementara Baru (minimal 6 karakter)
                </label>
                <div className="relative">
                  <input
                    id="reset-pass"
                    name="reset-new-password"
                    type={showResetPass ? 'text' : 'password'}
                    autoComplete="new-password"
                    required
                    minLength={6}
                    value={resetPassword}
                    onChange={(e) => setResetPassword(e.target.value)}
                    placeholder="Masukkan kata sandi baru"
                    className="min-h-[42px] w-full rounded-lg border border-zinc-300 bg-white pl-3.5 pr-12 font-mono text-sm text-zinc-950 placeholder:text-zinc-500 focus:border-[#087443] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087443]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowResetPass((prev) => !prev)}
                    aria-label={showResetPass ? 'Sembunyikan kata sandi' : 'Lihat kata sandi'}
                    aria-pressed={showResetPass}
                    className="absolute right-0.5 top-1/2 inline-flex h-[44px] w-[44px] -translate-y-1/2 items-center justify-center rounded-md text-zinc-600 transition hover:bg-zinc-100 hover:text-zinc-950 sm:right-1 sm:h-8 sm:w-8"
                  >
                    {showResetPass ? (
                      <EyeClosedIcon className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <EyeOpenIcon className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>
            </DialogBody>

            <DialogFooter>
              <button
                type="button"
                onClick={() => setResetTarget(null)}
                className="min-h-[40px] rounded-lg border border-zinc-300 bg-white px-4 py-2 text-xs font-medium text-zinc-900 transition hover:bg-zinc-100"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={resetting}
                className="min-h-[40px] rounded-lg bg-[#087443] px-5 py-2 text-xs font-semibold text-white transition hover:bg-[#065E36] disabled:opacity-50"
              >
                {resetting ? 'Mereset...' : 'Reset Kata Sandi'}
              </button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog
        open={editTarget !== null}
        onOpenChange={(open) => {
          if (!open) {
            setEditTarget(null);
            setEditError(null);
          }
        }}
      >
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Ubah Profil &amp; NIP Evaluator</DialogTitle>
            <DialogDescription>
              Perbarui nama tampilan, NIP / username login, atau email Evaluator {editTarget?.nama}.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveEdit} className="flex min-h-0 flex-1 flex-col">
            <DialogBody className="space-y-4">
              {editError && (
                <StatusBanner
                  tone="error"
                  message={editError}
                  onDismiss={() => setEditError(null)}
                />
              )}
              <div>
                <label
                  htmlFor="edit-ev-nama"
                  className="mb-1.5 block text-xs font-semibold text-zinc-900"
                >
                  Nama Lengkap Evaluator <span className="text-zinc-600">*</span>
                </label>
                <input
                  id="edit-ev-nama"
                  type="text"
                  required
                  value={editForm.nama}
                  onChange={(e) => setEditForm({ ...editForm, nama: e.target.value })}
                  className="min-h-[42px] w-full rounded-lg border border-zinc-300 bg-white px-3.5 text-sm text-zinc-950 focus:border-[#087443] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087443]"
                />
              </div>
              <div>
                <label
                  htmlFor="edit-ev-nip"
                  className="mb-1.5 block text-xs font-semibold text-zinc-900"
                >
                  NIP / Username Login <span className="text-zinc-600">*</span>
                </label>
                <input
                  id="edit-ev-nip"
                  type="text"
                  required
                  value={editForm.nip}
                  onChange={(e) => setEditForm({ ...editForm, nip: e.target.value })}
                  className="min-h-[42px] w-full rounded-lg border border-zinc-300 bg-white px-3.5 font-mono text-sm text-zinc-950 focus:border-[#087443] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087443]"
                />
              </div>
              <div>
                <label
                  htmlFor="edit-ev-email"
                  className="mb-1.5 block text-xs font-semibold text-zinc-900"
                >
                  Email (Opsional)
                </label>
                <input
                  id="edit-ev-email"
                  type="email"
                  value={editForm.email}
                  onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                  className="min-h-[42px] w-full rounded-lg border border-zinc-300 bg-white px-3.5 text-sm text-zinc-950 focus:border-[#087443] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087443]"
                />
              </div>
            </DialogBody>
            <DialogFooter>
              <button
                type="button"
                onClick={() => setEditTarget(null)}
                className="min-h-[40px] rounded-lg border border-zinc-300 bg-white px-4 py-2 text-xs font-medium text-zinc-900 transition hover:bg-zinc-100"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={savingEdit}
                className="min-h-[40px] rounded-lg bg-[#087443] px-5 py-2 text-xs font-semibold text-white transition hover:bg-[#065E36] disabled:opacity-50"
              >
                {savingEdit ? 'Menyimpan...' : 'Simpan Perubahan'}
              </button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={deactivateTarget !== null}
        onOpenChange={(open) => {
          if (!open && !togglingAktif) setDeactivateTarget(null);
        }}
        title="Nonaktifkan Akun Evaluator?"
        description={
          deactivateTarget
            ? `Akun ${deactivateTarget.nama} (NIP ${deactivateTarget.nip || '-'}) akan dinonaktifkan sehingga Evaluator tidak bisa masuk ke sistem sampai akun diaktifkan kembali.`
            : ''
        }
        confirmLabel="Nonaktifkan Akun"
        tone="warning"
        loading={togglingAktif}
        onConfirm={() => {
          if (deactivateTarget) {
            void handleToggleAktif(deactivateTarget);
          }
        }}
      />

      <ConfirmDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open && !deleting) setDeleteTarget(null);
        }}
        title="Hapus Akun Evaluator Permanen?"
        description={
          deleteTarget
            ? `Akun ${deleteTarget.nama} (${deleteTarget.nip || '-'}) akan dihapus secara permanen.${
                deleteTarget.timDiampu.length > 0
                  ? ` Penugasan pada ${deleteTarget.timDiampu.length} tim (${deleteTarget.timDiampu
                      .map((t) => t.namaTim)
                      .join(', ')}) akan dilepas tanpa menghapus data peserta maupun nilai wawancara.`
                  : ' Tindakan ini tidak dapat dibatalkan.'
              }`
            : ''
        }
        confirmLabel="Ya, Hapus Akun"
        tone="danger"
        loading={deleting}
        onConfirm={() => {
          if (deleteTarget) {
            void handleDeleteUser(deleteTarget);
          }
        }}
      />
    </div>
  );
}
