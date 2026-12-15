import { bacaRekapAktif, versiRekap } from '@/lib/rekap-aktif';
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireSession } from '@/lib/auth';
import { handleApiError } from '@/lib/api-error';
import { buatPembahasanGrafik } from '@/lib/ai';
import {
  buildKesimpulanContext,
  getAiDataReadiness,
  getKonfirmasiWawancaraMap,
  getRekapGrafikMap,
  PEMBAHASAN_KEYS,
  ringkasKonfirmasiUntukAi,
} from '@/lib/pembahasan-server';
import { EKSPOSE_SLIDE_KRITERIA_MAP } from '@/lib/wawancara-kriteria';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export async function GET(request: Request) {
  const guard = await requireSession(['SUPER_ADMIN']);
  if (!guard.ok) return guard.response;

  try {
    const { searchParams } = new URL(request.url);
    const kegiatanId = searchParams.get('kegiatanId') || '';
    if (!kegiatanId) {
      return NextResponse.json(
        { success: false, error: 'Parameter kegiatanId wajib diisi.' },
        { status: 400 }
      );
    }

    const totalPeserta = await prisma.peserta.count({ where: { kegiatanId } });
    if (totalPeserta === 0) {
      return NextResponse.json({ success: true, data: {} });
    }

    const { data: result } = await bacaRekapAktif(kegiatanId);
    return NextResponse.json({ success: true, data: result });
  } catch (error: unknown) {
    return handleApiError(error, 'GET /api/ai/pembahasan', 'Gagal memuat pembahasan AI.');
  }
}

export async function POST(request: Request) {
  const guard = await requireSession(['SUPER_ADMIN']);
  if (!guard.ok) return guard.response;

  try {
    const body = await request.json().catch(() => ({}));
    const url = new URL(request.url);
    const kegiatanId = String(body?.kegiatanId || url.searchParams.get('kegiatanId') || '').trim();
    if (!kegiatanId) {
      return NextResponse.json(
        { success: false, error: 'Parameter kegiatanId wajib diisi.' },
        { status: 400 }
      );
    }

    const readiness = await getAiDataReadiness(kegiatanId);
    if (readiness.status === 'blocked') {
      return NextResponse.json(
        {
          success: false,
          error: readiness.message,
        },
        { status: 400 }
      );
    }
    const totalPeserta = readiness.totalPeserta;

    const targetKey = body.grafikKey || 'all';
    const [rekapMap, konfirmasiMap] = await Promise.all([
      getRekapGrafikMap(kegiatanId),
      getKonfirmasiWawancaraMap(kegiatanId),
    ]);
    const keysToProcess =
      targetKey === 'all' ? ([...PEMBAHASAN_KEYS] as string[]) : ([targetKey] as string[]);

    const updatedMap: Record<string, any> = {};

    for (let i = 0; i < keysToProcess.length; i++) {
      const key = keysToProcess[i];
      const rekap = key === 'kesimpulan' ? undefined : (rekapMap as any)[key];
      if (key !== 'kesimpulan' && !rekap) continue;

      if (i > 0) {
        await new Promise((resolve) => setTimeout(resolve, 800));
      }

      const kesimpulanCtx =
        key === 'kesimpulan'
          ? await buildKesimpulanContext(kegiatanId, {
              totalPeserta,
              rekapMap,
              konfirmasiMap,
            })
          : undefined;

      const slideKeys =
        EKSPOSE_SLIDE_KRITERIA_MAP[key as keyof typeof EKSPOSE_SLIDE_KRITERIA_MAP];
      const slideKonfirmasiSummary =
        key !== 'kesimpulan' && slideKeys
          ? ringkasKonfirmasiUntukAi(konfirmasiMap, slideKeys)
          : undefined;

      const hasil = await buatPembahasanGrafik(
        key,
        rekap,
        kesimpulanCtx,
        slideKonfirmasiSummary
      );
      const payload = {
        versiRekap: versiRekap(key, rekap, konfirmasiMap, kesimpulanCtx),
        judul: hasil.judul,
        poin1: hasil.poin1,
        poin2: hasil.poin2,
        poin3: hasil.poin3,
        poin4: hasil.poin4,
        teksLengkap: hasil.teksLengkap,
        catatanKonfirmasi: hasil.catatanKonfirmasi ?? null,
        ringkasanKonteks: hasil.ringkasanKonteks ?? null,
        sumber: hasil.sumber,
      };
      const saved = await prisma.pembahasan.upsert({
        where: { kegiatanId_grafikKey: { kegiatanId, grafikKey: key } },
        update: payload,
        create: {
          kegiatanId,
          grafikKey: key,
          ...payload,
        },
      });
      updatedMap[key] = saved;
    }

    return NextResponse.json({
      success: true,
      message:
        targetKey === 'all'
          ? 'Berhasil memperbarui pembahasan seluruh grafik'
          : `Berhasil memperbarui pembahasan ${targetKey}`,
      data: updatedMap,
    });
  } catch (error: unknown) {
    return handleApiError(error, 'POST /api/ai/pembahasan', 'Gagal membuat pembahasan AI.');
  }
}

export async function PUT(request: Request) {
  const guard = await requireSession(['SUPER_ADMIN']);
  if (!guard.ok) return guard.response;

  try {
    const body = await request.json();
    const { kegiatanId, grafikKey, poin1, poin2, poin3, poin4 } = body;

    if (!kegiatanId || !grafikKey) {
      return NextResponse.json(
        { success: false, error: 'Parameter kegiatanId dan grafikKey wajib diisi.' },
        { status: 400 }
      );
    }

    if (!PEMBAHASAN_KEYS.some(k => k === grafikKey) ||
        ![poin1, poin2, poin3, poin4].every(p => typeof p === 'string' && p.trim())) {
      return NextResponse.json({success:false,error:'Lengkapi keempat poin pembahasan.'}, {status:400});
    }
    const { data } = await bacaRekapAktif(kegiatanId);
    const versi = data[grafikKey].versiRekap;
    if (body.versiRekap !== versi) {
      return NextResponse.json({success:false,error:'Rekap berubah sejak slide dibuka. Muat ulang dan periksa pembahasan.'}, {status:409});
    }
    const teksLengkap = [
      `1. ${poin1 || ''}`,
      `2. ${poin2 || ''}`,
      `3. ${poin3 || ''}`,
      `4. ${poin4 || ''}`,
    ].join('\n');

    const updated = await prisma.pembahasan.upsert({
      where: { kegiatanId_grafikKey: { kegiatanId, grafikKey } },
      update: {
        poin1: poin1 || '',
        poin2: poin2 || '',
        poin3: poin3 || '',
        poin4: poin4 || '',
        teksLengkap,
        sumber: 'manual',
        versiRekap: versi, catatanKonfirmasi: null, ringkasanKonteks: null,
      },
      create: {
        kegiatanId,
        grafikKey,
        judul: data[grafikKey].judul,
        poin1: poin1 || '',
        poin2: poin2 || '',
        poin3: poin3 || '',
        poin4: poin4 || '',
        teksLengkap,
        sumber: 'manual',
        versiRekap: versi, catatanKonfirmasi: null, ringkasanKonteks: null,
      },
    });

    return NextResponse.json({
      success: true,
      message: 'Perubahan pembahasan berhasil disimpan secara manual.',
      data: updated,
    });
  } catch (error: unknown) {
    return handleApiError(error, 'PUT /api/ai/pembahasan', 'Gagal menyimpan perubahan pembahasan.');
  }
}
