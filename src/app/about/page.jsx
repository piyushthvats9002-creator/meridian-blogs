import Link from 'next/link';
import { ShieldCheck, Sparkles, BookOpen, Lock } from 'lucide-react';

export const metadata = {
  title: 'About Us & Editorial Standards',
  description: 'Our commitment to human-authored journalism, transparent AI tools, privacy-respecting analytics, and open reading.',
};

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8 space-y-10">
      <header className="space-y-3 border-b border-border pb-8">
        <p className="text-xs font-semibold uppercase tracking-wider text-accent">Editorial Mission</p>
        <h1 className="font-serif text-3xl sm:text-5xl font-bold text-ink">
          Built for clarity, curiosity, and trustworthy knowledge.
        </h1>
        <p className="text-base leading-relaxed text-ink-secondary">
          Meridian combines the calm readability of a long-form publication with practical AI tools
          designed to help readers understand complex ideas—not replace human authorship.
        </p>
      </header>

      <div className="grid gap-6 sm:grid-cols-2">
        <div className="rounded-2xl border border-border bg-paper-elevated p-6 space-y-2">
          <BookOpen className="h-5 w-5 text-accent" />
          <h2 className="font-serif text-xl font-bold text-ink">100% Human-Authored Publishing</h2>
          <p className="text-sm leading-relaxed text-ink-secondary">
            Every published article is written, fact-checked, and published manually through our
            restricted Admin Studio. Automated AI pipelines never publish articles on their own.
          </p>
        </div>

        <div className="rounded-2xl border border-border bg-paper-elevated p-6 space-y-2">
          <Sparkles className="h-5 w-5 text-accent" />
          <h2 className="font-serif text-xl font-bold text-ink">Transparent AI Assistance</h2>
          <p className="text-sm leading-relaxed text-ink-secondary">
            Summarize with AI, Ask AI While Reading, and Deep Analysis exist strictly to assist
            comprehension. AI interpretations and translations are always labeled clearly.
          </p>
        </div>

        <div className="rounded-2xl border border-border bg-paper-elevated p-6 space-y-2">
          <Lock className="h-5 w-5 text-accent" />
          <h2 className="font-serif text-xl font-bold text-ink">Zero Login Wall for Reading</h2>
          <p className="text-sm leading-relaxed text-ink-secondary">
            Anyone can browse categories, read complete articles, and search the archive freely.
            Accounts are optional and exist only for cross-device bookmarks, comments, and email digests.
          </p>
        </div>

        <div className="rounded-2xl border border-border bg-paper-elevated p-6 space-y-2">
          <ShieldCheck className="h-5 w-5 text-accent" />
          <h2 className="font-serif text-xl font-bold text-ink">Open Corrections &amp; Fair Trending</h2>
          <p className="text-sm leading-relaxed text-ink-secondary">
            Readers can flag factual inaccuracies on any article. Trending rankings use deduplicated
            views and genuine engagement rather than raw refresh counts.
          </p>
        </div>
      </div>

      <div className="flex flex-wrap gap-3 pt-4">
        <Link href="/explore" className="rounded-xl bg-accent px-5 py-2.5 text-sm font-semibold text-white">
          Start Exploring Articles
        </Link>
        <Link href="/deep-analysis" className="rounded-xl border border-border px-5 py-2.5 text-sm font-semibold text-ink">
          Try Deep Analysis
        </Link>
      </div>
    </div>
  );
}
