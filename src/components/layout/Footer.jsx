'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Mail, CheckCircle2 } from 'lucide-react';

export default function Footer({ categories = [] }) {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState({ type: '', message: '' });
  const [submitting, setSubmitting] = useState(false);

  const handleQuickSubscribe = async (e) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubmitting(true);
    setStatus({ type: '', message: '' });
    try {
      const res = await fetch('/api/notifications/preferences', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email.trim(),
          frequency: 'WEEKLY',
          notifyNewPosts: true,
          notifyWeeklyTrend: true,
          notifyFeatured: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Subscription failed');
      setStatus({ type: 'success', message: data.message });
      setEmail('');
    } catch (err) {
      setStatus({ type: 'error', message: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <footer className="mt-20 border-t border-border bg-paper-subtle no-print">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-12">
          <div className="md:col-span-4 space-y-3">
            <Link href="/" className="inline-flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-md bg-accent text-white font-serif font-bold">
                M
              </span>
              <span className="font-serif text-lg font-bold text-ink">Meridian</span>
            </Link>
            <p className="text-sm leading-relaxed text-ink-secondary">
              An independent editorial publication &amp; knowledge platform combining human-authored
              essays with transparent, free-tier AI study tools. Reading never requires a login.
            </p>
          </div>

          <div className="md:col-span-2 space-y-2.5 text-sm">
            <h3 className="font-semibold text-ink">Explore</h3>
            <ul className="space-y-2 text-ink-secondary">
              <li><Link href="/explore" className="hover:text-accent">All Articles</Link></li>
              <li><Link href="/trending" className="hover:text-accent">Trending</Link></li>
              <li><Link href="/special-topics" className="hover:text-accent">Special Topics</Link></li>
              <li><Link href="/deep-analysis" className="hover:text-accent">Deep Analysis</Link></li>
              <li><Link href="/compare" className="hover:text-accent">Compare Articles</Link></li>
            </ul>
          </div>

          <div className="md:col-span-2 space-y-2.5 text-sm">
            <h3 className="font-semibold text-ink">Subjects</h3>
            <ul className="space-y-2 text-ink-secondary">
              {categories.slice(0, 6).map((c) => (
                <li key={c.slug}>
                  <Link href={`/categories/${c.slug}`} className="hover:text-accent">
                    {c.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="md:col-span-4 space-y-3">
            <h3 className="text-sm font-semibold text-ink">Weekly Knowledge Digest</h3>
            <p className="text-sm text-ink-secondary">
              Receive verified weekly highlights and new essays in your chosen subjects. Unsubscribe
              in one click anytime.
            </p>
            <form onSubmit={handleQuickSubscribe} className="flex gap-2">
              <div className="relative flex-1">
                <Mail className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-ink-muted" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-lg border border-border bg-paper-elevated py-2 pl-9 pr-3 text-sm text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50"
              >
                {submitting ? '...' : 'Subscribe'}
              </button>
            </form>
            {status.message && (
              <p
                className={`flex items-center gap-1.5 text-xs ${
                  status.type === 'success' ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'
                }`}
              >
                {status.type === 'success' && <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />}
                {status.message}
              </p>
            )}
          </div>
        </div>

        <div className="mt-10 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-border pt-6 text-xs text-ink-muted">
          <p>© {new Date().getFullYear()} Meridian Editorial Platform. All articles are human-authored.</p>
          <div className="flex items-center gap-4">
            <Link href="/about" className="hover:text-ink">Editorial Policy</Link>
            <Link href="/notifications" className="hover:text-ink">Notification Preferences</Link>
            <Link href="/sitemap.xml" className="hover:text-ink">Sitemap</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
