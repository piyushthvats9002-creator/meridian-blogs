import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { computeTrendingScores, createDailyVisitorHash } from '@/lib/trending';
import { getClientIp } from '@/lib/rate-limit';

export async function POST(request, context) {
  try {
    const { id: articleId } = await context.params;
    const body = await request.json().catch(() => ({}));
    const isEngaged = Boolean(body?.engaged);

    const article = await prisma.article.findFirst({
      where: { id: articleId, status: 'PUBLISHED' },
      select: { id: true, publishedAt: true },
    });

    if (!article) {
      return NextResponse.json({ error: 'Article not found' }, { status: 404 });
    }

    const ip = getClientIp(request);
    const ua = request.headers.get('user-agent') || '';
    const { visitorHash, bucketDate } = createDailyVisitorHash(ip, ua);

    const existingEvent = await prisma.articleViewEvent.findUnique({
      where: {
        articleId_visitorHash_bucketDate: { articleId, visitorHash, bucketDate },
      },
    });

    let uniqueIncrement = 0;
    let engagedIncrement = 0;

    if (!existingEvent) {
      await prisma.articleViewEvent.create({
        data: { articleId, visitorHash, bucketDate, engaged: isEngaged },
      });
      uniqueIncrement = 1;
      engagedIncrement = isEngaged ? 1 : 0;
    } else if (isEngaged && !existingEvent.engaged) {
      await prisma.articleViewEvent.update({
        where: { id: existingEvent.id },
        data: { engaged: true },
      });
      engagedIncrement = 1;
    }

    const metrics = await prisma.articleMetric.upsert({
      where: { articleId },
      update: {
        views: { increment: existingEvent ? 0 : 1 },
        uniqueViews: { increment: uniqueIncrement },
        engagedReads: { increment: engagedIncrement },
      },
      create: {
        articleId,
        views: 1,
        uniqueViews: 1,
        engagedReads: isEngaged ? 1 : 0,
      },
    });

    if (uniqueIncrement > 0 || engagedIncrement > 0) {
      const scores = computeTrendingScores({
        uniqueViews: metrics.uniqueViews,
        likesCount: metrics.likesCount,
        bookmarksCount: metrics.bookmarksCount,
        commentsCount: metrics.commentsCount,
        engagedReads: metrics.engagedReads,
        publishedAt: article.publishedAt || new Date(),
      });
      await prisma.articleMetric.update({
        where: { articleId },
        data: {
          trendingScoreDaily: scores.dailyScore,
          trendingScoreWeekly: scores.weeklyScore,
        },
      });
    }

    return NextResponse.json({ ok: true, deduplicated: Boolean(existingEvent) });
  } catch {
    return NextResponse.json({ error: 'Unable to record view' }, { status: 500 });
  }
}
