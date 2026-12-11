import { getPublishedArticles } from '@/lib/queries';
import CompareArticlesClient from '@/components/discovery/CompareArticlesClient';

export const metadata = {
  title: 'Compare Articles',
  description: 'Compare two editorial articles side by side across themes, reading time, and conceptual overlap.',
};

export default async function ComparePage() {
  const articles = await getPublishedArticles({ limit: 40 });

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      <header className="space-y-2 border-b border-border pb-6">
        <p className="text-xs font-semibold uppercase tracking-wider text-accent">Comparative Reading</p>
        <h1 className="font-serif text-3xl sm:text-4xl font-bold text-ink">Article Comparison</h1>
        <p className="text-sm text-ink-secondary max-w-2xl">
          Inspect two essays side by side to compare key ideas, reading duration, and overlapping concepts.
        </p>
      </header>

      <CompareArticlesClient articles={articles} />
    </div>
  );
}
