import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { canAccessKegiatan, requireSession } from '@/lib/auth';
import { isValidNumber } from '@/lib/hitung';
import { handleApiError } from '@/lib/api-error';

export const dynamic = 'force-dynamic';

export async function GET(
  _request: Request,
  { params }: { params: { id: string } }
) {
  const guard = await requireSession();
  if (!guard.ok) return guard.response;

  try {
    const allowed = await canAccessKegiatan(guard.user, params.id);
    if (!allowed) {
      return NextResponse.json(
        { success: false, error: 'Anda tidak terdaftar pada kegiatan ini.' },
        { status: 403 }
      );
    }

    const isAdmin = guard.user.role === 'SUPER_ADMIN';

    const [kegiatan, teams, peserta] = await Promise.all([
      prisma.kegiatan.findUnique({
        where: { id: params.id },
        select: { id: true, nama: true, penyelenggara: true, lokasi: true },
      }),
      prisma.timEvaluator.findMany({
        where: isAdmin
          ? { kegiatanId: params.id }
          : { kegiatanId: params.id, evaluatorId: guard.user.id },
        include: {
          evaluator: { select: { id: true, nama: true, nip: true } },
          _count: { select: { peserta: true } },
        },
        orderBy: { urutan: 'asc' },
      }),
      prisma.peserta.findMany({
        where: isAdmin
          ? { kegiatanId: params.id }
          : { kegiatanId: params.id, tim: { evaluatorId: guard.user.id } },
        include: {
          tim: {
            include: {
              evaluator: { select: { id: true, nama: true, nip: true } },
            },
          },
          wawancara: true,
          hasil: true,
          inovasiProper: {
            select: {
              id: true,
              judulProper: true,
              jangkaMenengahStatus: true,
              jangkaPanjangStatus: true,
              dokumenNama: true,
              dokumenFileId: true,
              updatedAt: true,
            },
          },
        },
        orderBy: [{ tim: { urutan: 'asc' } }, { nama: 'asc' }],
      }),
    ]);

    if (!kegiatan) {
      return NextResponse.json(
        { success: false, error: 'Kegiatan tidak ditemukan.' },
        { status: 404 }
      );
    }

    const rows = peserta.map((p) => {
      const filledNilai = p.wawancara.filter((w) => w.nilai !== null).length;
      const filledDeskripsi = p.wawancara.filter((w) => Boolean(w.deskripsi?.trim())).length;
      const lastWawancaraUpdatedAt =
        p.wawancara.reduce<Date | null>((latest, w) => {
          if (!w.updatedAt) return latest;
          if (!latest || w.updatedAt > latest) return w.updatedAt;
          return latest;
        }, null) ?? p.inovasiProper?.updatedAt ?? null;
      return {
        id: p.id,
        nama: p.nama,
        nip: p.nip,
        instansi: p.instansi || p.instansiPelatihan || null,
        jabatanSaatIni: p.jabatanSaatIni,
        jabatanPelatihan: p.jabatanPelatihan,
        timId: p.timId,
        timNama: p.tim?.namaTim || p.namaTimExcel || 'Belum Dibagi',
        evaluatorNama: p.tim?.evaluator?.nama || null,
        linkMeeting: p.tim?.linkMeeting || null,
        linkInternalWawancara: `/kegiatan/${params.id}/wawancara/${p.id}`,
        filledNilai,
        filledDeskripsi,
        wawancaraSelesaiAt: p.wawancaraSelesaiAt ? p.wawancaraSelesaiAt.toISOString() : null,
        lastWawancaraUpdatedAt: lastWawancaraUpdatedAt ? lastWawancaraUpdatedAt.toISOString() : null,
        rataSurveiL: p.hasil?.rataSurveiL ?? null,
        rataWawancaraM: p.hasil?.rataWawancaraM ?? null,
        totalForm: p.hasil?.totalForm ?? null,
        hasProper: Boolean(p.inovasiProper?.dokumenFileId),
        properJudul: p.inovasiProper?.judulProper || p.judulAksiPerubahan || null,
        properDokumenNama: p.inovasiProper?.dokumenNama || null,
      };
    });

    const validSurvei = rows.filter((r) => isValidNumber(r.rataSurveiL));
    const validTotal = rows.filter((r) => isValidNumber(r.totalForm));
    const selesaiCount = rows.filter((r) => Boolean(r.hasProper && r.wawancaraSelesaiAt)).length;

    return NextResponse.json({
      success: true,
      data: {
        viewerRole: isAdmin ? 'SUPER_ADMIN' : 'EVALUATOR',
        kegiatan,
        syncedAt: new Date().toISOString(),
        ringkasan: {
          totalPeserta: rows.length,
          wawancaraSelesai: selesaiCount,
          rerataSurvei:
            validSurvei.length > 0
              ? Number(
                  (
                    validSurvei.reduce((acc, r) => acc + Number(r.rataSurveiL), 0) /
                    validSurvei.length
                  ).toFixed(2)
                )
              : null,
          rerataAkhirBerbobot:
            validTotal.length > 0
              ? Number(
                  (
                    validTotal.reduce((acc, r) => acc + Number(r.totalForm), 0) /
                    validTotal.length
                  ).toFixed(2)
                )
              : null,
        },
        teams,
        peserta: rows,
      },
    });
  } catch (error: unknown) {
    return handleApiError(
      error,
      'GET /api/kegiatan/[id]/pantau-wawancara',
      'Gagal memuat pemantauan wawancara.'
    );
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: { id: string } }
) {
  const guard = await requireSession(['SUPER_ADMIN']);
  if (!guard.ok) return guard.response;

  try {
    const body = await request.json().catch(() => null);
    const timId = String(body?.timId || '');
    const linkMeeting = String(body?.linkMeeting || '').trim() || null;

    if (!timId) {
      return NextResponse.json({ success: false, error: 'timId wajib diisi.' }, { status: 400 });
    }

    if (linkMeeting && !/^https?:\/\//i.test(linkMeeting)) {
      return NextResponse.json(
        { success: false, error: 'Tautan meeting harus diawali http:// atau https://.' },
        { status: 400 }
      );
    }

    const existing = await prisma.timEvaluator.findFirst({
      where: { id: timId, kegiatanId: params.id },
    });
    if (!existing) {
      return NextResponse.json({ success: false, error: 'Tim tidak ditemukan.' }, { status: 404 });
    }

    const updated = await prisma.timEvaluator.update({
      where: { id: timId },
      data: { linkMeeting },
    });

    return NextResponse.json({ success: true, data: updated });
  } catch (error: unknown) {
    return handleApiError(
      error,
      'PATCH /api/kegiatan/[id]/pantau-wawancara',
      'Gagal menyimpan tautan meeting.'
    );
  }
}
