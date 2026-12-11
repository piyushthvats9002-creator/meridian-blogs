'use client';

import { useState } from 'react';
import { Flame, TrendingUp, Eye, MessageSquare, Clock, Sparkles, Info } from 'lucide-react';
import ArticleCard from '@/components/article/ArticleCard';

const TABS = [
  { id: 'today', label: 'Trending Today', icon: Flame },
  { id: 'week', label: 'Trending This Week', icon: TrendingUp },
  { id: 'popular', label: 'Most Popular', icon: Eye },
  { id: 'discussed', label: 'Most Discussed', icon: MessageSquare },
  { id: 'recent', label: 'Recently Published', icon: Clock },
  { id: 'editorsPicks', label: "Editor's Picks", icon: Sparkles },
];

export default function TrendingClient({ buckets }) {
  const [activeTab, setActiveTab] = useState('today');
  const [showFormula, setShowFormula] = useState(false);

  const items = buckets?.[activeTab] || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-semibold transition-colors ${
                  active
                    ? 'border-accent bg-accent text-white'
                    : 'border-border bg-paper-elevated text-ink-secondary hover:text-ink'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => setShowFormula((v) => !v)}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-accent hover:underline"
        >
          <Info className="h-3.5 w-3.5" />
          How ranking works
        </button>
      </div>

      {showFormula && (
        <div className="rounded-xl border border-border bg-paper-elevated p-5 text-xs leading-relaxed text-ink-secondary">
          <p className="font-semibold text-ink mb-1">Transparent Anti-Manipulation Ranking</p>
          <p>
            Trending scores weight deduplicated daily unique views (1×), engaged reads past 60% scroll
            depth (2×), reader discussions (2.5×), likes (3×), and bookmarks (4×), divided by time
            elapsed since publication. Repeated page refreshes from the same visitor are deduplicated
            using a daily-salted non-reversible hash so artificial traffic cannot game rankings.
          </p>
        </div>
      )}

      {items.length === 0 ? (
        <div className="rounded-xl border border-border bg-paper-elevated p-10 text-center text-sm text-ink-muted">
          No articles in this category yet.
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {items.map((article) => (
            <ArticleCard key={article.id} article={article} />
          ))}
        </div>
      )}
    </div>
  );
}
