'use client';

import React, { useEffect, useState, useRef } from 'react';
import {
  CheckCircledIcon,
  ExclamationTriangleIcon,
  FileTextIcon,
  InfoCircledIcon,
  ReloadIcon,
  TableIcon,
  TrashIcon,
  UploadIcon,
} from '@radix-ui/react-icons';
import * as XLSX from 'xlsx';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { ConfirmDialog } from '@/components/ui/alert-dialog';
import { invalidateKegiatanCache } from '@/lib/client-cache';
import {
  fetchFormDataWithRetry,
  formatUploadNetworkError,
  readFileIntoMemoryBlob,
} from '@/lib/upload-client';
import {
  formatClientErrorMessage,
  isNetworkErrorLike,
  parseApiErrorFromResponse,
} from '@/lib/client-error';

export interface ImportedEvaluatorAccount {
  userId: string;
  timId: string;
  namaTim: string;
  nama: string;
  username: string;
  sandiAwal: string | null;
  status: 'created' | 'linked';
}

export interface ImportSuccessPayload {
  message?: string;
  evaluatorAccounts?: ImportedEvaluatorAccount[];
}

interface ImportExcelModalProps {
  kegiatanId: string;
  isOpen: boolean;
  hasExistingData?: boolean;
  onClose: () => void;
  onSuccess: (payload?: ImportSuccessPayload) => void;
}

interface DetectedFile {
  file: File;
  blob: Blob;
  type: 'olah_data' | 'form_penilaian' | 'unknown';
  sheetNames: string[];
  readError?: string;
}

