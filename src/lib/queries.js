import prisma from '@/lib/db';

const ARTICLE_CARD_SELECT = {
  id: true,
  slug: true,
  title: true,
  subtitle: true,
  excerpt: true,
  coverImageUrl: true,
  coverImageAlt: true,
  isFeatured: true,
  isEditorsPick: true,
  isSample: true,
  language: true,
  readingTimeMin: true,
  publishedAt: true,
  updatedAt: true,
  author: {
    select: { id: true, name: true, image: true, bio: true },
  },
  category: {
    select: { id: true, slug: true, name: true, accentColor: true, icon: true, isSpecialTopic: true },
  },
  tags: {
    select: { tag: { select: { id: true, slug: true, name: true } } },
  },
  metrics: {
    select: {
      views: true,
      uniqueViews: true,
      likesCount: true,
      bookmarksCount: true,
      commentsCount: true,
      trendingScoreDaily: true,
      trendingScoreWeekly: true,
      isSample: true,
    },
  },
};

export async function getAllCategories() {
  try {
    return await prisma.category.findMany({
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
      include: {
        _count: {
          select: {
            articles: { where: { status: 'PUBLISHED' } },
          },
        },
      },
    });
  } catch {
    return [];
  }
}

export async function getAllTags() {
  try {
    return await prisma.tag.findMany({
      orderBy: { name: 'asc' },
      include: {
        _count: { select: { articles: true } },
      },
    });
  } catch {
    return [];
  }
}

const TRENDING_ELIGIBLE_WHERE = {
  status: 'PUBLISHED',
  metrics: {
    is: {
      OR: [{ views: { gte: 20 } }, { likesCount: { gte: 3 } }, { commentsCount: { gte: 2 } }],
    },
  },
};

export async function getHomePageData() {
  try {
    const [featured, editorsPicks, trending, recent, categories, dailyFact] = await Promise.all([
      prisma.article.findMany({
        where: { status: 'PUBLISHED', isFeatured: true },
        orderBy: { publishedAt: 'desc' },
        take: 3,
        select: ARTICLE_CARD_SELECT,
      }),
      prisma.article.findMany({
        where: { status: 'PUBLISHED', isEditorsPick: true },
        orderBy: { publishedAt: 'desc' },
        take: 4,
        select: ARTICLE_CARD_SELECT,
      }),
      prisma.article.findMany({
        where: TRENDING_ELIGIBLE_WHERE,
        orderBy: [{ metrics: { trendingScoreWeekly: 'desc' } }, { publishedAt: 'desc' }],
        take: 6,
        select: ARTICLE_CARD_SELECT,
      }),
      prisma.article.findMany({
        where: { status: 'PUBLISHED' },
        orderBy: { publishedAt: 'desc' },
        take: 6,
        select: ARTICLE_CARD_SELECT,
      }),
      getAllCategories(),
      prisma.dailyFact.findFirst({
        orderBy: { displayDate: 'desc' },
        include: { category: { select: { name: true, slug: true } } },
      }),
    ]);

    return {
      featured,
      editorsPicks,
      trending,
      recent,
      categories,
      dailyFact,
      dbConnected: true,
    };
  } catch {
    return {
      featured: [],
      editorsPicks: [],
      trending: [],
      recent: [],
      categories: [],
      dailyFact: null,
      dbConnected: false,
    };
  }
}

