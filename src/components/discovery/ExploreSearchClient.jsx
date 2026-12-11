'use client';

import { useState, useEffect } from 'react';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import ArticleCard from '@/components/article/ArticleCard';

export default function ExploreSearchClient({
  initialArticles = [],
  categories = [],
  tags = [],
  initialQuery = '',
  initialCategory = '',
}) {
  const [query, setQuery] = useState(initialQuery);
  const [category, setCategory] = useState(initialCategory);
  const [tag, setTag] = useState('');
  const [maxMinutes, setMaxMinutes] = useState('0');
  const [sort, setSort] = useState('newest');
  const [articles, setArticles] = useState(initialArticles);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const params = new URLSearchParams();
        if (query.trim()) params.set('q', query.trim());
        if (category) params.set('category', category);
        if (tag) params.set('tag', tag);
        if (maxMinutes !== '0') params.set('maxMinutes', maxMinutes);
        params.set('sort', sort);

        const res = await fetch(`/api/articles?${params.toString()}`, { signal: controller.signal });
        if (res.ok) {
          const data = await res.json();
          setArticles(data.articles || []);
        }
      } catch {
        // Ignore aborts
      } finally {
        setLoading(false);
      }
    }, 220);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, category, tag, maxMinutes, sort]);

  const clearFilters = () => {
    setQuery('');
    setCategory('');
    setTag('');
    setMaxMinutes('0');
    setSort('newest');
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-border bg-paper-elevated p-5 shadow-sm space-y-4">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-ink-muted" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by headline, topic, concept, or full text..."
            className="w-full rounded-xl border border-border bg-paper-subtle py-2.5 pl-10 pr-4 text-sm text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs">
          <span className="inline-flex items-center gap-1 font-semibold text-ink-muted">
            <SlidersHorizontal className="h-3.5 w-3.5" /> Filters:
          </span>

          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            aria-label="Filter by category"
            className="rounded-lg border border-border bg-paper-subtle px-3 py-1.5 text-ink focus:border-accent focus:outline-none"
          >
            <option value="">All Categories</option>
            {categories.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.name}
              </option>
            ))}
          </select>

          <select
            value={tag}
            onChange={(e) => setTag(e.target.value)}
            aria-label="Filter by tag"
            className="rounded-lg border border-border bg-paper-subtle px-3 py-1.5 text-ink focus:border-accent focus:outline-none"
          >
            <option value="">All Tags</option>
            {tags.map((t) => (
              <option key={t.slug} value={t.slug}>
                #{t.name}
              </option>
            ))}
          </select>

          <select
            value={maxMinutes}
            onChange={(e) => setMaxMinutes(e.target.value)}
            aria-label="Filter by reading time"
            className="rounded-lg border border-border bg-paper-subtle px-3 py-1.5 text-ink focus:border-accent focus:outline-none"
          >
            <option value="0">Any reading time</option>
            <option value="3">Quick read (≤ 3 min)</option>
            <option value="6">Medium (≤ 6 min)</option>
            <option value="12">In-depth (≤ 12 min)</option>
          </select>

          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            aria-label="Sort articles"
            className="rounded-lg border border-border bg-paper-subtle px-3 py-1.5 text-ink focus:border-accent focus:outline-none"
          >
            <option value="newest">Newest First</option>
            <option value="trending">Trending</option>
            <option value="popular">Most Popular</option>
            <option value="discussed">Most Discussed</option>
          </select>

          {(query || category || tag || maxMinutes !== '0') && (
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 font-medium text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/30"
            >
              <X className="h-3.5 w-3.5" /> Reset
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-72 animate-pulse rounded-xl border border-border bg-paper-subtle" />
          ))}
        </div>
      ) : articles.length === 0 ? (
        <div className="rounded-2xl border border-border bg-paper-elevated p-12 text-center space-y-2">
          <p className="font-serif text-lg font-semibold text-ink">No matching articles found</p>
          <p className="text-sm text-ink-muted">Try broadening your search terms or clearing active filters.</p>
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {articles.map((article) => (
            <ArticleCard key={article.id} article={article} />
          ))}
        </div>
      )}
    </div>
  );
}
