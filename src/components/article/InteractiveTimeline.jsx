'use client';

import { useState } from 'react';
import { History } from 'lucide-react';

export default function InteractiveTimeline({ events = [] }) {
  const [selectedIdx, setSelectedIdx] = useState(0);

  if (!Array.isArray(events) || events.length === 0) return null;
  const active = events[selectedIdx] || events[0];

  return (
    <section className="my-10 rounded-2xl border border-border bg-paper-elevated p-6">
      <div className="mb-4 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-accent">
        <History className="h-4 w-4" />
        <span>Interactive Timeline</span>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-3">
        {events.map((ev, idx) => (
          <button
            key={`${ev.year}-${idx}`}
            type="button"
            onClick={() => setSelectedIdx(idx)}
            className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              idx === selectedIdx
                ? 'border-accent bg-accent text-white'
                : 'border-border bg-paper-subtle text-ink-secondary hover:text-ink'
            }`}
          >
            {ev.year}
          </button>
        ))}
      </div>

      <div className="mt-3 rounded-xl border border-border bg-paper-subtle p-5">
        <span className="text-xs font-bold uppercase tracking-wide text-accent">{active.year}</span>
        <h3 className="mt-1 font-serif text-xl font-bold text-ink">{active.title}</h3>
        <p className="mt-2 text-sm leading-relaxed text-ink-secondary">{active.description}</p>
      </div>
    </section>
  );
}
