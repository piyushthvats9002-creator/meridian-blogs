import prisma from '@/lib/db';
import AdminTaxonomyClient from '@/components/admin/AdminTaxonomyClient';

export default async function AdminCategoriesPage() {
  const [categories, tags] = await Promise.all([
    prisma.category.findMany({
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
      include: { _count: { select: { articles: true } } },
    }),
    prisma.tag.findMany({
      orderBy: { name: 'asc' },
      include: { _count: { select: { articles: true } } },
    }),
  ]);

  return <AdminTaxonomyClient initialCategories={categories} initialTags={tags} />;
}
