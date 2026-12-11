import Link from 'next/link';
import { Compass, GitCompare, Sparkles, Bell } from 'lucide-react';
import { getServerSession } from '@/lib/auth';
import { getRecommendationsForUser, getAllTags } from '@/lib/queries';
import ArticleCard from '@/components/article/ArticleCard';
import RecentlyViewedRail from '@/components/discovery/RecentlyViewedRail';

export const metadata = {
  title: 'Discover & Recommendations',
  description: 'Personalized and contextual article recommendations, topic tags, weekly knowledge digest, and reading history.',
};

export default async function DiscoverPage() {
  const session = await getServerSession();
  const [recommended, tags] = await Promise.all([
    getRecommendationsForUser(session?.user?.id),
    getAllTags(),
  ]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-12">
      <header className="space-y-2 border-b border-border pb-6">
        <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-accent">
          <Compass className="h-4 w-4" /> Intelligent Discovery
        </div>
        <h1 className="font-serif text-3xl sm:text-4xl font-bold text-ink">Discover New Ideas</h1>
        <p className="text-sm text-ink-secondary max-w-2xl">
          {session?.user
            ? `Tailored around your followed categories and saved reading interests, ${session.user.name}.`
            : 'Contextual recommendations based on trending topics and your local reading session—no login required.'}
        </p>
      </header>

      {/* Quick Tools */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Link
          href="/deep-analysis"
          className="rounded-2xl border border-border bg-paper-elevated p-5 hover:border-accent transition-colors"
        >
          <Sparkles className="h-5 w-5 text-accent mb-2" />
          <h2 className="font-serif text-lg font-bold text-ink">Deep Analysis Studio</h2>
          <p className="mt-1 text-xs text-ink-secondary">
            Generate structured 12-section research briefings with clear fact vs. synthesis labeling.
          </p>
        </Link>
        <Link
          href="/compare"
          className="rounded-2xl border border-border bg-paper-elevated p-5 hover:border-accent transition-colors"
        >
          <GitCompare className="h-5 w-5 text-accent mb-2" />
          <h2 className="font-serif text-lg font-bold text-ink">Compare Articles</h2>
          <p className="mt-1 text-xs text-ink-secondary">
            Place any two published articles side by side to inspect shared concepts and tags.
          </p>
        </Link>
        <Link
          href="/notifications"
          className="rounded-2xl border border-border bg-paper-elevated p-5 hover:border-accent transition-colors"
        >
          <Bell className="h-5 w-5 text-accent mb-2" />
          <h2 className="font-serif text-lg font-bold text-ink">Weekly Knowledge Digest</h2>
          <p className="mt-1 text-xs text-ink-secondary">
            Subscribe to curated weekly digests or instant alerts for specific subjects.
          </p>
        </Link>
      </div>

      <RecentlyViewedRail />

      <section className="space-y-5">
        <h2 className="font-serif text-2xl font-bold text-ink">Recommended For You</h2>
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {recommended.map((article) => (
            <ArticleCard key={article.id} article={article} />
          ))}
        </div>
      </section>

      {tags.length > 0 && (
        <section className="space-y-4">
          <h2 className="font-serif text-2xl font-bold text-ink">Related Topic Exploration</h2>
          <div className="flex flex-wrap gap-2">
            {tags.map((tag) => (
              <Link
                key={tag.slug}
                href={`/explore?q=${encodeURIComponent(tag.name)}`}
                className="rounded-full border border-border bg-paper-elevated px-3.5 py-1.5 text-xs font-medium text-ink-secondary hover:border-accent hover:text-accent"
              >
                #{tag.name}
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
