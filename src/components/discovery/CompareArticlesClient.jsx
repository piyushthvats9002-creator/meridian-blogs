'use client';

import { useState } from 'react';
import Link from 'next/link';
import { GitCompare, Clock, Eye, Tag } from 'lucide-react';

export default function CompareArticlesClient({ articles = [] }) {
  const [leftSlug, setLeftSlug] = useState(articles[0]?.slug || '');
  const [rightSlug, setRightSlug] = useState(articles[1]?.slug || articles[0]?.slug || '');

  const left = articles.find((a) => a.slug === leftSlug);
  const right = articles.find((a) => a.slug === rightSlug);

  if (articles.length < 2) {
    return (
      <div className="rounded-2xl border border-border bg-paper-elevated p-8 text-center text-sm text-ink-muted">
        Publish at least two articles to compare them side by side.
      </div>
    );
  }

  const leftTags = new Set((left?.tags || []).map((t) => t.tag.name));
  const sharedTags = (right?.tags || []).map((t) => t.tag.name).filter((name) => leftTags.has(name));

  return (
    <div className="space-y-6">
      <div className="grid gap-4 rounded-2xl border border-border bg-paper-elevated p-5 md:grid-cols-2">
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-ink-muted mb-1.5">
            Article A
          </label>
          <select
            value={leftSlug}
            onChange={(e) => setLeftSlug(e.target.value)}
            className="w-full rounded-xl border border-border bg-paper-subtle px-3 py-2.5 text-sm text-ink"
          >
            {articles.map((a) => (
              <option key={a.slug} value={a.slug}>
                {a.title} ({a.category?.name})
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-ink-muted mb-1.5">
            Article B
          </label>
          <select
            value={rightSlug}
            onChange={(e) => setRightSlug(e.target.value)}
            className="w-full rounded-xl border border-border bg-paper-subtle px-3 py-2.5 text-sm text-ink"
          >
            {articles.map((a) => (
              <option key={a.slug} value={a.slug}>
                {a.title} ({a.category?.name})
              </option>
            ))}
          </select>
        </div>
      </div>

      {sharedTags.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-accent/30 bg-accent-soft px-4 py-3 text-xs text-accent">
          <GitCompare className="h-4 w-4" />
          <span className="font-semibold">Shared Conceptual Overlap:</span>
          {sharedTags.map((name) => (
            <span key={name} className="rounded-full bg-paper-elevated px-2.5 py-0.5 font-medium text-ink">
              #{name}
            </span>
          ))}
        </div>
      )}

      <div className="grid gap-6 md:grid-cols-2">
        {[left, right].map((art, idx) =>
          art ? (
            <div key={`${art.slug}-${idx}`} className="rounded-2xl border border-border bg-paper-elevated p-6 space-y-4">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold uppercase tracking-wide text-accent">
                  {art.category?.name}
                </span>
                <span className="inline-flex items-center gap-1 text-ink-muted">
                  <Clock className="h-3.5 w-3.5" /> {art.readingTimeMin} min read
                </span>
              </div>
              <h2 className="font-serif text-2xl font-bold text-ink">{art.title}</h2>
              {art.subtitle && <p className="text-sm text-ink-secondary">{art.subtitle}</p>}

              <div className="rounded-xl bg-paper-subtle p-4 text-sm leading-relaxed text-ink-secondary">
                {art.excerpt}
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs">
                <Tag className="h-3.5 w-3.5 text-ink-muted" />
                {(art.tags || []).map((t) => (
                  <span key={t.tag.slug} className="rounded-full border border-border px-2.5 py-0.5 text-ink-secondary">
                    #{t.tag.name}
                  </span>
                ))}
              </div>

              <div className="flex items-center justify-between border-t border-border pt-4 text-xs text-ink-muted">
                <span className="inline-flex items-center gap-1">
                  <Eye className="h-3.5 w-3.5" /> {(art.metrics?.views || 0).toLocaleString()} views
                </span>
                <Link href={`/blog/${art.slug}`} className="font-semibold text-accent hover:underline">
                  Read full article →
                </Link>
              </div>
            </div>
          ) : null
        )}
      </div>
    </div>
  );
}