export async function getPublishedArticles({
  query = '',
  categorySlug = '',
  tagSlug = '',
  maxMinutes = 0,
  sort = 'newest',
  limit = 24,
} = {}) {
  try {
    const where = { status: 'PUBLISHED' };
    if (categorySlug) where.category = { slug: categorySlug };
    if (tagSlug) where.tags = { some: { tag: { slug: tagSlug } } };
    if (maxMinutes > 0) where.readingTimeMin = { lte: maxMinutes };
    if (query.trim()) {
      where.OR = [
        { title: { contains: query.trim(), mode: 'insensitive' } },
        { subtitle: { contains: query.trim(), mode: 'insensitive' } },
        { excerpt: { contains: query.trim(), mode: 'insensitive' } },
        { contentText: { contains: query.trim(), mode: 'insensitive' } },
      ];
    }

    let orderBy = [{ publishedAt: 'desc' }];
    if (sort === 'popular') orderBy = [{ metrics: { views: 'desc' } }, { publishedAt: 'desc' }];
    if (sort === 'trending') orderBy = [{ metrics: { trendingScoreWeekly: 'desc' } }, { publishedAt: 'desc' }];
    if (sort === 'discussed') orderBy = [{ metrics: { commentsCount: 'desc' } }, { publishedAt: 'desc' }];

    return await prisma.article.findMany({
      where,
      orderBy,
      take: limit,
      select: ARTICLE_CARD_SELECT,
    });
  } catch {
    return [];
  }
}

export async function getTrendingBuckets() {
  try {
    const [today, week, popular, discussed, recent, editorsPicks] = await Promise.all([
      prisma.article.findMany({
        where: TRENDING_ELIGIBLE_WHERE,
        orderBy: [{ metrics: { trendingScoreDaily: 'desc' } }, { publishedAt: 'desc' }],
        take: 10,
        select: ARTICLE_CARD_SELECT,
      }),
      prisma.article.findMany({
        where: TRENDING_ELIGIBLE_WHERE,
        orderBy: [{ metrics: { trendingScoreWeekly: 'desc' } }, { publishedAt: 'desc' }],
        take: 10,
        select: ARTICLE_CARD_SELECT,
      }),
      prisma.article.findMany({
        where: TRENDING_ELIGIBLE_WHERE,
        orderBy: [{ metrics: { views: 'desc' } }, { publishedAt: 'desc' }],
        take: 10,
        select: ARTICLE_CARD_SELECT,
      }),
      prisma.article.findMany({
        where: TRENDING_ELIGIBLE_WHERE,
        orderBy: [{ metrics: { commentsCount: 'desc' } }, { metrics: { likesCount: 'desc' } }],
        take: 10,
        select: ARTICLE_CARD_SELECT,
      }),
      prisma.article.findMany({
        where: { status: 'PUBLISHED' },
        orderBy: { publishedAt: 'desc' },
        take: 10,
        select: ARTICLE_CARD_SELECT,
      }),
      prisma.article.findMany({
        where: { status: 'PUBLISHED', isEditorsPick: true },
        orderBy: { publishedAt: 'desc' },
        take: 10,
        select: ARTICLE_CARD_SELECT,
      }),
    ]);
    return { today, week, popular, discussed, recent, editorsPicks };
  } catch {
    return { today: [], week: [], popular: [], discussed: [], recent: [], editorsPicks: [] };
  }
}

export async function getArticleBySlug(slug) {
  try {
    const article = await prisma.article.findFirst({
      where: { slug, status: 'PUBLISHED' },
      include: {
        author: { select: { id: true, name: true, image: true, bio: true } },
        category: true,
        tags: { include: { tag: true } },
        metrics: true,
        translations: true,
        comments: {
          where: { status: 'VISIBLE', parentId: null },
          orderBy: { createdAt: 'desc' },
          include: {
            user: { select: { id: true, name: true, image: true, role: true } },
            replies: {
              where: { status: 'VISIBLE' },
              orderBy: { createdAt: 'asc' },
              include: {
                user: { select: { id: true, name: true, image: true, role: true } },
              },
            },
          },
        },
      },
    });

    if (!article) return null;

    const tagIds = article.tags.map((t) => t.tagId);
    const [related, previousArticle, nextArticle] = await Promise.all([
      prisma.article.findMany({
        where: {
          status: 'PUBLISHED',
          id: { not: article.id },
          OR: [
            { categoryId: article.categoryId },
            ...(tagIds.length > 0 ? [{ tags: { some: { tagId: { in: tagIds } } } }] : []),
          ],
        },
        orderBy: [{ metrics: { trendingScoreWeekly: 'desc' } }, { publishedAt: 'desc' }],
        take: 3,
        select: ARTICLE_CARD_SELECT,
      }),
      article.publishedAt
        ? prisma.article.findFirst({
            where: { status: 'PUBLISHED', publishedAt: { lt: article.publishedAt } },
            orderBy: { publishedAt: 'desc' },
            select: { slug: true, title: true, category: { select: { name: true } } },
          })
        : null,
      article.publishedAt
        ? prisma.article.findFirst({
            where: { status: 'PUBLISHED', publishedAt: { gt: article.publishedAt } },
            orderBy: { publishedAt: 'asc' },
            select: { slug: true, title: true, category: { select: { name: true } } },
          })
        : null,
    ]);

    return { article, related, previousArticle, nextArticle };
  } catch {
    return null;
  }
}

