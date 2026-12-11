import { getAllCategories, getAllTags, getPublishedArticles } from '@/lib/queries';
import ExploreSearchClient from '@/components/discovery/ExploreSearchClient';

export const metadata = {
  title: 'Explore Blogs & Advanced Search',
  description: 'Search and filter long-form editorial articles by subject, tag, reading time, and popularity.',
};

export default async function ExplorePage({ searchParams }) {
  const params = await searchParams;
  const q = typeof params?.q === 'string' ? params.q : '';
  const category = typeof params?.category === 'string' ? params.category : '';

  const [articles, categories, tags] = await Promise.all([
    getPublishedArticles({ query: q, categorySlug: category }),
    getAllCategories(),
    getAllTags(),
  ]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      <header className="space-y-2 border-b border-border pb-6">
        <p className="text-xs font-semibold uppercase tracking-wider text-accent">Editorial Archive</p>
        <h1 className="font-serif text-3xl sm:text-4xl font-bold text-ink">Explore Blogs</h1>
        <p className="text-sm text-ink-secondary max-w-2xl">
          Filter across 16+ disciplines, tags, and reading lengths—completely open without login.
        </p>
      </header>

      <ExploreSearchClient
        initialArticles={articles}
        categories={categories}
        tags={tags}
        initialQuery={q}
        initialCategory={category}
      />
    </div>
  );
}
