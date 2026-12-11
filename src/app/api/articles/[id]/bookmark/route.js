import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { requireUser } from '@/lib/auth';
import { computeTrendingScores } from '@/lib/trending';

export async function POST(_request, context) {
  try {
    const session = await requireUser();
    const { id: articleId } = await context.params;

    const article = await prisma.article.findFirst({
      where: { id: articleId, status: 'PUBLISHED' },
      select: { id: true, publishedAt: true },
    });
    if (!article) {
      return NextResponse.json({ error: 'Article not found' }, { status: 404 });
    }

    const existing = await prisma.bookmark.findUnique({
      where: { userId_articleId: { userId: session.user.id, articleId } },
    });

    let bookmarked = false;
    if (existing) {
      await prisma.bookmark.delete({ where: { id: existing.id } });
    } else {
      await prisma.bookmark.create({ data: { userId: session.user.id, articleId } });
      bookmarked = true;
    }

    const bookmarksCount = await prisma.bookmark.count({ where: { articleId } });
    const metrics = await prisma.articleMetric.upsert({
      where: { articleId },
      update: { bookmarksCount },
      create: { articleId, bookmarksCount },
    });

    const scores = computeTrendingScores({
      ...metrics,
      publishedAt: article.publishedAt || new Date(),
    });
    await prisma.articleMetric.update({
      where: { articleId },
      data: {
        trendingScoreDaily: scores.dailyScore,
        trendingScoreWeekly: scores.weeklyScore,
      },
    });

    return NextResponse.json({ bookmarked, bookmarksCount });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || 'Unable to update bookmark' },
      { status: err.status || 500 }
    );
  }
}
