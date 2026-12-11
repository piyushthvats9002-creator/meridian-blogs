'use client';

import { useState } from 'react';
import { BookMarked, Search } from 'lucide-react';

export default function GlossarySection({ terms = [] }) {
  const [filter, setFilter] = useState('');
  if (!Array.isArray(terms) || terms.length === 0) return null;

  const visible = terms.filter(
    (item) =>
      item.term.toLowerCase().includes(filter.toLowerCase()) ||
      item.definition.toLowerCase().includes(filter.toLowerCase())
  );

  return (
    <section className="my-10 rounded-2xl border border-border bg-paper-elevated p-6">
      <div className="mb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-accent">
          <BookMarked className="h-4 w-4" />
          <span>Glossary of Key Terms</span>
        </div>
        {terms.length > 3 && (
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-ink-muted" />
            <input
              type="text"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              placeholder="Filter terms..."
              className="rounded-lg border border-border bg-paper-subtle py-1 pl-8 pr-3 text-xs text-ink focus:border-accent focus:outline-none"
            />
          </div>
        )}
      </div>

      <dl className="grid gap-3 sm:grid-cols-2">
        {visible.map((item) => (
          <div key={item.term} className="rounded-xl border border-border bg-paper-subtle p-4">
            <dt className="font-semibold text-sm text-ink">{item.term}</dt>
            <dd className="mt-1 text-xs leading-relaxed text-ink-secondary">{item.definition}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
