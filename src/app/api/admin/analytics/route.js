import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { requireAdmin } from '@/lib/auth';
import { getServiceStatus } from '@/lib/env';

export async function GET() {
  try {
    await requireAdmin();

    const [
      publishedCount,
      draftCount,
      scheduledCount,
      sampleArticlesCount,
      usersCount,
      subscribersCount,
      openReportsCount,
      metricsAgg,
      topArticles,
      categoryMetrics,
      aiUsageByFeature,
      aiCacheHits,
      aiTotalRequests,
    ] = await Promise.all([
      prisma.article.count({ where: { status: 'PUBLISHED' } }),
      prisma.article.count({ where: { status: 'DRAFT' } }),
      prisma.article.count({ where: { status: 'SCHEDULED' } }),
      prisma.article.count({ where: { isSample: true } }),
      prisma.user.count(),
      prisma.notificationPreference.count({ where: { isVerified: true, frequency: { not: 'PAUSED' } } }),
      prisma.correctionReport.count({ where: { status: 'OPEN' } }),
      prisma.articleMetric.aggregate({
        _sum: { views: true, uniqueViews: true, likesCount: true, bookmarksCount: true },
      }),
      prisma.article.findMany({
        where: { status: 'PUBLISHED' },
        orderBy: { metrics: { views: 'desc' } },
        take: 6,
        select: {
          id: true,
          slug: true,
          title: true,
          isSample: true,
          metrics: { select: { views: true, uniqueViews: true, likesCount: true, bookmarksCount: true } },
        },
      }),
      prisma.category.findMany({
        select: {
          name: true,
          slug: true,
          articles: {
            where: { status: 'PUBLISHED' },
            select: { metrics: { select: { views: true, trendingScoreWeekly: true } } },
          },
        },
      }),
      prisma.aiUsageLog.groupBy({
        by: ['feature'],
        _count: { _all: true },
        _sum: { promptTokens: true, completionTokens: true },
      }),
      prisma.aiUsageLog.count({ where: { cached: true } }),
      prisma.aiUsageLog.count(),
    ]);

    const trendingCategories = categoryMetrics
      .map((c) => ({
        name: c.name,
        slug: c.slug,
        articleCount: c.articles.length,
        views: c.articles.reduce((sum, a) => sum + (a.metrics?.views || 0), 0),
        score: Number(
          c.articles.reduce((sum, a) => sum + (a.metrics?.trendingScoreWeekly || 0), 0).toFixed(1)
        ),
      }))
      .filter((c) => c.articleCount > 0)
      .sort((a, b) => b.views - a.views)
      .slice(0, 8);

    return NextResponse.json({
      overview: {
        publishedCount,
        draftCount,
        scheduledCount,
        sampleArticlesCount,
        usersCount,
        subscribersCount,
        openReportsCount,
        totalViews: metricsAgg._sum.views || 0,
        uniqueViews: metricsAgg._sum.uniqueViews || 0,
        totalLikes: metricsAgg._sum.likesCount || 0,
        totalBookmarks: metricsAgg._sum.bookmarksCount || 0,
        aiTotalRequests,
        aiCacheHitRate: aiTotalRequests > 0 ? Math.round((aiCacheHits / aiTotalRequests) * 100) : 0,
      },
      topArticles: topArticles.map((a) => ({
        id: a.id,
        slug: a.slug,
        title: a.title.length > 36 ? `${a.title.slice(0, 34)}...` : a.title,
        fullTitle: a.title,
        views: a.metrics?.views || 0,
        likes: a.metrics?.likesCount || 0,
        bookmarks: a.metrics?.bookmarksCount || 0,
        isSample: a.isSample,
      })),
      trendingCategories,
      aiUsage: aiUsageByFeature.map((row) => ({
        feature: row.feature,
        requests: row._count._all,
        tokens: (row._sum.promptTokens || 0) + (row._sum.completionTokens || 0),
      })),
      services: getServiceStatus(),
      includesSampleData: sampleArticlesCount > 0,
    });
  } catch (err) {
    return NextResponse.json({ error: err.message || 'Unauthorized' }, { status: err.status || 500 });
  }
}