export default function ImportExcelModal({
  kegiatanId,
  isOpen,
  hasExistingData = false,
  onClose,
  onSuccess,
}: ImportExcelModalProps) {
  const [files, setFiles] = useState<DetectedFile[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [confirmReplaceOpen, setConfirmReplaceOpen] = useState(false);
  const [selectedSurveyIndex, setSelectedSurveyIndex] = useState<number>(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isNetworkBlockedError, setIsNetworkBlockedError] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!isOpen) {
      setErrorMessage(null);
      setIsNetworkBlockedError(false);
      setSuccessMessage(null);
    }
  }, [isOpen]);

  const analyzeWorkbook = async (file: File): Promise<DetectedFile> => {
    let blob: Blob;
    try {
      blob = await readFileIntoMemoryBlob(
        file,
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      );
    } catch (err: any) {
      return {
        file,
        blob: new Blob(),
        type: 'unknown',
        sheetNames: [],
        readError: err?.message || `File "${file.name}" tidak dapat dibaca oleh browser.`,
      };
    }

    try {
      const buffer = await blob.arrayBuffer();
      const wb = XLSX.read(buffer, { type: 'buffer' });
      const sheetNames = wb.SheetNames || [];
      const lowerNames = sheetNames.map((s) => s.trim().toLowerCase());

      const hasJawaban = lowerNames.includes('jawaban');
      const hasOlahData = lowerNames.includes('olahdata');
      const hasEkspose = lowerNames.includes('ekspose');

      if (hasJawaban || hasOlahData || hasEkspose) {
        return { file, blob, type: 'olah_data', sheetNames };
      }

      const numberedSheets = sheetNames.filter((s) => /^\d+\.\s*(.+)$/.test(s.trim()));
      if (numberedSheets.length >= 3) {
        return { file, blob, type: 'form_penilaian', sheetNames };
      }

      return { file, blob, type: 'unknown', sheetNames };
    } catch (err) {
      console.error('Error analyzing file:', err);
      return { file, blob, type: 'unknown', sheetNames: [] };
    }
  };

  const handleFilesAdded = async (newFileList: FileList | File[]) => {
    setErrorMessage(null);
    setIsNetworkBlockedError(false);
    setSuccessMessage(null);
    const addedFiles: File[] = Array.from(newFileList);
    const analyzed = await Promise.all(addedFiles.map((f) => analyzeWorkbook(f)));

    const firstReadError = analyzed.find((item) => item.readError)?.readError;
    if (firstReadError) {
      setErrorMessage(firstReadError);
    }

    const validAnalyzed = analyzed.filter((item) => !item.readError);
    setFiles((prev) => {
      const combined = [...prev];
      for (const item of validAnalyzed) {
        const isDuplicate = combined.some(
          (c) => c.file.name === item.file.name && c.file.size === item.file.size
        );
        if (!isDuplicate && combined.length < 2) {
          combined.push(item);
        }
      }
      return combined;
    });
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      await handleFilesAdded(e.dataTransfer.files);
    }
  };

  const handleRemoveFile = (index: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
    setErrorMessage(null);
  };

  const surveyFiles = files.filter((f) => f.type === 'olah_data');
  const interviewFiles = files.filter((f) => f.type === 'form_penilaian');

  const hasTwoSurveys = surveyFiles.length >= 2;
  const hasTwoInterviews = interviewFiles.length >= 2;
  const hasOnlyInterview = interviewFiles.length > 0 && surveyFiles.length === 0;
  const hasOnlySurvey = surveyFiles.length === 1 && interviewFiles.length === 0;
  const isReady = surveyFiles.length >= 1;

  const executeImport = async () => {
    setConfirmReplaceOpen(false);
    try {
      setIsProcessing(true);
      setErrorMessage(null);
      setIsNetworkBlockedError(false);

      const activeSurveyItem = hasTwoSurveys
        ? surveyFiles[selectedSurveyIndex]
        : surveyFiles[0];
      const activeInterviewItem = interviewFiles.length > 0 ? interviewFiles[0] : null;

      const buildFormData = () => {
        const formData = new FormData();
        formData.append('kegiatanId', kegiatanId);
        formData.append('file', activeSurveyItem.blob, activeSurveyItem.file.name);
        if (activeInterviewItem) {
          formData.append(
            'formFile',
            activeInterviewItem.blob,
            activeInterviewItem.file.name
          );
        }
        formData.append('mode', 'replace');
        return formData;
      };

      const res = await fetchFormDataWithRetry('/api/peserta/import', buildFormData);

      if (!res.ok) {
        const parsedErr = await parseApiErrorFromResponse(
          res,
          'Gagal memproses file Excel. Periksa isi file, lalu coba lagi.'
        );
        setIsNetworkBlockedError(parsedErr.isNetworkError);
        setErrorMessage(parsedErr.message);
        return;
      }

      const json = await res.json();
      if (json.success || json.ok) {
        invalidateKegiatanCache(kegiatanId);
        setSuccessMessage(
          json.message ||
            (activeInterviewItem
              ? 'File survei dan Form Penilaian Wawancara berhasil diimpor.'
              : 'File survei berhasil diimpor. Nilai Wawancara dan Nilai Akhir Berbobot berstatus Belum dinilai.')
        );
        setTimeout(() => {
          onSuccess({
            message: json.message,
            evaluatorAccounts: Array.isArray(json.evaluatorAccounts)
              ? json.evaluatorAccounts
              : [],
          });
          onClose();
        }, 900);
      } else {
        setErrorMessage(json.error || 'Gagal memproses file Excel. Periksa isi file, lalu coba lagi.');
      }
    } catch (err) {
      console.error('Import error:', err);
      const isNet = isNetworkErrorLike(err);
      setIsNetworkBlockedError(isNet);
      setErrorMessage(
        isNet ? formatUploadNetworkError() : formatClientErrorMessage(err, formatUploadNetworkError())
      );
    } finally {
      setIsProcessing(false);
    }
  };

  const handleStartImport = () => {
    if (!isReady) {
      setErrorMessage('Minimal perlu 1 file survei (Olah Data) sebagai data utama peserta.');
      return;
    }
    if (hasExistingData) {
      setConfirmReplaceOpen(true);
      return;
    }
    void executeImport();
  };

  return (
    <>
    <Dialog
      open={isOpen}
      onOpenChange={(open) => {
        if (!open && !isProcessing) onClose();
      }}
    >
      <DialogContent
        closeDisabled={isProcessing}
        onEscapeKeyDown={(e) => {
          if (isProcessing) e.preventDefault();
        }}
        className="flex max-h-[90vh] max-w-xl flex-col overflow-hidden p-0"
      >
        <DialogHeader>
          <div className="flex items-center gap-2.5">
            <TableIcon className="h-4 w-4 text-[#087443]" aria-hidden="true" />
            <DialogTitle>Impor File Excel</DialogTitle>
          </div>
          <DialogDescription>
            Unggah file Olah Data Survei dan Form Penilaian Wawancara (.xlsx atau .xls).
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 overflow-y-auto px-6 py-5">
          {/* Dropzone dengan button aksesibel penuh (zero clickable div) */}
          <div
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
          >
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept=".xlsx,.xls"
              onChange={(e) => {
                if (e.target.files) handleFilesAdded(e.target.files);
                e.target.value = '';
              }}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className={`flex w-full flex-col items-center justify-center gap-2.5 rounded-xl border-2 border-dashed p-6 text-center transition ${
                isDragging
                  ? 'border-[#087443] bg-emerald-50'
                  : 'border-zinc-300 bg-slate-50 hover:border-[#087443] hover:bg-emerald-50'
              }`}
            >
              <UploadIcon className="h-5 w-5 text-[#087443]" aria-hidden="true" />
              <div>
                <p className="text-sm font-medium text-zinc-950">
                  Tarik file Excel ke sini, atau <span className="font-semibold text-[#087443] underline underline-offset-4">pilih file</span>
                </p>
                <p className="mt-1 text-xs font-normal text-zinc-600">
                  Boleh 1 atau 2 file (.xlsx atau .xls); jenis filenya dikenali otomatis.
                </p>
              </div>
            </button>
          </div>

          {/* Daftar File yang Terdeteksi */}
          {files.length > 0 && (
            <div className="space-y-2.5">
              <p className="text-xs font-medium text-zinc-700">
                File terpilih ({files.length} dari 2)
              </p>
              <div className="space-y-2">
                {files.map((item, idx) => (
                  <div
                    key={`${item.file.name}-${idx}`}
                    className="flex items-center justify-between gap-3 rounded-lg border border-zinc-200 bg-white px-3.5 py-2.5"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <FileTextIcon className="h-4 w-4 shrink-0 text-zinc-700" aria-hidden="true" />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="max-w-[240px] truncate text-xs font-medium text-zinc-950">
                            {item.file.name}
                          </span>
                          <span
                            className={`rounded-md px-2 py-0.5 text-[11px] font-medium ${
                              item.type === 'olah_data'
                                ? 'border border-sky-200 bg-sky-50 text-[#0C4A6E]'
                                : item.type === 'form_penilaian'
                                ? 'border border-emerald-200 bg-emerald-50 text-[#0E5A43]'
                                : 'border border-amber-200 bg-amber-50 text-amber-900'
                            }`}
                          >
                            {item.type === 'olah_data'
                              ? 'Survei (Olah Data)'
                              : item.type === 'form_penilaian'
                              ? 'Form Penilaian Wawancara'
                              : 'Format file belum dikenali'}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[11px] font-normal text-zinc-600">
                          {(item.file.size / 1024).toFixed(1)} KB, {item.sheetNames.length} lembar kerja (sheet)
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleRemoveFile(idx)}
                      disabled={isProcessing}
                      aria-label={`Hapus file ${item.file.name}`}
                      className="inline-flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-lg text-zinc-600 transition hover:bg-red-50 hover:text-[#B91C1C] disabled:opacity-40 sm:h-8 sm:w-8"
                    >
                      <TrashIcon className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Pilihan file survei jika mengunggah dua file survei (Radix RadioGroup) */}
          {hasTwoSurveys && (
            <div className="space-y-2.5 rounded-lg border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-950">
              <div className="flex items-start gap-2">
                <ExclamationTriangleIcon className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
                <p className="font-normal">
                  <span className="font-semibold">Kedua file terdeteksi sebagai file survei.</span>{' '}
                  Pilih salah satu file sebagai data survei utama:
                </p>
              </div>
              <RadioGroup
                value={String(selectedSurveyIndex)}
                onValueChange={(v) => setSelectedSurveyIndex(Number(v))}
                className="pl-6"
              >
                {surveyFiles.map((sf, sIdx) => {
                  const id = `survey-choice-${sIdx}`;
                  return (
                    <div key={id} className="flex items-center gap-2">
                      <RadioGroupItem value={String(sIdx)} id={id} />
                      <label htmlFor={id} className="font-medium text-zinc-950">
                        {sf.file.name}
                      </label>
                    </div>
                  );
                })}
              </RadioGroup>
            </div>
          )}

          {hasTwoInterviews && (
            <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-950">
              <ExclamationTriangleIcon className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
              <p className="font-normal">
                <span className="font-semibold">Kedua file adalah Form Penilaian Wawancara.</span>{' '}
                Tambahkan file Olah Data Survei sebagai data utama peserta (nama, Nomor Induk Pegawai/NIP, dan instansi).
              </p>
            </div>
          )}

          {hasOnlyInterview && (
            <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-950">
              <ExclamationTriangleIcon className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
              <p className="font-normal">
                <span className="font-semibold">Baru ada file wawancara.</span>{' '}
                Tambahkan juga file Olah Data Survei agar daftar peserta dapat dimuat.
              </p>
            </div>
          )}

          {hasOnlySurvey && (
            <div className="flex items-start gap-2 rounded-lg border border-sky-200 bg-sky-50 p-3.5 text-xs text-[#0C4A6E]">
              <InfoCircledIcon className="mt-0.5 h-4 w-4 shrink-0 text-[#0369A1]" aria-hidden="true" />
              <p className="font-normal">
                <span className="font-semibold text-zinc-950">Form Penilaian Wawancara tidak disertakan.</span>{' '}
                Nilai Survei tetap diproses, sementara nilai Wawancara dan Nilai Akhir Berbobot berstatus Belum dinilai.
              </p>
            </div>
          )}

          {surveyFiles.length === 1 && interviewFiles.length === 1 && (
            <div className="flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3.5 text-xs text-[#0E5A43]">
              <CheckCircledIcon className="mt-0.5 h-4 w-4 shrink-0 text-[#087443]" aria-hidden="true" />
              <p className="font-normal">
                <span className="font-semibold text-zinc-950">Kedua file lengkap.</span>{' '}
                File Olah Data Survei dan Form Penilaian Wawancara siap diproses.
              </p>
            </div>
          )}

          {errorMessage && (
            <div role="alert" className="flex flex-col gap-2.5 rounded-lg border border-red-200 bg-red-50 p-3.5 text-xs text-[#991B1B]">
              <div className="flex items-start gap-2">
                <ExclamationTriangleIcon className="mt-0.5 h-4 w-4 shrink-0 text-[#B91C1C]" aria-hidden="true" />
                <p>{errorMessage}</p>
              </div>
              {isNetworkBlockedError && (
                <div className="pl-6">
                  <button
                    type="button"
                    onClick={() => window.location.reload()}
                    className="inline-flex items-center gap-1.5 rounded-md border border-red-300 bg-white px-2.5 py-1 text-[11px] font-medium text-[#991B1B] transition hover:bg-red-100"
                  >
                    <ReloadIcon className="h-3 w-3" aria-hidden="true" />
                    Muat Ulang Halaman
                  </button>
                </div>
              )}
            </div>
          )}

          {successMessage && (
            <div role="status" className="flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3.5 text-xs text-[#0E5A43]">
              <CheckCircledIcon className="mt-0.5 h-4 w-4 shrink-0 text-[#087443]" aria-hidden="true" />
              <p>{successMessage}</p>
            </div>
          )}
        </div>

        <DialogFooter>
          <button
            type="button"
            onClick={onClose}
            disabled={isProcessing}
            className="rounded-lg border border-zinc-300 bg-white px-4 py-2 text-xs font-medium text-zinc-900 transition hover:bg-zinc-100 disabled:opacity-50"
          >
            Batal
          </button>

          <button
            type="button"
            onClick={handleStartImport}
            disabled={!isReady || hasOnlyInterview || isProcessing}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition ${
              isReady && !hasOnlyInterview && !isProcessing
                ? 'bg-[#087443] text-white hover:bg-[#065E36]'
                : 'cursor-not-allowed bg-zinc-200 text-zinc-600'
            }`}
          >
            {isProcessing ? (
              <>
                <ReloadIcon className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                Memproses file...
              </>
            ) : (
              <>
                <TableIcon className="h-3.5 w-3.5" aria-hidden="true" />
                Mulai Impor
              </>
            )}
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>

    <ConfirmDialog
      open={confirmReplaceOpen}
      onOpenChange={(open) => {
        if (!isProcessing) setConfirmReplaceOpen(open);
      }}
      title="Timpa Data Peserta Sebelumnya?"
      description="Kegiatan ini sudah memiliki data peserta. Impor ulang akan memperbarui/mengganti daftar peserta, skor survei, dan susunan tim sebelumnya sesuai file Excel baru."
      confirmLabel="Ya, Impor & Perbarui"
      tone="warning"
      loading={isProcessing}
      onConfirm={() => {
        void executeImport();
      }}
    />
    </>
  );
}
