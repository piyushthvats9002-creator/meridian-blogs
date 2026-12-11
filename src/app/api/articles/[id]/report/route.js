import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { getServerSession } from '@/lib/auth';
import { correctionReportSchema } from '@/lib/validators';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';

export async function POST(request, context) {
  try {
    const { id: articleId } = await context.params;
    const session = await getServerSession();
    const ip = getClientIp(request);

    const rl = await checkRateLimit({
      bucket: 'correction-reports',
      identifier: session?.user?.id || ip,
      limit: 5,
      windowSeconds: 3600,
    });
    if (!rl.allowed) {
      return NextResponse.json(
        { error: 'Too many correction reports submitted recently. Please try again later.' },
        { status: 429 }
      );
    }

    const body = await request.json();
    const parsed = correctionReportSchema.safeParse({ ...body, articleId });
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid report details' },
        { status: 400 }
      );
    }

    const report = await prisma.correctionReport.create({
      data: {
        articleId,
        userId: session?.user?.id || null,
        reporterEmail: parsed.data.reporterEmail || session?.user?.email || null,
        excerpt: parsed.data.excerpt || null,
        details: parsed.data.details,
      },
    });

    return NextResponse.json({ ok: true, id: report.id }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Could not submit correction report' }, { status: 500 });
  }
}
