import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireSession } from '@/lib/auth';
import { handleApiError } from '@/lib/api-error';

export async function PATCH(
  request: Request,
  { params }: { params: { id: string } }
) {
  const guard = await requireSession(['SUPER_ADMIN']);
  if (!guard.ok) return guard.response;

  try {
    const body = await request.json().catch(() => null);
    const target = await prisma.user.findUnique({ where: { id: params.id } });
    if (!target || target.role !== 'EVALUATOR') {
      return NextResponse.json(
        { success: false, error: 'Akun Evaluator tidak ditemukan.' },
        { status: 404 }
      );
    }

    const nextNip =
      body?.nip !== undefined ? String(body.nip || '').trim() : undefined;
    if (nextNip !== undefined) {
      if (!nextNip) {
        return NextResponse.json(
          { success: false, error: 'NIP atau username Evaluator tidak boleh kosong.' },
          { status: 400 }
        );
      }
      const dupNip = await prisma.user.findFirst({
        where: {
          id: { not: params.id },
          nip: { equals: nextNip, mode: 'insensitive' },
        },
      });
      if (dupNip) {
        return NextResponse.json(
          { success: false, error: `NIP/username ${nextNip} sudah digunakan akun lain.` },
          { status: 400 }
        );
      }
    }

    const nextEmail =
      body?.email !== undefined
        ? String(body.email || '').trim().toLowerCase() || null
        : undefined;
    if (nextEmail) {
      const dupEmail = await prisma.user.findFirst({
        where: { id: { not: params.id }, email: nextEmail },
      });
      if (dupEmail) {
        return NextResponse.json(
          { success: false, error: `Email ${nextEmail} sudah digunakan akun lain.` },
          { status: 400 }
        );
      }
    }

    const nextNama =
      body?.nama !== undefined ? String(body.nama || '').trim() : undefined;
    if (nextNama !== undefined && !nextNama) {
      return NextResponse.json(
        { success: false, error: 'Nama Evaluator tidak boleh kosong.' },
        { status: 400 }
      );
    }

    const updated = await prisma.user.update({
      where: { id: params.id },
      data: {
        ...(nextNama !== undefined ? { nama: nextNama } : {}),
        ...(nextNip !== undefined ? { nip: nextNip } : {}),
        ...(nextEmail !== undefined ? { email: nextEmail } : {}),
        ...(typeof body?.aktif === 'boolean' ? { aktif: body.aktif } : {}),
      },
      select: {
        id: true,
        nama: true,
        nip: true,
        email: true,
        role: true,
        mustChangePassword: true,
        aktif: true,
      },
    });

    // Sinkronkan namaTim pada tim yang diampu jika namaTim sebelumnya mengikuti nama lama Evaluator
    if (nextNama && nextNama.toLowerCase() !== target.nama.trim().toLowerCase()) {
      await prisma.timEvaluator.updateMany({
        where: {
          evaluatorId: params.id,
          namaTim: { equals: target.nama.trim(), mode: 'insensitive' },
        },
        data: { namaTim: nextNama },
      });
    }

    return NextResponse.json({ success: true, data: updated });
  } catch (error: unknown) {
    return handleApiError(error, 'PATCH /api/users/[id]', 'Gagal memperbarui akun Evaluator.');
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: { id: string } }
) {
  const guard = await requireSession(['SUPER_ADMIN']);
  if (!guard.ok) return guard.response;

  try {
    if (params.id === guard.user.id) {
      return NextResponse.json(
        { success: false, error: 'Anda tidak dapat menghapus akun yang sedang aktif digunakan.' },
        { status: 400 }
      );
    }

    const target = await prisma.user.findUnique({
      where: { id: params.id },
      select: {
        id: true,
        nama: true,
        nip: true,
        role: true,
        _count: {
          select: {
            timDiampu: true,
            kegiatanDibuat: true,
          },
        },
      },
    });

    if (!target || target.role !== 'EVALUATOR') {
      return NextResponse.json(
        { success: false, error: 'Akun Evaluator tidak ditemukan.' },
        { status: 404 }
      );
    }

    if (target._count.kegiatanDibuat > 0) {
      return NextResponse.json(
        {
          success: false,
          error: 'Akun ini tercatat sebagai pembuat kegiatan sehingga tidak dapat dihapus.',
        },
        { status: 400 }
      );
    }

    // Relasi TimEvaluator.evaluator menggunakan onDelete: SetNull,
    // sehingga peserta, tim, dan nilai wawancara tetap utuh aman.
    await prisma.user.delete({ where: { id: target.id } });

    const timInfo =
      target._count.timDiampu > 0
        ? ` Penugasan pada ${target._count.timDiampu} tim otomatis dilepas tanpa menghapus data wawancara.`
        : '';

    return NextResponse.json({
      success: true,
      data: {
        id: target.id,
        nama: target.nama,
        unlinkedTeams: target._count.timDiampu,
      },
      message: `Akun Evaluator ${target.nama} (${target.nip || '-'}) berhasil dihapus.${timInfo}`,
    });
  } catch (error: unknown) {
    return handleApiError(error, 'DELETE /api/users/[id]', 'Gagal menghapus akun Evaluator.');
  }
}
