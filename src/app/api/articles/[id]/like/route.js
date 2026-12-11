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

    const existing = await prisma.like.findUnique({
      where: { userId_articleId: { userId: session.user.id, articleId } },
    });

    let liked = false;
    if (existing) {
      await prisma.like.delete({ where: { id: existing.id } });
    } else {
      await prisma.like.create({ data: { userId: session.user.id, articleId } });
      liked = true;
    }

    const likesCount = await prisma.like.count({ where: { articleId } });
    const metrics = await prisma.articleMetric.upsert({
      where: { articleId },
      update: { likesCount },
      create: { articleId, likesCount },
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

    return NextResponse.json({ liked, likesCount });
  } catch (err) {
    return NextResponse.json({ error: err.message || 'Unable to toggle like' }, { status: err.status || 500 });
  }
}
