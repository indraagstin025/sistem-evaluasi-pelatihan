'use client';

import React from 'react';
import Link from 'next/link';
import {
  ArrowRightIcon,
  BarChartIcon,
  MixerHorizontalIcon,
  PersonIcon,
  TargetIcon,
} from '@radix-ui/react-icons';
import { Progress } from '@/components/ui/progress';

interface StatCardsProps {
  kegiatanId?: string;
  viewerRole?: 'SUPER_ADMIN' | 'EVALUATOR';
  ringkasan?: {
    totalPeserta: number;
    totalValidSurvei: number;
    totalValidWawancara: number;
    rataRataSurveiL: number;
    rataRataWawancaraM: number;
    selisihTerbesarPositif?: any;
    selisihTerbesarNegatif?: any;
  };
}

export default function StatCards({
  kegiatanId,
  viewerRole = 'SUPER_ADMIN',
  ringkasan,
}: StatCardsProps) {
  const total = ringkasan?.totalPeserta ?? 0;
  const validSurvei = ringkasan?.totalValidSurvei ?? 0;
  const validWawancara = ringkasan?.totalValidWawancara ?? 0;

  const lVal =
    validSurvei > 0 && ringkasan?.rataRataSurveiL !== undefined
      ? ringkasan.rataRataSurveiL.toFixed(2)
      : '0.00';
  const mVal =
    validWawancara > 0 && ringkasan?.rataRataWawancaraM !== undefined
      ? ringkasan.rataRataWawancaraM.toFixed(2)
      : '0.00';

  const maxPos = ringkasan?.selisihTerbesarPositif?.selisih;
  const maxNeg = ringkasan?.selisihTerbesarNegatif?.selisih;
  const hasPos = typeof maxPos === 'number' && !isNaN(maxPos);
  const hasNeg = typeof maxNeg === 'number' && !isNaN(maxNeg);

  const selisihDisplay = hasPos
    ? `${maxPos >= 0 ? '+' : ''}${maxPos.toFixed(2)} poin`
    : 'Belum dinilai';
  const subSelisih =
    hasPos && hasNeg
      ? `Selisih terendah ${maxNeg.toFixed(2)} sampai dengan tertinggi ${maxPos >= 0 ? '+' : ''}${maxPos.toFixed(2)} (Wawancara - Survei)`
      : 'Belum ada perbandingan';

  const lRentangText =
    validSurvei === 0
      ? 'Belum ada data survei (skala 0–100)'
      : (ringkasan?.rataRataSurveiL ?? 0) >= 76
      ? 'Kategori Optimal (76–100)'
      : (ringkasan?.rataRataSurveiL ?? 0) >= 51
      ? 'Kategori Baik (51–75)'
      : 'Perlu Ditingkatkan (< 51)';

  const wawancaraCoverage =
    total > 0 ? Math.round((validWawancara / total) * 100) : 0;

  const secondaryStats = [
    {
      id: 'peserta',
      title: 'Total peserta',
      value: `${total} peserta`,
      detail: `${validSurvei} peserta sudah mengisi survei, ${validWawancara} peserta sudah diwawancarai`,
      icon: PersonIcon,
      iconWrap: 'bg-emerald-50 text-[#087443] border-emerald-200',
      progress: null as number | null,
      href: kegiatanId
        ? viewerRole === 'SUPER_ADMIN'
          ? `/kegiatan/${kegiatanId}/input-data`
          : `/kegiatan/${kegiatanId}/pantau-wawancara`
        : undefined,
      ctaLabel: viewerRole === 'SUPER_ADMIN' ? 'Kelola data' : 'Lihat peserta',
    },
    {
      id: 'cakupan',
      title: 'Cakupan wawancara',
      value: `${wawancaraCoverage}%`,
      detail: `${validWawancara} dari ${total} peserta sudah diwawancarai`,
      icon: TargetIcon,
      iconWrap: 'bg-sky-50 text-[#0369A1] border-sky-200',
      progress: wawancaraCoverage,
      href: kegiatanId ? `/kegiatan/${kegiatanId}/pantau-wawancara` : undefined,
      ctaLabel: 'Pantau progres',
    },
    {
      id: 'selisih',
      title: 'Selisih tertinggi',
      value: selisihDisplay,
      detail: subSelisih,
      icon: MixerHorizontalIcon,
      iconWrap: 'bg-amber-50 text-[#B45309] border-amber-200',
      progress: null as number | null,
      href: kegiatanId ? `/kegiatan/${kegiatanId}/perbandingan` : undefined,
      ctaLabel: 'Lihat grafik',
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
      {/* Hero Asymmetric BPSDM Emerald Card */}
      <div className="flex flex-col justify-between rounded-2xl bg-[#126E55] p-6 text-white shadow-[0_1px_2px_rgba(9,9,11,0.06)] lg:col-span-5">
        <div>
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#D1FAE5]">
              Nilai Utama Evaluasi (Rata-rata Survei &amp; Wawancara)
            </p>
            <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white/15 text-white">
              <BarChartIcon className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>

          <div className="mt-5 grid grid-cols-2 divide-x divide-white/20">
            <div className="pr-4">
              <p className="text-xs font-medium text-[#ECFDF5]">
                Rata-rata Survei (L, skala 0–100)
              </p>
              <p className="mt-1.5 text-3xl font-bold leading-none tracking-tight text-white tabular-nums sm:text-[34px]">
                {lVal}
              </p>
              <p className="mt-2 text-[11px] font-normal text-[#D1FAE5]">
                {lRentangText}
              </p>
            </div>

            <div className="pl-4">
              <p className="text-xs font-medium text-[#ECFDF5]">
                Rata-rata Wawancara (M, skala 0–100)
              </p>
              <p className="mt-1.5 text-3xl font-bold leading-none tracking-tight text-white tabular-nums sm:text-[34px]">
                {mVal}
              </p>
              <p className="mt-2 text-[11px] font-normal text-[#D1FAE5]">
                {validWawancara} dari {total} peserta sudah diwawancarai
              </p>
            </div>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-white/20 pt-3.5 text-xs">
          <span className="font-normal text-[#ECFDF5]">
            Selisih tertinggi (Wawancara - Survei):{' '}
            <strong className="font-semibold text-white tabular-nums">{selisihDisplay}</strong>
          </span>
          {kegiatanId && (
            <Link
              href={`/kegiatan/${kegiatanId}/perbandingan`}
              className="inline-flex items-center gap-1 rounded-md px-2 py-1 font-semibold text-white underline-offset-4 transition hover:bg-white/15 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              <span>Bandingkan</span>
              <ArrowRightIcon className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          )}
        </div>
      </div>

      {/* Right Ledger Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 lg:col-span-7">
        {secondaryStats.map((stat) => {
          const Icon = stat.icon;
          const cardBody = (
            <>
              <div>
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-zinc-700">{stat.title}</p>
                  <span
                    className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${stat.iconWrap}`}
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                </div>
                <p className="mt-3 text-[28px] font-bold leading-tight tracking-tight text-zinc-950 tabular-nums">
                  {stat.value}
                </p>
                {stat.progress !== null && (
                  <Progress
                    value={stat.progress}
                    aria-hidden="true"
                    className="mt-2.5 h-1.5 bg-slate-100"
                    indicatorClassName="bg-[#00833F]"
                  />
                )}
              </div>

              <div className="mt-4 border-t border-zinc-100 pt-2.5">
                <p className="text-xs font-normal text-zinc-600">{stat.detail}</p>
                {stat.href && (
                  <span className="mt-2 inline-flex items-center gap-1 text-[11.5px] font-semibold text-[#087443] transition-transform group-hover:translate-x-0.5">
                    <span>{stat.ctaLabel}</span>
                    <ArrowRightIcon className="h-3 w-3" aria-hidden="true" />
                  </span>
                )}
              </div>
            </>
          );

          if (stat.href) {
            return (
              <Link
                key={stat.id}
                href={stat.href}
                className="group interactive-card-lift flex flex-col justify-between rounded-2xl border border-zinc-200 bg-white p-5 shadow-[0_1px_2px_rgba(9,9,11,0.04)] hover:border-[#087443]/60 hover:shadow-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087443]"
              >
                {cardBody}
              </Link>
            );
          }

          return (
            <div
              key={stat.id}
              className="flex flex-col justify-between rounded-2xl border border-zinc-200 bg-white p-5 shadow-[0_1px_2px_rgba(9,9,11,0.04)]"
            >
              {cardBody}
            </div>
          );
        })}
      </div>
    </div>
  );
}
