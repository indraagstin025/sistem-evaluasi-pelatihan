'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  CalendarIcon,
  ExclamationTriangleIcon,
  InfoCircledIcon,
  PlusIcon,
} from '@radix-ui/react-icons';
import { ConfirmDialog } from '@/components/ui/alert-dialog';
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { StatusBanner } from '@/components/ui/status-banner';
import {
  fetchJsonWithCache,
  invalidateClientCache,
  invalidateKegiatanCache,
  setClientCache,
} from '@/lib/client-cache';
import { apiFetchJson, formatClientErrorMessage } from '@/lib/client-error';
import type { KegiatanListItem } from '@/lib/queries/kegiatan';

interface KegiatanFormState {
  nama: string;
  jenisPelatihan: string;
  penyelenggara: string;
  lokasi: string;
  tanggalMulai: string;
  tanggalSelesai: string;
}

const EMPTY_FORM: KegiatanFormState = {
  nama: '',
  jenisPelatihan: 'PKP',
  penyelenggara: 'BPSDM Provinsi Jawa Barat',
  lokasi: '',
  tanggalMulai: '',
  tanggalSelesai: '',
};

function formatDateDashed(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '-';
  const parts = new Intl.DateTimeFormat('id-ID', {
    timeZone: 'Asia/Jakarta',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).formatToParts(d);
  const get = (t: string) => parts.find((p) => p.type === t)?.value || '';
  return `${get('day')}-${get('month')}-${get('year')}`;
}

function formatDateRangeDashed(startIso: string, endIso: string): string {
  return `${formatDateDashed(startIso)} s.d. ${formatDateDashed(endIso)}`;
}

function toDateInputValue(iso: string): string {
  if (!iso) return '';
  if (/^\d{4}-\d{2}-\d{2}/.test(iso)) return iso.slice(0, 10);
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toISOString().slice(0, 10);
}

function KegiatanFormFields({
  idPrefix,
  form,
  onChange,
}: {
  idPrefix: string;
  form: KegiatanFormState;
  onChange: (next: KegiatanFormState) => void;
}) {
  return (
    <>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="sm:col-span-2">
          <label
            htmlFor={`${idPrefix}-nama`}
            className="mb-1.5 block text-xs font-semibold text-zinc-900"
          >
            Nama Kegiatan <span className="text-zinc-600">*</span>
          </label>
          <input
            id={`${idPrefix}-nama`}
            type="text"
            required
            value={form.nama}
            onChange={(e) => onChange({ ...form, nama: e.target.value })}
            placeholder="Contoh: PKP Angkatan VII Kabupaten Bogor"
            className="min-h-[42px] w-full rounded-lg border border-zinc-300 bg-white px-3.5 text-sm text-zinc-950 placeholder:text-zinc-500 focus:border-[#087443] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087443]"
          />
        </div>
        <div>
          <label
            htmlFor={`${idPrefix}-jenis`}
            className="mb-1.5 block text-xs font-semibold text-zinc-900"
          >
            Jenis Pelatihan <span className="text-zinc-600">*</span>
          </label>
          <Select
            value={form.jenisPelatihan}
            onValueChange={(v) => onChange({ ...form, jenisPelatihan: v })}
          >
            <SelectTrigger
              id={`${idPrefix}-jenis`}
              className="h-[42px] rounded-lg border-zinc-300 px-3.5 text-sm"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="PKP">PKP - Pelatihan Kepemimpinan Pengawas</SelectItem>
              <SelectItem value="PKA">PKA - Pelatihan Kepemimpinan Administrator</SelectItem>
              <SelectItem value="PKN">PKN - Pelatihan Kepemimpinan Nasional</SelectItem>
            </SelectContent>
          </Select>
          <p className="mt-1 text-[11px] text-zinc-600">
            PKA = Pelatihan Kepemimpinan Administrator, PKP = Pengawas, PKN = Nasional.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor={`${idPrefix}-penyelenggara`}
            className="mb-1.5 block text-xs font-semibold text-zinc-900"
          >
            Penyelenggara <span className="text-zinc-600">*</span>
          </label>
          <input
            id={`${idPrefix}-penyelenggara`}
            type="text"
            required
            value={form.penyelenggara}
            onChange={(e) => onChange({ ...form, penyelenggara: e.target.value })}
            placeholder="Contoh: BPSDM Provinsi Jawa Barat"
            className="min-h-[42px] w-full rounded-lg border border-zinc-300 bg-white px-3.5 text-sm text-zinc-950 placeholder:text-zinc-500 focus:border-[#087443] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087443]"
          />
        </div>

        <div>
          <label
            htmlFor={`${idPrefix}-lokasi`}
            className="mb-1.5 block text-xs font-semibold text-zinc-900"
          >
            Lokasi <span className="text-zinc-600">*</span>
          </label>
          <input
            id={`${idPrefix}-lokasi`}
            type="text"
            required
            value={form.lokasi}
            onChange={(e) => onChange({ ...form, lokasi: e.target.value })}
            placeholder="Contoh: Kabupaten Bogor"
            className="min-h-[42px] w-full rounded-lg border border-zinc-300 bg-white px-3.5 text-sm text-zinc-950 placeholder:text-zinc-500 focus:border-[#087443] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087443]"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor={`${idPrefix}-mulai`}
            className="mb-1.5 block text-xs font-semibold text-zinc-900"
          >
            Tanggal Mulai <span className="text-zinc-600">*</span>
          </label>
          <input
            id={`${idPrefix}-mulai`}
            type="date"
            required
            value={form.tanggalMulai}
            onChange={(e) => onChange({ ...form, tanggalMulai: e.target.value })}
            className="min-h-[42px] w-full rounded-lg border border-zinc-300 bg-white px-3.5 text-sm text-zinc-950 focus:border-[#087443] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087443]"
          />
        </div>
        <div>
          <label
            htmlFor={`${idPrefix}-selesai`}
            className="mb-1.5 block text-xs font-semibold text-zinc-900"
          >
            Tanggal Selesai <span className="text-zinc-600">*</span>
          </label>
          <input
            id={`${idPrefix}-selesai`}
            type="date"
            required
            value={form.tanggalSelesai}
            onChange={(e) => onChange({ ...form, tanggalSelesai: e.target.value })}
            className="min-h-[42px] w-full rounded-lg border border-zinc-300 bg-white px-3.5 text-sm text-zinc-950 focus:border-[#087443] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087443]"
          />
        </div>
      </div>
    </>
  );
}

interface KegiatanListClientProps {
  initialKegiatan: KegiatanListItem[];
  initialRole: 'SUPER_ADMIN' | 'EVALUATOR';
}

export default function KegiatanListClient({
  initialKegiatan,
  initialRole,
}: KegiatanListClientProps) {
  const [kegiatan, setKegiatan] = useState<KegiatanListItem[]>(initialKegiatan);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const [createOpen, setCreateOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [form, setForm] = useState<KegiatanFormState>(EMPTY_FORM);

  const [detailTarget, setDetailTarget] = useState<KegiatanListItem | null>(null);

  const [editTarget, setEditTarget] = useState<KegiatanListItem | null>(null);
  const [editForm, setEditForm] = useState<KegiatanFormState>(EMPTY_FORM);
  const [editing, setEditing] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<KegiatanListItem | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);

  useEffect(() => {
    setKegiatan(initialKegiatan);
    setClientCache('/api/kegiatan', { success: true, data: initialKegiatan });
  }, [initialKegiatan]);

  const reloadKegiatan = async () => {
    setFetchError(null);
    try {
      const { data: kegJson } = await fetchJsonWithCache<{
        success: boolean;
        data?: KegiatanListItem[];
        error?: string;
      }>('/api/kegiatan', { force: true });

      if (!kegJson.success) {
        setFetchError(
          kegJson.error || 'Gagal memuat daftar kegiatan. Coba muat ulang halaman.'
        );
        return;
      }
      setKegiatan(kegJson.data || []);
    } catch (err: any) {
      setFetchError(
        formatClientErrorMessage(
          err,
          'Gagal memuat daftar kegiatan. Coba muat ulang halaman.'
        )
      );
    }
  };

  const validateFormDates = (payload: KegiatanFormState): string | null => {
    if (
      payload.tanggalMulai &&
      payload.tanggalSelesai &&
      payload.tanggalSelesai < payload.tanggalMulai
    ) {
      return 'Tanggal selesai tidak boleh lebih awal dari tanggal mulai.';
    }
    return null;
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError(null);
    const dateErr = validateFormDates(form);
    if (dateErr) {
      setCreateError(dateErr);
      return;
    }
    setCreating(true);
    try {
      const json = await apiFetchJson<{ success: boolean; error?: string }>('/api/kegiatan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
        fallbackError: 'Gagal membuat kegiatan baru. Periksa isian, lalu coba lagi.',
      });
      if (!json.success) {
        setCreateError(
          json.error || 'Gagal membuat kegiatan baru. Periksa isian, lalu coba lagi.'
        );
        return;
      }
      invalidateClientCache('/api/kegiatan');
      setCreateOpen(false);
      setCreateError(null);
      setForm(EMPTY_FORM);
      await reloadKegiatan();
    } catch (err: unknown) {
      setCreateError(formatClientErrorMessage(err, 'Gagal membuat kegiatan baru.'));
    } finally {
      setCreating(false);
    }
  };

  const openEditModal = (item: KegiatanListItem) => {
    setEditError(null);
    setEditTarget(item);
    setEditForm({
      nama: item.nama,
      jenisPelatihan: item.jenisPelatihan,
      penyelenggara: item.penyelenggara,
      lokasi: item.lokasi,
      tanggalMulai: toDateInputValue(item.tanggalMulai),
      tanggalSelesai: toDateInputValue(item.tanggalSelesai),
    });
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTarget) return;
    setEditError(null);
    const dateErr = validateFormDates(editForm);
    if (dateErr) {
      setEditError(dateErr);
      return;
    }
    setEditing(true);
    try {
      const json = await apiFetchJson<{ success: boolean; error?: string }>(
        `/api/kegiatan/${editTarget.id}`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(editForm),
          fallbackError: 'Gagal memperbarui kegiatan. Periksa isian, lalu coba lagi.',
        }
      );
      if (!json.success) {
        setEditError(
          json.error || 'Gagal memperbarui kegiatan. Periksa isian, lalu coba lagi.'
        );
        return;
      }
      invalidateKegiatanCache(editTarget.id);
      setEditTarget(null);
      setEditError(null);
      await reloadKegiatan();
    } catch (err: unknown) {
      setEditError(formatClientErrorMessage(err, 'Gagal memperbarui kegiatan.'));
    } finally {
      setEditing(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setActionError(null);
    try {
      const json = await apiFetchJson<{ success: boolean; error?: string }>(
        `/api/kegiatan/${deleteTarget.id}`,
        {
          method: 'DELETE',
          fallbackError: 'Gagal menghapus kegiatan. Muat ulang halaman, lalu coba lagi.',
        }
      );
      if (!json.success) {
        setActionError(
          json.error || 'Gagal menghapus kegiatan. Muat ulang halaman, lalu coba lagi.'
        );
        return;
      }
      invalidateKegiatanCache(deleteTarget.id);
      setDeleteTarget(null);
      await reloadKegiatan();
    } catch (err: unknown) {
      setActionError(formatClientErrorMessage(err, 'Gagal menghapus kegiatan.'));
    } finally {
      setDeleting(false);
    }
  };

  const isAdmin = initialRole === 'SUPER_ADMIN';

  return (
    <div className="space-y-6 bg-white pb-12">
      {/* Header Halaman Daftar Kegiatan */}
      <header className="flex flex-col justify-between gap-3.5 sm:flex-row sm:items-end">
        <div>
          <p className="text-[10.5px] font-bold uppercase tracking-[0.12em] text-[#087443]">
            EVALUASI PASCA PELATIHAN
          </p>
          <h1 className="mt-1 text-xl font-bold tracking-tight text-zinc-950 sm:text-2xl">
            {isAdmin ? 'Kegiatan evaluasi.' : 'Kegiatan evaluasi saya.'}
          </h1>
          <p className="mt-1 text-xs font-normal text-zinc-600 sm:text-[13px]">
            {isAdmin
              ? 'Buka kegiatan untuk memantau peserta dan melaksanakan wawancara bersama tim.'
              : 'Buka kegiatan yang ditugaskan untuk memeriksa Proper peserta tim Anda dan melaksanakan wawancara.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setGuideOpen(true)}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3.5 py-1.5 text-xs font-medium text-zinc-800 transition hover:bg-zinc-50"
          >
            <InfoCircledIcon className="h-3.5 w-3.5 text-zinc-600" aria-hidden="true" />
            <span>Panduan alur</span>
          </button>

          <Link
            href="/unggah-inovasi"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[38px] items-center rounded-lg border border-zinc-300 bg-white px-3.5 py-1.5 text-xs font-medium text-zinc-900 transition hover:bg-zinc-50"
          >
            Link publik unggah inovasi
          </Link>

          {isAdmin && (
            <button
              type="button"
              onClick={() => {
                setCreateError(null);
                setCreateOpen(true);
              }}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#087443] px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-[#065E36]"
            >
              <PlusIcon className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Tambah kegiatan</span>
            </button>
          )}
        </div>
      </header>

      {actionError && (
        <StatusBanner
          tone="error"
          message={actionError}
          onDismiss={() => setActionError(null)}
        />
      )}

      {fetchError ? (
        <StatusBanner
          tone="error"
          title="Gagal memuat kegiatan"
          message={fetchError}
          onRetry={reloadKegiatan}
        />
      ) : kegiatan.length === 0 ? (
        <div className="rounded-xl border border-zinc-200 bg-white p-10 text-center">
          <CalendarIcon className="mx-auto mb-3 h-7 w-7 text-zinc-600" aria-hidden="true" />
          <h2 className="text-base font-semibold text-zinc-950">
            {isAdmin
              ? 'Belum Ada Kegiatan Evaluasi'
              : 'Belum Ada Penugasan Tim Evaluator'}
          </h2>
          <p className="mx-auto mt-1 max-w-md text-xs text-zinc-600">
            {isAdmin
              ? 'Klik "Tambah kegiatan" untuk membuat kegiatan Pelatihan Kepemimpinan (PKA, PKP, atau PKN), lalu impor file Excel.'
              : 'Anda belum ditautkan ke tim pada kegiatan apa pun. Hubungi Super Admin untuk penugasan tim.'}
          </p>
          {isAdmin && (
            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="mt-5 inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#087443] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#065E36]"
            >
              <PlusIcon className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Tambah kegiatan pertama</span>
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {kegiatan.map((item, idx) => {
            const targetHref = isAdmin
              ? `/kegiatan/${item.id}`
              : `/kegiatan/${item.id}/pantau-wawancara`;
            const cardNumber = kegiatan.length - idx;
            const progressPct =
              item.totalPeserta > 0
                ? Math.min(
                    100,
                    Math.round((item.wawancaraSelesaiCount / item.totalPeserta) * 100)
                  )
                : 0;

            return (
              <article
                key={item.id}
                className="interactive-card-lift flex flex-col justify-between rounded-xl border border-zinc-200 bg-white p-5 shadow-[0_1px_2px_rgba(9,9,11,0.04)] hover:border-emerald-300 hover:shadow-sm"
              >
                <div>
                  <p className="text-[10.5px] font-bold uppercase tracking-[0.1em] text-[#087443]">
                    KEGIATAN #{cardNumber}
                  </p>

                  <h2 className="mt-2 text-[15px] font-semibold leading-snug text-zinc-950">
                    {item.nama}
                  </h2>

                  <div className="mt-2 space-y-0.5 text-xs text-zinc-600">
                    <p>{item.penyelenggara}</p>
                    <p>{item.lokasi}</p>
                  </div>

                  <p className="mt-2.5 text-[11.5px] font-medium text-zinc-500 tabular-nums">
                    {formatDateRangeDashed(item.tanggalMulai, item.tanggalSelesai)}
                  </p>

                  <div className="mt-4">
                    <div className="flex items-center justify-between text-[11.5px]">
                      <span className="text-zinc-600 tabular-nums">
                        {item.totalPeserta} peserta
                      </span>
                      <span className="font-semibold text-zinc-950 tabular-nums">
                        {item.wawancaraSelesaiCount} selesai
                      </span>
                    </div>
                    <div
                      role="progressbar"
                      aria-valuenow={item.wawancaraSelesaiCount}
                      aria-valuemin={0}
                      aria-valuemax={Math.max(item.totalPeserta, 1)}
                      aria-label={`Progres wawancara ${item.nama}: ${item.wawancaraSelesaiCount} dari ${item.totalPeserta} peserta selesai`}
                      className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-zinc-200"
                    >
                      <div
                        className="h-full rounded-full bg-[#087443] transition-[width] duration-300"
                        style={{ width: `${progressPct}%` }}
                      />
                    </div>
                  </div>

                  {isAdmin && item.totalSelisih > 0 && (
                    <div className="mt-3 flex items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-[11px] font-medium text-amber-900">
                      <ExclamationTriangleIcon className="h-3.5 w-3.5 shrink-0 text-amber-700" aria-hidden="true" />
                      <span className="truncate">
                        {item.totalSelisih} selisih nilai Form dan Ekspose
                      </span>
                    </div>
                  )}

                  {!isAdmin && item.timSaya && item.timSaya.length > 0 && (
                    <div className="mt-3 truncate rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-[11px] text-[#0E5A43]">
                      Tim:{' '}
                      <span className="font-semibold">
                        {item.timSaya.map((t) => t.namaTim).join(', ')}
                      </span>
                    </div>
                  )}

                  <div className="mt-3">
                    <Link
                      href={targetHref}
                      className="inline-flex min-h-[36px] items-center gap-1 text-xs font-semibold text-[#087443] underline underline-offset-4 transition hover:text-[#065E36]"
                    >
                      <span>Buka kegiatan</span>
                      <span aria-hidden="true">→</span>
                    </Link>
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-zinc-200 pt-3">
                  {isAdmin ? (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openEditModal(item)}
                        className="inline-flex min-h-[34px] items-center rounded-lg border border-zinc-300 bg-white px-3 py-1 text-[11.5px] font-medium text-zinc-800 transition hover:bg-zinc-50"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(item)}
                        className="inline-flex min-h-[34px] items-center rounded-lg border border-red-200 bg-red-50 px-3 py-1 text-[11.5px] font-medium text-red-700 transition hover:bg-red-100"
                      >
                        Hapus
                      </button>
                    </div>
                  ) : (
                    <span className="text-[11px] font-medium text-zinc-600">
                      {item.jenisPelatihan}
                    </span>
                  )}

                  <button
                    type="button"
                    onClick={() => setDetailTarget(item)}
                    className="inline-flex min-h-[34px] items-center rounded-lg px-2 text-[11.5px] font-medium text-zinc-600 transition hover:bg-zinc-50 hover:text-zinc-950"
                  >
                    Lihat detail
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Modal Buat Kegiatan */}
      <Dialog
        open={createOpen}
        onOpenChange={(open) => {
          setCreateOpen(open);
          if (!open) setCreateError(null);
        }}
      >
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>Buat Kegiatan Baru</DialogTitle>
            <DialogDescription>
              Lengkapi informasi dasar kegiatan evaluasi pasca pelatihan (PKA, PKP, atau PKN).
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
              <KegiatanFormFields idPrefix="keg" form={form} onChange={setForm} />
            </DialogBody>

            <DialogFooter>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="min-h-[40px] rounded-lg border border-zinc-500 bg-white px-4 py-2 text-xs font-medium text-zinc-950 transition hover:bg-zinc-100"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={creating}
                className="min-h-[40px] rounded-xl bg-[#087443] px-5 py-2 text-xs font-semibold text-white transition hover:bg-[#065E36] disabled:opacity-50"
              >
                {creating ? 'Menyimpan...' : 'Simpan Kegiatan'}
              </button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Modal Ubah Kegiatan */}
      <Dialog
        open={editTarget !== null}
        onOpenChange={(open) => {
          if (!open && !editing) {
            setEditTarget(null);
            setEditError(null);
          }
        }}
      >
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>Ubah Kegiatan Evaluasi</DialogTitle>
            <DialogDescription>
              Perbarui informasi kegiatan evaluasi pasca pelatihan yang dipilih.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleUpdate} className="flex min-h-0 flex-1 flex-col">
            <DialogBody className="space-y-4">
              {editError && (
                <StatusBanner
                  tone="error"
                  message={editError}
                  onDismiss={() => setEditError(null)}
                />
              )}
              <KegiatanFormFields
                idPrefix="edit-keg"
                form={editForm}
                onChange={setEditForm}
              />
            </DialogBody>

            <DialogFooter>
              <button
                type="button"
                onClick={() => setEditTarget(null)}
                disabled={editing}
                className="min-h-[40px] rounded-lg border border-zinc-500 bg-white px-4 py-2 text-xs font-medium text-zinc-950 transition hover:bg-zinc-100 disabled:opacity-50"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={editing}
                className="min-h-[40px] rounded-xl bg-[#087443] px-5 py-2 text-xs font-semibold text-white transition hover:bg-[#065E36] disabled:opacity-50"
              >
                {editing ? 'Menyimpan...' : 'Simpan Perubahan'}
              </button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Modal Detail Kegiatan */}
      <Dialog
        open={detailTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDetailTarget(null);
        }}
      >
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Detail Kegiatan Evaluasi</DialogTitle>
            <DialogDescription>
              Ringkasan metadata kegiatan dan capaian evaluasi pasca pelatihan.
            </DialogDescription>
          </DialogHeader>

          {detailTarget && (
            <>
              <DialogBody className="space-y-4">
                <div className="space-y-2 rounded-xl border border-zinc-200 bg-slate-50 p-4">
                  <div className="flex items-center gap-2">
                    <span className="rounded border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-[#0E5A43]">
                      {detailTarget.jenisPelatihan}
                    </span>
                    <span className="text-xs text-zinc-600 tabular-nums">
                      {formatDateRangeDashed(detailTarget.tanggalMulai, detailTarget.tanggalSelesai)}
                    </span>
                  </div>
                  <h3 className="text-base font-semibold text-zinc-950">
                    {detailTarget.nama}
                  </h3>
                </div>

                <dl className="divide-y divide-zinc-200 rounded-xl border border-zinc-200 bg-white px-4 text-xs">
                  <div className="grid grid-cols-[120px_1fr] gap-2 py-2.5">
                    <dt className="text-zinc-600">Penyelenggara</dt>
                    <dd className="font-semibold text-zinc-950">{detailTarget.penyelenggara}</dd>
                  </div>
                  <div className="grid grid-cols-[120px_1fr] gap-2 py-2.5">
                    <dt className="text-zinc-600">Lokasi</dt>
                    <dd className="font-semibold text-zinc-950">{detailTarget.lokasi}</dd>
                  </div>
                  <div className="grid grid-cols-[120px_1fr] gap-2 py-2.5">
                    <dt className="text-zinc-600">Periode</dt>
                    <dd className="text-zinc-950 tabular-nums">
                      {formatDateRangeDashed(detailTarget.tanggalMulai, detailTarget.tanggalSelesai)}
                    </dd>
                  </div>
                </dl>

                <div className="grid grid-cols-4 gap-2 text-center">
                  <div className="rounded-xl border border-zinc-200 bg-slate-50 p-3">
                    <p className="text-base font-bold text-zinc-950 tabular-nums">
                      {detailTarget.totalPeserta}
                    </p>
                    <p className="mt-0.5 text-[11px] text-zinc-600">Peserta</p>
                  </div>
                  <div className="rounded-xl border border-zinc-200 bg-slate-50 p-3">
                    <p className="text-base font-bold text-zinc-950 tabular-nums">
                      {detailTarget.totalTim}
                    </p>
                    <p className="mt-0.5 text-[11px] text-zinc-600">Tim</p>
                  </div>
                  <div className="rounded-xl border border-zinc-200 bg-slate-50 p-3">
                    <p className="text-base font-bold text-zinc-950 tabular-nums">
                      {detailTarget.totalProper}
                    </p>
                    <p className="mt-0.5 text-[11px] text-zinc-600">Dokumen Proper · {detailTarget.totalSimulasi ?? 0} simulasi</p>
                  </div>
                  <div className="rounded-xl border border-zinc-200 bg-slate-50 p-3">
                    <p className="text-base font-bold text-zinc-950 tabular-nums">
                      {detailTarget.wawancaraSelesaiCount}
                    </p>
                    <p className="mt-0.5 text-[11px] text-zinc-600">Wawancara Selesai</p>
                  </div>
                </div>

                {isAdmin && detailTarget.totalSelisih > 0 && (
                  <div className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-medium text-amber-950">
                    <ExclamationTriangleIcon className="h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
                    <span>
                      {detailTarget.totalSelisih} selisih nilai antara Form Penilaian dan Ekspose.
                    </span>
                  </div>
                )}
              </DialogBody>

              <DialogFooter>
                <button
                  type="button"
                  onClick={() => setDetailTarget(null)}
                  className="min-h-[40px] rounded-lg border border-zinc-300 bg-white px-4 py-2 text-xs font-medium text-zinc-900 transition hover:bg-zinc-100"
                >
                  Tutup
                </button>
                <Link
                  href={
                    isAdmin
                      ? `/kegiatan/${detailTarget.id}`
                      : `/kegiatan/${detailTarget.id}/pantau-wawancara`
                  }
                  onClick={() => setDetailTarget(null)}
                  className="inline-flex min-h-[40px] items-center rounded-xl bg-[#087443] px-5 py-2 text-xs font-semibold text-white transition hover:bg-[#065E36]"
                >
                  {isAdmin ? 'Buka Kegiatan' : 'Buka Pantau Wawancara'}
                </Link>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open && !deleting) setDeleteTarget(null);
        }}
        title="Hapus Kegiatan?"
        description={
          deleteTarget
            ? `Kegiatan "${deleteTarget.nama}" beserta seluruh peserta, tim, laporan Proper, nilai wawancara, dan pembahasannya akan dihapus permanen.`
            : ''
        }
        confirmLabel="Hapus Kegiatan"
        tone="danger"
        loading={deleting}
        onConfirm={handleDelete}
      />

      <Dialog open={guideOpen} onOpenChange={setGuideOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {isAdmin ? 'Panduan Alur Pengelolaan (Admin)' : 'Panduan Alur Penilaian (Evaluator)'}
            </DialogTitle>
            <DialogDescription>
              Urutan singkat langkah penggunaan aplikasi dari persiapan hingga paparan hasil.
            </DialogDescription>
          </DialogHeader>
          <DialogBody className="space-y-3 text-xs">
            {isAdmin ? (
              <>
                <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-3">
                  <p className="font-semibold text-zinc-950">1. Tambah Kegiatan &amp; Impor Excel</p>
                  <p className="mt-1 text-zinc-600">
                    Klik <strong>Tambah kegiatan</strong> lalu buka menu <strong>Impor olah data</strong> untuk mengunggah file Olah Data Survei dan Form Penilaian Wawancara.
                  </p>
                </div>
                <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-3">
                  <p className="font-semibold text-zinc-950">2. Bagi Tim &amp; Bagikan Tautan</p>
                  <p className="mt-1 text-zinc-600">
                    Buka <strong>Tim wawancara</strong> untuk mengacak peserta &amp; akun Evaluator, lalu salin <strong>Link publik unggah inovasi</strong> (<code>/unggah-inovasi</code>) agar peserta mengunggah dokumen Proper.
                  </p>
                </div>
                <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-3">
                  <p className="font-semibold text-zinc-950">3. Pantau Progres Wawancara</p>
                  <p className="mt-1 text-zinc-600">
                    Gunakan <strong>Pantau wawancara</strong> untuk mengecek peserta yang sudah mengunggah Proper dan sudah dinilai oleh tim Evaluator.
                  </p>
                </div>
                <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-3">
                  <p className="font-semibold text-zinc-950">4. Analisis, Rekap &amp; Ekspose</p>
                  <p className="mt-1 text-zinc-600">
                    Tinjau <strong>Rekapitulasi keberlanjutan</strong>, <strong>Hasil survei keseluruhan</strong>, <strong>Perbandingan</strong>, dan unduh paparan di <strong>Ekspose data</strong>.
                  </p>
                </div>
              </>
            ) : (
              <>
                <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-3">
                  <p className="font-semibold text-zinc-950">1. Buka Kegiatan Anda</p>
                  <p className="mt-1 text-zinc-600">
                    Klik <strong>Buka kegiatan</strong> pada kartu kegiatan yang ditugaskan kepada tim Anda.
                  </p>
                </div>
                <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-3">
                  <p className="font-semibold text-zinc-950">2. Periksa Dokumen Proper &amp; Nilai Wawancara</p>
                  <p className="mt-1 text-zinc-600">
                    Buka menu <strong>Pantau wawancara</strong> lalu periksa dokumen Proper dan isi nilai 5 kriteria wawancara.
                  </p>
                </div>
                <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-3">
                  <p className="font-semibold text-zinc-950">3. Tandai Selesai &amp; Tinjau Rekap Tim</p>
                  <p className="mt-1 text-zinc-600">
                    Setelah seluruh nilai terisi, klik <strong>Simpan &amp; Tandai Selesai</strong> lalu pantau ringkasannya di <strong>Rekapitulasi keberlanjutan</strong> dan <strong>Hasil survei tim</strong>.
                  </p>
                </div>
              </>
            )}
          </DialogBody>
          <DialogFooter>
            <button
              type="button"
              onClick={() => setGuideOpen(false)}
              className="min-h-[40px] rounded-xl bg-[#087443] px-5 py-2 text-xs font-semibold text-white transition hover:bg-[#065E36]"
            >
              Mengerti
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
