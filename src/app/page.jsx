import Link from 'next/link';
import { Sparkles, TrendingUp, Lightbulb, ArrowRight, Compass, Database } from 'lucide-react';
import { getHomePageData } from '@/lib/queries';
import { getAppConfig } from '@/lib/env';
import ArticleCard from '@/components/article/ArticleCard';
import RecentlyViewedRail from '@/components/discovery/RecentlyViewedRail';

export const revalidate = 120;

export default async function HomePage() {
  const { featured, editorsPicks, trending, recent, categories, dailyFact, dbConnected } =
    await getHomePageData();
  const { appName, appUrl } = getAppConfig();

  const leadArticle = featured[0] || recent[0] || null;
  const secondaryArticles = recent.filter((a) => a.id !== leadArticle?.id).slice(0, 6);
  const specialTopics = categories.filter((c) => c.isSpecialTopic);

  const websiteJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: appName,
    url: appUrl,
    potentialAction: {
      '@type': 'SearchAction',
      target: `${appUrl}/explore?q={search_term_string}`,
      'query-input': 'required name=search_term_string',
    },
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-14">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteJsonLd) }}
      />

      {/* Setup Banner if Database is not yet migrated/seeded */}
      {!dbConnected && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-5 text-sm text-amber-950 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-200">
          <Database className="mt-0.5 h-5 w-5 shrink-0" />
          <div>
            <p className="font-semibold">Database setup required</p>
            <p className="mt-1 text-xs leading-relaxed">
              Configure <code className="font-mono">DATABASE_URL</code> in{' '}
              <code className="font-mono">.env.local</code>, then run{' '}
              <code className="font-mono">npm run db:push &amp;&amp; npm run db:seed</code> to populate
              your 16 categories and showcase sample articles.
            </p>
          </div>
        </div>
      )}

      {/* Editorial Hero */}
      <section className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-border pb-6">
          <div className="max-w-2xl space-y-2">
            <p className="text-xs font-semibold uppercase tracking-widest text-accent">
              Independent Editorial &amp; Knowledge Platform
            </p>
            <h1 className="font-serif text-3xl sm:text-5xl font-bold tracking-tight text-ink">
              Deep reading, clear thinking, and AI-assisted inquiry.
            </h1>
            <p className="text-sm sm:text-base text-ink-secondary">
              Every essay is written and curated by humans. Reading is completely open—no login wall.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Link
              href="/deep-analysis"
              className="inline-flex items-center gap-1.5 rounded-xl bg-accent px-4 py-2.5 text-xs font-semibold text-white hover:opacity-90"
            >
              <Sparkles className="h-4 w-4" /> Open Deep Analysis
            </Link>
            <Link
              href="/explore"
              className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-paper-elevated px-4 py-2.5 text-xs font-semibold text-ink hover:bg-paper-subtle"
            >
              Explore Archive <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        {leadArticle && <ArticleCard article={leadArticle} variant="featured" priority />}
      </section>

      {/* Daily Interesting Fact */}
      {dailyFact && (
        <section className="rounded-2xl border border-amber-300/80 bg-amber-50/60 p-5 sm:p-6 dark:border-amber-800/60 dark:bg-amber-950/20">
          <div className="flex flex-col sm:flex-row sm:items-start gap-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-200/70 text-amber-900 dark:bg-amber-900/50 dark:text-amber-200">
              <Lightbulb className="h-5 w-5" />
            </div>
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-900 dark:text-amber-300">
                <span>Daily Interesting Fact</span>
                <span>·</span>
                <Link href={`/categories/${dailyFact.category?.slug}`} className="underline">
                  {dailyFact.category?.name}
                </Link>
              </div>
              <p className="text-sm sm:text-base leading-relaxed text-ink">{dailyFact.factText}</p>
              <p className="text-xs text-ink-muted">
                Source:{' '}
                {dailyFact.sourceUrl ? (
                  <a
                    href={dailyFact.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline hover:text-accent"
                  >
                    {dailyFact.sourceLabel}
                  </a>
                ) : (
                  dailyFact.sourceLabel
                )}
              </p>
            </div>
          </div>
        </section>
      )}

      {/* Trending Now */}
      {trending.length > 0 && (
        <section className="space-y-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-accent" />
              <h2 className="font-serif text-2xl sm:text-3xl font-bold text-ink">Trending Now</h2>
            </div>
            <Link href="/trending" className="text-xs font-semibold text-accent hover:underline">
              All trending tabs →
            </Link>
          </div>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {trending.slice(0, 3).map((article) => (
              <ArticleCard key={article.id} article={article} />
            ))}
          </div>
        </section>
      )}

      {/* Client-side Recently Viewed & Guest Saved Articles */}
      <RecentlyViewedRail />

      {/* Subject Categories Directory */}
      {categories.length > 0 && (
        <section className="space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-2xl sm:text-3xl font-bold text-ink">Explore Subjects</h2>
            <Link href="/categories" className="text-xs font-semibold text-accent hover:underline">
              All {categories.length} categories →
            </Link>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-4">
            {categories.slice(0, 12).map((cat) => (
              <Link
                key={cat.slug}
                href={`/categories/${cat.slug}`}
                className="group rounded-xl border border-border bg-paper-elevated p-4 transition-all hover:border-accent/60 hover:shadow-sm"
              >
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold text-sm text-ink group-hover:text-accent">{cat.name}</h3>
                  <span className="rounded-full bg-paper-subtle px-2 py-0.5 text-[11px] text-ink-muted">
                    {cat._count?.articles ?? 0}
                  </span>
                </div>
                <p className="mt-1.5 text-xs text-ink-secondary line-clamp-2">{cat.description}</p>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Latest & Editor's Picks */}
      {secondaryArticles.length > 0 && (
        <section className="space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-2xl sm:text-3xl font-bold text-ink">Latest Essays</h2>
            <Link href="/explore" className="text-xs font-semibold text-accent hover:underline">
              Browse archive →
            </Link>
          </div>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {secondaryArticles.map((article) => (
              <ArticleCard key={article.id} article={article} />
            ))}
          </div>
        </section>
      )}

      {/* Special Topics & Discovery Callout */}
      {specialTopics.length > 0 && (
        <section className="rounded-2xl border border-border bg-paper-elevated p-6 sm:p-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-accent">
                <Compass className="h-4 w-4" /> Special Topics &amp; Curated Tracks
              </div>
              <h2 className="font-serif text-2xl font-bold text-ink">
                Follow deep thematic series across disciplines
              </h2>
              <p className="text-sm text-ink-secondary">
                Compare articles side by side, explore curated topics, or run an on-demand Deep Analysis.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {specialTopics.map((topic) => (
                <Link
                  key={topic.slug}
                  href={`/categories/${topic.slug}`}
                  className="rounded-full border border-border bg-paper-subtle px-3.5 py-1.5 text-xs font-semibold text-ink hover:border-accent hover:text-accent"
                >
                  {topic.name}
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
