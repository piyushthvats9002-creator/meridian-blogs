import { getTrendingBuckets } from '@/lib/queries';
import TrendingClient from '@/components/discovery/TrendingClient';

export const revalidate = 60;

export const metadata = {
  title: 'Trending & Popular Articles',
  description: 'Discover trending articles today, this week, most discussed topics, and Editor Picks ranked transparently.',
};

export default async function TrendingPage() {
  const buckets = await getTrendingBuckets();

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      <header className="space-y-2 border-b border-border pb-6">
        <p className="text-xs font-semibold uppercase tracking-wider text-accent">Content Discovery</p>
        <h1 className="font-serif text-3xl sm:text-4xl font-bold text-ink">Trending &amp; Popular</h1>
        <p className="text-sm text-ink-secondary max-w-2xl">
          Ranked using deduplicated unique reads, reading engagement, bookmarks, likes, and recency.
        </p>
      </header>

      <TrendingClient buckets={buckets} />
    </div>
  );
}
