import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { requireAdmin } from '@/lib/auth';

export async function GET() {
  try {
    await requireAdmin();
    const reports = await prisma.correctionReport.findMany({
      orderBy: [{ createdAt: 'desc' }],
      include: {
        article: { select: { id: true, title: true, slug: true } },
        user: { select: { name: true, email: true } },
      },
    });
    return NextResponse.json({ reports });
  } catch (err) {
    return NextResponse.json({ error: err.message || 'Unauthorized' }, { status: err.status || 500 });
  }
}

export async function PATCH(request) {
  try {
    await requireAdmin();
    const body = await request.json();
    const id = String(body?.id || '');
    const status = String(body?.status || '');
    if (!id || !['OPEN', 'REVIEWED', 'RESOLVED', 'DISMISSED'].includes(status)) {
      return NextResponse.json({ error: 'Invalid report update' }, { status: 400 });
    }

    const updated = await prisma.correctionReport.update({
      where: { id },
      data: {
        status,
        adminNote: body?.adminNote !== undefined ? String(body.adminNote).slice(0, 1000) : undefined,
      },
    });
    return NextResponse.json({ report: updated });
  } catch (err) {
    return NextResponse.json({ error: err.message || 'Unable to update report' }, { status: err.status || 500 });
  }
}
