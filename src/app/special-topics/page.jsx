import Link from 'next/link';
import { getAllCategories, getPublishedArticles } from '@/lib/queries';
import ArticleCard from '@/components/article/ArticleCard';

export const revalidate = 180;

export const metadata = {
  title: 'Special Topics',
  description: 'Curated multidisciplinary tracks covering Artificial Intelligence, Space & Astronomy, Environment, and Philosophy.',
};

export default async function SpecialTopicsPage() {
  const [categories, articles] = await Promise.all([
    getAllCategories(),
    getPublishedArticles({ sort: 'trending', limit: 12 }),
  ]);

  const specialTopics = categories.filter((c) => c.isSpecialTopic);
  const specialSlugs = new Set(specialTopics.map((c) => c.slug));
  const specialArticles = articles.filter((a) => specialSlugs.has(a.category?.slug));

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-10">
      <header className="space-y-2 border-b border-border pb-6">
        <p className="text-xs font-semibold uppercase tracking-wider text-accent">Curated Focus Areas</p>
        <h1 className="font-serif text-3xl sm:text-4xl font-bold text-ink">Special Topics</h1>
        <p className="text-sm text-ink-secondary max-w-2xl">
          High-impact domains undergoing rapid scientific, technological, and societal transformation.
        </p>
      </header>

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {specialTopics.map((topic) => (
          <Link
            key={topic.slug}
            href={`/categories/${topic.slug}`}
            className="rounded-2xl border border-border bg-paper-elevated p-6 transition-all hover:border-accent hover:shadow-md"
          >
            <h2 className="font-serif text-xl font-bold text-ink">{topic.name}</h2>
            <p className="mt-2 text-xs leading-relaxed text-ink-secondary">{topic.description}</p>
            <p className="mt-4 text-xs font-semibold text-accent">
              {topic._count?.articles ?? 0} published articles →
            </p>
          </Link>
        ))}
      </div>

      {specialArticles.length > 0 && (
        <section className="space-y-5">
          <h2 className="font-serif text-2xl font-bold text-ink">Featured Across Special Topics</h2>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {specialArticles.map((article) => (
              <ArticleCard key={article.id} article={article} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
