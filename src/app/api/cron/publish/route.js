import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import prisma from '@/lib/db';

function verifyCronAuth(request) {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret) return false;
  const authHeader = request.headers.get('authorization') || '';
  const expected = `Bearer ${secret}`;
  if (authHeader.length !== expected.length) return false;
  return crypto.timingSafeEqual(Buffer.from(authHeader), Buffer.from(expected));
}

async function runScheduledPublisher(request) {
  if (!verifyCronAuth(request)) {
    return NextResponse.json({ error: 'Unauthorized cron invocation' }, { status: 401 });
  }

  const now = new Date();
  const dueArticles = await prisma.article.findMany({
    where: {
      status: 'SCHEDULED',
      scheduledFor: { lte: now },
    },
    include: { category: { select: { slug: true } } },
  });

  const publishedSlugs = [];
  for (const article of dueArticles) {
    await prisma.article.update({
      where: { id: article.id },
      data: {
        status: 'PUBLISHED',
        publishedAt: article.scheduledFor || now,
        scheduledFor: null,
      },
    });
    revalidatePath(`/blog/${article.slug}`);
    revalidatePath(`/categories/${article.category.slug}`);
    publishedSlugs.push(article.slug);
  }

  if (publishedSlugs.length > 0) {
    revalidatePath('/');
    revalidatePath('/explore');
    revalidatePath('/trending');
  }

  return NextResponse.json({ ok: true, publishedCount: publishedSlugs.length, publishedSlugs });
}

export async function GET(request) {
  return runScheduledPublisher(request);
}

export async function POST(request) {
  return runScheduledPublisher(request);
}
