import prisma from '@/lib/db';
import AdminArticlesListClient from '@/components/admin/AdminArticlesListClient';

export default async function AdminArticlesPage() {
  const articles = await prisma.article.findMany({
    orderBy: { updatedAt: 'desc' },
    include: {
      category: { select: { name: true, slug: true } },
      metrics: { select: { views: true } },
    },
  });

  return <AdminArticlesListClient initialArticles={articles} />;
}