export async function getCategoryPageData(slug) {
  try {
    const category = await prisma.category.findUnique({ where: { slug } });
    if (!category) return null;

    const [articles, trending] = await Promise.all([
      prisma.article.findMany({
        where: { status: 'PUBLISHED', categoryId: category.id },
        orderBy: { publishedAt: 'desc' },
        select: ARTICLE_CARD_SELECT,
      }),
      prisma.article.findMany({
        where: { status: 'PUBLISHED', categoryId: category.id },
        orderBy: [{ metrics: { trendingScoreWeekly: 'desc' } }, { publishedAt: 'desc' }],
        take: 4,
        select: ARTICLE_CARD_SELECT,
      }),
    ]);

    return {
      category,
      featured: articles.find((a) => a.isFeatured) || articles[0] || null,
      articles,
      trending,
    };
  } catch {
    return null;
  }
}

export async function getRecommendationsForUser(userId) {
  try {
    if (!userId) {
      return await prisma.article.findMany({
        where: { status: 'PUBLISHED' },
        orderBy: [{ metrics: { trendingScoreWeekly: 'desc' } }, { publishedAt: 'desc' }],
        take: 6,
        select: ARTICLE_CARD_SELECT,
      });
    }

    const [follows, bookmarks] = await Promise.all([
      prisma.categoryFollow.findMany({ where: { userId }, select: { categoryId: true } }),
      prisma.bookmark.findMany({
        where: { userId },
        select: {
          articleId: true,
          article: { select: { categoryId: true, tags: { select: { tagId: true } } } },
        },
        take: 20,
      }),
    ]);

    const categoryIds = new Set([
      ...follows.map((f) => f.categoryId),
      ...bookmarks.map((b) => b.article.categoryId),
    ]);
    const tagIds = new Set(bookmarks.flatMap((b) => b.article.tags.map((t) => t.tagId)));
    const excludeIds = bookmarks.map((b) => b.articleId);

    const matched = await prisma.article.findMany({
      where: {
        status: 'PUBLISHED',
        ...(excludeIds.length > 0 ? { id: { notIn: excludeIds } } : {}),
        ...(categoryIds.size > 0 || tagIds.size > 0
          ? {
              OR: [
                ...(categoryIds.size > 0 ? [{ categoryId: { in: Array.from(categoryIds) } }] : []),
                ...(tagIds.size > 0 ? [{ tags: { some: { tagId: { in: Array.from(tagIds) } } } }] : []),
              ],
            }
          : {}),
      },
      orderBy: [{ metrics: { trendingScoreWeekly: 'desc' } }, { publishedAt: 'desc' }],
      take: 6,
      select: ARTICLE_CARD_SELECT,
    });

    if (matched.length >= 3) return matched;

    return await prisma.article.findMany({
      where: { status: 'PUBLISHED' },
      orderBy: [{ metrics: { trendingScoreWeekly: 'desc' } }, { publishedAt: 'desc' }],
      take: 6,
      select: ARTICLE_CARD_SELECT,
    });
  } catch {
    return [];
  }
}
