import prisma from '@/lib/db';
import { getAppConfig } from '@/lib/env';

export const dynamic = 'force-dynamic';

export default async function sitemap() {
  const { appUrl } = getAppConfig();

  const staticPages = [
    '',
    '/explore',
    '/trending',
    '/special-topics',
    '/categories',
    '/discover',
    '/deep-analysis',
    '/compare',
    '/about',
  ].map((path) => ({
    url: `${appUrl}${path}`,
    lastModified: new Date(),
    changeFrequency: path === '' || path === '/trending' ? 'daily' : 'weekly',
    priority: path === '' ? 1.0 : 0.8,
  }));

  try {
    const [articles, categories] = await Promise.all([
      prisma.article.findMany({
        where: { status: 'PUBLISHED' },
        select: { slug: true, updatedAt: true },
        orderBy: { publishedAt: 'desc' },
      }),
      prisma.category.findMany({
        select: { slug: true, updatedAt: true },
      }),
    ]);

    const articleEntries = articles.map((a) => ({
      url: `${appUrl}/blog/${a.slug}`,
      lastModified: a.updatedAt,
      changeFrequency: 'weekly',
      priority: 0.9,
    }));

    const categoryEntries = categories.map((c) => ({
      url: `${appUrl}/categories/${c.slug}`,
      lastModified: c.updatedAt,
      changeFrequency: 'weekly',
      priority: 0.75,
    }));

    return [...staticPages, ...categoryEntries, ...articleEntries];
  } catch {
    return staticPages;
  }
}