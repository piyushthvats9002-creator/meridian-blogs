import prisma from '@/lib/db';
import ArticleEditorClient from '@/components/admin/ArticleEditorClient';

export default async function NewArticlePage() {
  const [categories, tags] = await Promise.all([
    prisma.category.findMany({ orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }] }),
    prisma.tag.findMany({ orderBy: { name: 'asc' } }),
  ]);

  return <ArticleEditorClient mode="create" categories={categories} tags={tags} />;
}
