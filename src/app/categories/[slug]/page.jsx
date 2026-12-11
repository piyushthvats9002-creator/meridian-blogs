import { notFound } from 'next/navigation';
import Link from 'next/link';
import prisma from '@/lib/db';
import { getCategoryPageData } from '@/lib/queries';
import { getServerSession } from '@/lib/auth';
import ArticleCard from '@/components/article/ArticleCard';
import FollowCategoryButton from '@/components/discovery/FollowCategoryButton';

export const revalidate = 120;

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const data = await getCategoryPageData(slug);
  if (!data) return { title: 'Category Not Found' };
  return {
    title: `${data.category.name} — Articles & Deep Reading`,
    description: data.category.description,
    alternates: { canonical: `/categories/${data.category.slug}` },
  };
}

export default async function CategoryDetailPage({ params }) {
  const { slug } = await params;
  const [data, session] = await Promise.all([getCategoryPageData(slug), getServerSession()]);
  if (!data) notFound();

  let initialFollowing = false;
  if (session?.user) {
    const follow = await prisma.categoryFollow
      .findUnique({
        where: { userId_categoryId: { userId: session.user.id, categoryId: data.category.id } },
      })
      .catch(() => null);
    initialFollowing = Boolean(follow);
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-10">
      <nav aria-label="Breadcrumb" className="text-xs text-ink-muted flex items-center gap-2">
        <Link href="/" className="hover:text-accent">Home</Link>
        <span>/</span>
        <Link href="/categories" className="hover:text-accent">Categories</Link>
        <span>/</span>
        <span className="text-ink font-medium">{data.category.name}</span>
      </nav>

      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-border pb-6">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-wider text-accent">Subject Category</p>
          <h1 className="font-serif text-3xl sm:text-5xl font-bold text-ink">{data.category.name}</h1>
          <p className="text-sm sm:text-base text-ink-secondary">{data.category.description}</p>
        </div>
        <FollowCategoryButton categoryId={data.category.id} initialFollowing={initialFollowing} />
      </header>

      {data.featured && (
        <section className="space-y-3">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-ink-muted">Featured in {data.category.name}</h2>
          <ArticleCard article={data.featured} variant="featured" priority />
        </section>
      )}

      {data.articles.length === 0 ? (
        <div className="rounded-2xl border border-border bg-paper-elevated p-12 text-center space-y-3">
          <p className="font-serif text-xl font-semibold text-ink">
            No articles published in {data.category.name} yet.
          </p>
          <p className="text-sm text-ink-muted">
            Follow this category or use Deep Analysis to explore topics in {data.category.name} right now.
          </p>
          <Link
            href="/deep-analysis"
            className="inline-block rounded-xl bg-accent px-4 py-2 text-xs font-semibold text-white"
          >
            Analyze a {data.category.name} Topic with AI
          </Link>
        </div>
      ) : (
        <section className="space-y-5">
          <h2 className="font-serif text-2xl font-bold text-ink">
            All {data.category.name} Articles ({data.articles.length})
          </h2>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {data.articles.map((article) => (
              <ArticleCard key={article.id} article={article} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
