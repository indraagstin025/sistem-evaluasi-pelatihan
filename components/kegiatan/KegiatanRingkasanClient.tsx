'use client';
import { kegiatanDemo, dokumenSimulasi } from '@/lib/simulasi';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ExclamationTriangleIcon } from '@radix-ui/react-icons';
import StatCards from '@/components/dashboard/StatCards';
import WarningBanner from '@/components/dashboard/WarningBanner';
import ChartEksposeOverview from '@/components/dashboard/ChartEksposeOverview';
import KegiatanWorkflowChecklist from '@/components/kegiatan/KegiatanWorkflowChecklist';
import { StatusBanner } from '@/components/ui/status-banner';
import { KegiatanRingkasanSkeleton } from '@/components/ui/page-skeletons';
import {
  fetchJsonWithCache,
  getClientCache,
  setClientCache,
} from '@/lib/client-cache';
import { formatClientErrorMessage } from '@/lib/client-error';

interface KegiatanRingkasanClientProps {
  kegiatanId: string;
  initialData?: any;
}

function getSurveySkor(p: any, kode: string): number | null {
  const found = (p.survey || []).find((s: any) => s.kode === kode);
  return typeof found?.skor === 'number' ? found.skor : null;
}

function getWawancaraNilai(p: any, kriteria: string): number | null {
  const found = (p.wawancara || []).find((w: any) => w.kriteria === kriteria);
  return typeof found?.nilai === 'number' ? found.nilai : null;
}

