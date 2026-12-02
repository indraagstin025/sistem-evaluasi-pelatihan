'use client';

import React, { useId, useState } from 'react';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import type { HasilSurveiTimSummary } from '@/app/api/kegiatan/[id]/hasil-survei/route';

function fmtDec(val: number | null | undefined): string {
  if (typeof val !== 'number' || Number.isNaN(val)) return '-';
  return val.toLocaleString('id-ID', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export default function HasilSurveiTimView({
  data,
}: {
  data: HasilSurveiTimSummary;
}) {
  const captionId = useId();
  const [highlightedKode, setHighlightedKode] = useState<string | null>(null);

  return (
    <div className="space-y-6 pb-12">
      {/* Header Konteks Hasil Survei Tim */}
      <div className="space-y-2">
        <h2 className="text-xl font-semibold tracking-tight text-zinc-950">
          Hasil survei tim
        </h2>
        <p className="text-xs text-zinc-600">
          {data.kegiatanNama}
          {data.timNames.length > 0 ? ` · ${data.timNames.join(', ')}` : ''}
        </p>
        <div>
          <span className="inline-flex rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-[#0E5A43]">
            Hanya peserta yang ditugaskan kepada tim Anda
          </span>
        </div>
      </div>

      {/* 4 Kartu Statistik Ringkas */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-zinc-200 bg-white p-5">
          <p className="text-xs font-medium text-zinc-600">Peserta tim</p>
          <p className="mt-2 text-2xl font-bold text-zinc-950 tabular-nums">
            {data.totalPesertaTim}
          </p>
          <p className="mt-1 text-[11px] text-zinc-600">Penugasan terbaru</p>
        </div>

        <div className="rounded-2xl border border-zinc-200 bg-white p-5">
          <p className="text-xs font-medium text-zinc-600">Memiliki nilai survei</p>
          <p className="mt-2 text-2xl font-bold text-[#087443] tabular-nums">
            {data.memilikiNilaiSurvei}
          </p>
          <p className="mt-1 text-[11px] text-zinc-600">
            Minimal satu dari tiga indikator terisi
          </p>
        </div>

        <div className="rounded-2xl border border-zinc-200 bg-white p-5">
          <p className="text-xs font-medium text-zinc-600">Belum ada nilai survei</p>
          <p className="mt-2 text-2xl font-bold text-amber-800 tabular-nums">
            {data.belumAdaNilaiSurvei}
          </p>
          <p className="mt-1 text-[11px] text-zinc-600">
            Data kosong tidak dihitung sebagai nol
          </p>
        </div>

        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
          <p className="text-xs font-semibold text-[#0E5A43]">Rerata survei tim</p>
          <p className="mt-2 text-2xl font-bold text-[#0E5A43] tabular-nums">
            {fmtDec(data.rerataSurveiTim)}
          </p>
          <p className="mt-1 text-[11px] text-[#0E5A43]">
            Skala 0–100 · rata-rata nilai peserta yang tersedia
          </p>
        </div>
      </div>

      {/* Grafik Hasil Survei Peserta Tim (3 Indikator Skala 1-4) */}
      <section className="space-y-4 rounded-2xl border border-zinc-200 bg-white p-5">
        <div>
          <h3 className="text-base font-semibold text-zinc-950">
            Grafik hasil survei peserta tim
          </h3>
          <p className="mt-0.5 text-xs text-zinc-600">
            Dihitung dari tiga indikator survei peserta tim Anda (skala 1–4). Klik batang indikator
            untuk menyorot kolom nilai terkait pada tabel di bawah.
          </p>
        </div>

        <div className="divide-y divide-zinc-200">
          {data.indikator.map((ind, idx) => {
            const pct =
              typeof ind.rataRataSkala4 === 'number'
                ? Math.min(100, Math.max(0, (ind.rataRataSkala4 / 4) * 100))
                : 0;
            const isSelected = highlightedKode === ind.kode;
            return (
              <div key={ind.kode} className="py-2 first:pt-0 last:pb-0">
                <Tooltip>
                  <TooltipTrigger asChild>
                    <button
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() =>
                        setHighlightedKode((curr) => (curr === ind.kode ? null : ind.kode))
                      }
                      className={`w-full space-y-2 rounded-xl px-3 py-2.5 text-left transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087443] ${
                        isSelected
                          ? 'bg-emerald-50/70 ring-1 ring-[#087443]'
                          : 'hover:bg-zinc-50'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-semibold text-zinc-950">{ind.judul}</span>
                        <span className="font-semibold text-[#087443] tabular-nums">
                          {ind.rataRataSkala4 !== null ? `${fmtDec(ind.rataRataSkala4)} / 4` : '- / 4'}
                        </span>
                      </div>
                      <div
                        aria-hidden="true"
                        className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100"
                      >
                        <div
                          data-animate="true"
                          style={{
                            width: `${pct}%`,
                            animationDelay: `${idx * 60}ms`,
                          }}
                          className="chart-bar-x h-full rounded-full bg-[#087443] transition-colors"
                        />
                      </div>
                      <p className="text-[11px] text-zinc-600">
                        {ind.jumlahTerisi} dari {ind.totalPeserta} peserta memiliki nilai
                        {isSelected ? ' · Kolom tabel sedang disorot (klik lagi untuk melepas)' : ''}
                      </p>
                    </button>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p className="font-semibold">{ind.judul}</p>
                    <p className="font-mono text-[10px]">
                      Skor rata-rata: {ind.rataRataSkala4 !== null ? fmtDec(ind.rataRataSkala4) : '-'} / 4,00 ({Math.round(pct)}%)
                    </p>
                  </TooltipContent>
                </Tooltip>
              </div>
            );
          })}
        </div>
      </section>

      {/* Tabel Rincian Survei Peserta Tim */}
      <section className="overflow-hidden rounded-2xl border border-zinc-200 bg-white p-5">
        <div className="border-b border-zinc-200 pb-3.5">
          <h3 className="text-base font-semibold text-zinc-950">
            Rincian survei peserta tim
          </h3>
          <p className="mt-0.5 text-xs text-zinc-600">
            Nilai per indikator pada skala 1–4. Rerata peserta dikonversi ke skala 0–100; indikator
            kosong tidak dihitung. Status pengisian mengikuti data survei alumni dan atasan terbaru.
          </p>
        </div>

        {data.peserta.length === 0 ? (
          <div className="py-10 text-center text-xs text-zinc-600">
            Belum ada peserta yang ditugaskan ke tim Anda pada kegiatan ini.
          </div>
        ) : (
          <div
            tabIndex={0}
            role="region"
            aria-labelledby={captionId}
            className="mt-4 overflow-x-auto focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-950"
          >
            <table className="min-w-[820px] w-full divide-y divide-zinc-200 text-left text-xs">
              <caption id={captionId} className="sr-only">
                Rincian skor survei 3 indikator, rerata survei, dan status pengisian alumni serta
                atasan untuk peserta tim Anda
              </caption>
              <thead className="sticky top-0 z-10 bg-sky-50 text-[11px] font-semibold uppercase tracking-wide text-slate-600">
                <tr>
                  <th scope="col" className="px-3 py-3">
                    Peserta / Instansi
                  </th>
                  <th
                    scope="col"
                    className={`px-3 py-3 text-right whitespace-nowrap transition-colors ${
                      highlightedKode === 'L4_01' ? 'bg-emerald-100 text-[#0E5A43]' : ''
                    }`}
                  >
                    Jangka Panjang
                  </th>
                  <th
                    scope="col"
                    className={`px-3 py-3 text-right whitespace-nowrap transition-colors ${
                      highlightedKode === 'L4_02' ? 'bg-emerald-100 text-[#0E5A43]' : ''
                    }`}
                  >
                    Tujuan
                  </th>
                  <th
                    scope="col"
                    className={`px-3 py-3 text-right whitespace-nowrap transition-colors ${
                      highlightedKode === 'L4_03' ? 'bg-emerald-100 text-[#0E5A43]' : ''
                    }`}
                  >
                    Manfaat
                  </th>
                  <th scope="col" className="px-3 py-3 text-right whitespace-nowrap">
                    Rerata Survei
                  </th>
                  <th scope="col" className="px-3 py-3 text-center whitespace-nowrap">
                    Status Alumni
                  </th>
                  <th scope="col" className="px-3 py-3 text-center whitespace-nowrap">
                    Status Atasan
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200">
                {data.peserta.map((p) => (
                  <tr key={p.id} className="transition-colors hover:bg-slate-50">
                    <th scope="row" className="px-3 py-3 text-left font-normal align-middle">
                      <div className="font-bold text-[#0E5A43]">{p.nama}</div>
                      <div className="mt-0.5 text-[11.5px] font-normal text-zinc-500">{p.instansi || '-'}</div>
                    </th>
                    <td
                      className={`px-3 py-3 text-right tabular-nums align-middle transition-colors ${
                        highlightedKode === 'L4_01'
                          ? 'bg-emerald-50/80 font-bold text-[#0E5A43]'
                          : 'text-zinc-700'
                      }`}
                    >
                      {fmtDec(p.s_panjang)}
                    </td>
                    <td
                      className={`px-3 py-3 text-right tabular-nums align-middle transition-colors ${
                        highlightedKode === 'L4_02'
                          ? 'bg-emerald-50/80 font-bold text-[#0E5A43]'
                          : 'text-zinc-700'
                      }`}
                    >
                      {fmtDec(p.s_tujuan)}
                    </td>
                    <td
                      className={`px-3 py-3 text-right tabular-nums align-middle transition-colors ${
                        highlightedKode === 'L4_03'
                          ? 'bg-emerald-50/80 font-bold text-[#0E5A43]'
                          : 'text-zinc-700'
                      }`}
                    >
                      {fmtDec(p.s_manfaat)}
                    </td>
                    <td className="px-3 py-3 text-right font-bold text-zinc-950 tabular-nums align-middle">
                      {fmtDec(p.rataSurveiL)}
                    </td>
                    <td className="px-3 py-3 text-center align-middle">
                      <span
                        className={`inline-flex rounded-md border px-2 py-0.5 text-[11px] font-semibold ${
                          p.statusAlumni === 'Sudah Isi'
                            ? 'border-emerald-200 bg-emerald-50 text-[#0E5A43]'
                            : 'border-amber-200 bg-amber-50 text-amber-900'
                        }`}
                      >
                        {p.statusAlumni}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-center align-middle">
                      <span
                        className={`inline-flex rounded-md border px-2 py-0.5 text-[11px] font-semibold ${
                          p.statusAtasan === 'Sudah Isi'
                            ? 'border-emerald-200 bg-emerald-50 text-[#0E5A43]'
                            : 'border-amber-200 bg-amber-50 text-amber-900'
                        }`}
                      >
                        {p.statusAtasan}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
