'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { History, Bookmark } from 'lucide-react';

export default function RecentlyViewedRail() {
  const [recent, setRecent] = useState([]);
  const [saved, setSaved] = useState([]);

  useEffect(() => {
    try {
      setRecent(JSON.parse(localStorage.getItem('meridian-recently-viewed') || '[]'));
      setSaved(JSON.parse(localStorage.getItem('meridian-saved-articles') || '[]'));
    } catch {
      // Ignore storage errors
    }
  }, []);

  if (recent.length === 0 && saved.length === 0) return null;

  return (
    <section className="grid gap-6 md:grid-cols-2">
      {recent.length > 0 && (
        <div className="rounded-2xl border border-border bg-paper-elevated p-5">
          <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-ink-muted">
            <History className="h-4 w-4 text-accent" />
            <span>Recently Viewed</span>
          </div>
          <ul className="space-y-2.5 text-sm">
            {recent.slice(0, 5).map((item) => (
              <li key={item.slug} className="flex items-center justify-between gap-2">
                <Link href={`/blog/${item.slug}`} className="font-medium text-ink hover:text-accent truncate">
                  {item.title}
                </Link>
                <span className="shrink-0 text-xs text-ink-muted">{item.readingTimeMin}m</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {saved.length > 0 && (
        <div className="rounded-2xl border border-border bg-paper-elevated p-5">
          <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-ink-muted">
            <Bookmark className="h-4 w-4 text-accent" />
            <span>Saved for Later (This Device)</span>
          </div>
          <ul className="space-y-2.5 text-sm">
            {saved.slice(0, 5).map((item) => (
              <li key={item.slug} className="flex items-center justify-between gap-2">
                <Link href={`/blog/${item.slug}`} className="font-medium text-ink hover:text-accent truncate">
                  {item.title}
                </Link>
                <span className="shrink-0 text-xs text-ink-muted">{item.category}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