export default function KegiatanRingkasanClient({
  kegiatanId,
  initialData,
}: KegiatanRingkasanClientProps) {
  const apiUrl = `/api/kegiatan/${kegiatanId}`;
  const cachedEntry = initialData ? null : getClientCache<{ success: boolean; data: any }>(apiUrl);

  const [data, setData] = useState<any>(initialData ?? cachedEntry?.data?.data ?? null);
  const [loading, setLoading] = useState(!initialData && !cachedEntry?.data?.data);
  const [error, setError] = useState<string | null>(null);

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
          setError(json.error || 'Gagal memuat ringkasan kegiatan. Coba muat ulang halaman.');
        }
        return;
      }
      setData(json.data);
    } catch (err: any) {
      if (!options?.silent) {
        setError(
          formatClientErrorMessage(
            err,
            'Gagal memuat ringkasan kegiatan. Coba muat ulang halaman.'
          )
        );
      }
    } finally {
      if (!options?.silent) setLoading(false);
    }
  };

  useEffect(() => {
    if (initialData) {
      setData(initialData);
      setClientCache(apiUrl, { success: true, data: initialData });
      setLoading(false);
      return;
    }
    const existing = getClientCache<{ success: boolean; data: any }>(apiUrl);
    if (existing?.data?.data) {
      setData(existing.data.data);
      setLoading(false);
      void loadData({ force: true, silent: true });
      return;
    }
    void loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kegiatanId, initialData]);

  const peserta: any[] = data?.peserta || [];
  const selisihImport: any[] = data?.selisihImport || [];

  const computed = useMemo(() => {
    const chartPeserta = peserta.map((p) => ({
      id: p.id,
      nama: p.nama,
      s_panjang: getSurveySkor(p, 'L4_01'),
      s_tujuan: getSurveySkor(p, 'L4_02'),
      s_manfaat: getSurveySkor(p, 'L4_03'),
      w_menengah: getWawancaraNilai(p, 'menengah'),
      w_panjang: getWawancaraNilai(p, 'jangkaPanjang'),
      w_tujuan: getWawancaraNilai(p, 'seluruhTujuan'),
      w_manfaat: getWawancaraNilai(p, 'manfaat'),
      w_komunikasi: getWawancaraNilai(p, 'komunikasi'),
    }));

    const daftarKosong = peserta.filter((p) => {
      const m = p.hasil?.rataWawancaraM;
      return m === null || m === undefined;
    });

    const validSurvei = peserta.filter(
      (p) => typeof p.hasil?.rataSurveiL === 'number'
    );
    const validWawancara = peserta.filter(
      (p) => typeof p.hasil?.rataWawancaraM === 'number'
    );
    const validSelisih = peserta.filter(
      (p) => typeof p.hasil?.selisih === 'number'
    );

    const rataRataSurveiL =
      validSurvei.length > 0
        ? validSurvei.reduce((a, p) => a + p.hasil.rataSurveiL, 0) / validSurvei.length
        : 0;
    const rataRataWawancaraM =
      validWawancara.length > 0
        ? validWawancara.reduce((a, p) => a + p.hasil.rataWawancaraM, 0) /
          validWawancara.length
        : 0;

    let selisihTerbesarPositif: any = null;
    let selisihTerbesarNegatif: any = null;
    for (const p of validSelisih) {
      const val = p.hasil.selisih;
      if (!selisihTerbesarPositif || val > selisihTerbesarPositif.selisih) {
        selisihTerbesarPositif = { nama: p.nama, selisih: val };
      }
      if (!selisihTerbesarNegatif || val < selisihTerbesarNegatif.selisih) {
        selisihTerbesarNegatif = { nama: p.nama, selisih: val };
      }
    }

    return {
      chartPeserta,
      daftarKosong,
      ringkasan: {
        totalPeserta: peserta.length,
        totalValidSurvei: validSurvei.length,
        totalValidWawancara: validWawancara.length,
        rataRataSurveiL,
        rataRataWawancaraM,
        selisihTerbesarPositif,
        selisihTerbesarNegatif,
      },
    };
  }, [peserta]);

  if (loading) {
    return <KegiatanRingkasanSkeleton />;
  }

  if (error) {
    return <StatusBanner tone="error" title="Gagal memuat kegiatan" message={error} />;
  }

  const simulasi = peserta.filter(p => p.inovasiProper?.dokumenFileId &&
    (kegiatanDemo(data?.kegiatan?.nama) || dokumenSimulasi(p.inovasiProper.dokumenNama))).length;
  return (
    <div className="space-y-6">
      {simulasi > 0 && <StatusBanner tone="warning" title="Ada dokumen simulasi"
        message={`Jumlah dokumen Proper mencakup ${simulasi} dokumen simulasi. Periksa rinciannya di Pantau Wawancara.`} />}
      <StatCards
        kegiatanId={kegiatanId}
        viewerRole={data?.viewerRole}
        ringkasan={computed.ringkasan}
      />

      {data?.viewerRole === 'SUPER_ADMIN' && (
        <KegiatanWorkflowChecklist
          kegiatanId={kegiatanId}
          totalPeserta={peserta.length}
          teams={data?.tim || []}
          totalWawancaraSelesai={
            peserta.filter((p) => Boolean(p.wawancaraSelesaiAt && p.inovasiProper)).length
          }
          totalProper={peserta.filter((p) => Boolean(p.inovasiProper?.dokumenFileId)).length}
        />
      )}

      <ChartEksposeOverview
        peserta={computed.chartPeserta}
        eksposeHref={`/kegiatan/${kegiatanId}/ekspose`}
      />

      <WarningBanner
        daftarKosong={computed.daftarKosong}
        totalPeserta={peserta.length}
        eksposeHref={`/kegiatan/${kegiatanId}/ekspose`}
        inputDataHref={`/kegiatan/${kegiatanId}/input-data`}
        pantauHref={`/kegiatan/${kegiatanId}/pantau-wawancara?status=ada_kosong`}
      />

      {selisihImport.length > 0 && (
        <section
          aria-labelledby="selisih-import-title"
          className="flex flex-col justify-between gap-3 rounded-2xl border border-amber-300 bg-amber-50 px-5 py-3.5 sm:flex-row sm:items-center"
        >
          <div className="flex items-start gap-2.5">
            <ExclamationTriangleIcon
              className="mt-0.5 h-4 w-4 shrink-0 text-[#B45309]"
              aria-hidden="true"
            />
            <div>
              <h2 id="selisih-import-title" className="text-xs font-bold text-amber-950 sm:text-sm">
                Peringatan Selisih Nilai Antarfile Excel ({selisihImport.length} temuan)
              </h2>
              <p className="mt-0.5 text-xs text-zinc-800">
                Ditemukan {selisihImport.length} angka berbeda antara <strong>Form Penilaian</strong> dan sheet Ekspose. Form Penilaian menjadi acuan impor wawancara. Perhitungan mengikuti nilai yang tersimpan saat ini.
              </p>
            </div>
          </div>
          <Link
            href={`/kegiatan/${kegiatanId}/input-data`}
            className="inline-flex min-h-[38px] shrink-0 items-center justify-center self-start rounded-xl border border-amber-300 bg-white px-3.5 py-2 text-xs font-semibold text-amber-900 transition hover:bg-amber-100 sm:self-auto"
          >
            Lihat Rincian di Impor Olah Data &rarr;
          </Link>
        </section>
      )}
    </div>
  );
}
