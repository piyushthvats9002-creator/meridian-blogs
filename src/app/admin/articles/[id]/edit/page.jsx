import { notFound } from 'next/navigation';
import prisma from '@/lib/db';
import ArticleEditorClient from '@/components/admin/ArticleEditorClient';

export default async function EditArticlePage({ params }) {
  const { id } = await params;
  const [article, categories, tags] = await Promise.all([
    prisma.article.findUnique({
      where: { id },
      include: { tags: { include: { tag: true } } },
    }),
    prisma.category.findMany({ orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }] }),
    prisma.tag.findMany({ orderBy: { name: 'asc' } }),
  ]);

  if (!article) notFound();

  return (
    <ArticleEditorClient
      mode="edit"
      initialArticle={article}
      categories={categories}
      tags={tags}
    />
  );
}
