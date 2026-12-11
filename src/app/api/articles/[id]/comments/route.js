import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { requireUser } from '@/lib/auth';
import { commentSchema } from '@/lib/validators';
import { checkRateLimit } from '@/lib/rate-limit';
import { computeTrendingScores } from '@/lib/trending';

export async function GET(_request, context) {
  const { id: articleId } = await context.params;
  const comments = await prisma.comment.findMany({
    where: { articleId, status: 'VISIBLE', parentId: null },
    orderBy: { createdAt: 'desc' },
    include: {
      user: { select: { id: true, name: true, image: true, role: true } },
      replies: {
        where: { status: 'VISIBLE' },
        orderBy: { createdAt: 'asc' },
        include: { user: { select: { id: true, name: true, image: true, role: true } } },
      },
    },
  });
  return NextResponse.json({ comments });
}

export async function POST(request, context) {
  try {
    const session = await requireUser();
    const { id: articleId } = await context.params;

    const rl = await checkRateLimit({
      bucket: 'comments',
      identifier: session.user.id,
      limit: 12,
      windowSeconds: 600,
    });
    if (!rl.allowed) {
      return NextResponse.json(
        { error: 'You are commenting too quickly. Please wait a few minutes.' },
        { status: 429 }
      );
    }

    const payload = await request.json();
    const parsed = commentSchema.safeParse({ ...payload, articleId });
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid comment' },
        { status: 400 }
      );
    }

    const article = await prisma.article.findFirst({
      where: { id: articleId, status: 'PUBLISHED' },
      select: { id: true, publishedAt: true },
    });
    if (!article) {
      return NextResponse.json({ error: 'Article not found' }, { status: 404 });
    }

    const comment = await prisma.comment.create({
      data: {
        articleId,
        userId: session.user.id,
        parentId: parsed.data.parentId || null,
        body: parsed.data.body,
      },
      include: {
        user: { select: { id: true, name: true, image: true, role: true } },
        replies: true,
      },
    });

    const commentsCount = await prisma.comment.count({ where: { articleId, status: 'VISIBLE' } });
    const metrics = await prisma.articleMetric.upsert({
      where: { articleId },
      update: { commentsCount },
      create: { articleId, commentsCount },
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

    return NextResponse.json({ comment }, { status: 201 });
  } catch (err) {
    return NextResponse.json({ error: err.message || 'Unable to post comment' }, { status: err.status || 500 });
  }
}
