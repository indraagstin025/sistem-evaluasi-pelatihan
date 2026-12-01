'use client';

import React from 'react';
import Link from 'next/link';
import {
  CheckCircledIcon,
  ExclamationTriangleIcon,
  InfoCircledIcon,
} from '@radix-ui/react-icons';

interface WarningBannerProps {
  daftarKosong?: any[];
  totalPeserta?: number;
  eksposeHref?: string;
  inputDataHref?: string;
  pantauHref?: string;
}

export default function WarningBanner({
  daftarKosong,
  totalPeserta = 0,
  eksposeHref = '/ekspose',
  inputDataHref = '/peserta',
  pantauHref,
}: WarningBannerProps) {
  const count = daftarKosong?.length ?? 0;
  const firstP = daftarKosong?.[0];

  if (totalPeserta === 0) {
    return (
      <div className="flex flex-col justify-between gap-3 rounded-2xl border border-sky-200 bg-sky-50 px-5 py-3.5 sm:flex-row sm:items-center">
        <div className="flex items-start gap-2.5 text-xs sm:items-center sm:text-sm">
          <InfoCircledIcon className="mt-0.5 h-4 w-4 shrink-0 text-[#0369A1] sm:mt-0" aria-hidden="true" />
          <p className="font-normal text-zinc-700">
            <span className="font-semibold text-zinc-950">Belum ada data peserta.</span>{' '}
            Impor file Excel hasil survei atau wawancara untuk memulai.
          </p>
        </div>

        <Link
          href={inputDataHref}
          className="inline-flex shrink-0 items-center justify-center self-start rounded-xl border border-sky-300 bg-white px-3.5 py-2 text-xs font-semibold text-[#0369A1] transition hover:bg-sky-100 sm:self-auto"
        >
          Impor File Excel
        </Link>
      </div>
    );
  }

  if (count === 0) {
    return (
      <div className="flex flex-col justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-3.5 sm:flex-row sm:items-center">
        <div className="flex items-start gap-2.5 text-xs sm:items-center sm:text-sm">
          <CheckCircledIcon className="mt-0.5 h-4 w-4 shrink-0 text-[#087443] sm:mt-0" aria-hidden="true" />
          <p className="font-normal text-zinc-800">
            <span className="font-semibold text-[#0E5A43]">Data sudah lengkap.</span>{' '}
            Semua peserta sudah mengisi survei dan sudah diwawancarai.
          </p>
        </div>

        <Link
          href={eksposeHref}
          className="inline-flex shrink-0 items-center justify-center self-start rounded-xl bg-[#087443] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#065E36] sm:self-auto"
        >
          Lihat Slide Ekspose (Presentasi Hasil)
        </Link>
      </div>
    );
  }

  const targetKosongHref =
    pantauHref || (firstP?.id ? `/peserta/${firstP.id}` : inputDataHref);

  return (
    <div className="flex flex-col justify-between gap-3 rounded-2xl border border-amber-300 bg-amber-50 px-5 py-3.5 sm:flex-row sm:items-center">
      <div className="flex items-start gap-2.5 text-xs sm:items-center sm:text-sm">
        <ExclamationTriangleIcon className="mt-0.5 h-4 w-4 shrink-0 text-[#B45309] sm:mt-0" aria-hidden="true" />
        <p className="font-normal text-zinc-800">
          <span className="font-semibold text-amber-900">Perlu dilengkapi:</span>{' '}
          {count} peserta belum memiliki nilai wawancara{' '}
          {firstP
            ? `(misalnya: ${firstP.nama}${count > 1 ? ` dan ${count - 1} peserta lainnya` : ''})`
            : ''}
          . Nilai yang kosong dicatat sebagai Belum dinilai, bukan nol.
        </p>
      </div>

      <Link
        href={targetKosongHref}
        className="inline-flex shrink-0 items-center justify-center self-start rounded-xl bg-[#087443] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#065E36] sm:self-auto"
      >
        Lihat Nilai Belum Terisi di Pantau Wawancara
      </Link>
    </div>
  );
}
