'use client';

import { useEffect, useState } from 'react';
import { useLocale } from 'next-intl';
import { Sparkles, X, CheckCircle2, AlertCircle, Zap } from 'lucide-react';

export default function SummarizeModal({ open, onClose, articleId, articleTitle }) {
  const locale = useLocale();
  const [mode, setMode] = useState('SHORT');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [meta, setMeta] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    let active = true;

    const loadSummary = async () => {
      setLoading(true);
      setError('');
      try {
        const res = await fetch('/api/ai/summarize', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ articleId, mode, locale }),
        });
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || 'Unable to generate summary');
        if (active) {
          setResult(json.data);
          setMeta({ cached: json.cached, model: json.model });
        }
      } catch (err) {
        if (active) setError(err.message);
      } finally {
        if (active) setLoading(false);
      }
    };

    loadSummary();
    return () => {
      active = false;
    };
  }, [open, articleId, mode, locale]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="AI Article Summary"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm no-print"
    >
      <div className="max-h-[88vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-border bg-paper-elevated shadow-2xl">
        <div className="sticky top-0 flex items-center justify-between border-b border-border bg-paper-elevated px-6 py-4">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-accent" />
            <div>
              <h2 className="font-serif text-lg font-bold text-ink">AI Article Summary</h2>
              <p className="text-xs text-ink-muted line-clamp-1">{articleTitle}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close summary"
            className="rounded-lg p-1.5 text-ink-muted hover:bg-paper-subtle hover:text-ink"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Short vs Detailed Toggle */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex rounded-lg border border-border bg-paper-subtle p-1 text-xs font-medium">
              <button
                type="button"
                onClick={() => setMode('SHORT')}
                className={`rounded-md px-3 py-1.5 transition-colors ${
                  mode === 'SHORT' ? 'bg-accent text-white' : 'text-ink-secondary hover:text-ink'
                }`}
              >
                Short Summary
              </button>
              <button
                type="button"
                onClick={() => setMode('DETAILED')}
                className={`rounded-md px-3 py-1.5 transition-colors ${
                  mode === 'DETAILED' ? 'bg-accent text-white' : 'text-ink-secondary hover:text-ink'
                }`}
              >
                Detailed Summary
              </button>
            </div>
            {meta && (
              <span className="inline-flex items-center gap-1 rounded-full bg-paper-subtle px-2.5 py-1 text-[11px] text-ink-muted">
                <Zap className="h-3 w-3 text-accent" />
                {meta.cached ? 'Served from cache (0 tokens)' : `Generated via ${meta.model}`}
              </span>
            )}
          </div>

          {loading && (
            <div className="space-y-3 py-6">
              <div className="h-4 w-3/4 animate-pulse rounded bg-paper-subtle" />
              <div className="h-4 w-full animate-pulse rounded bg-paper-subtle" />
              <div className="h-4 w-5/6 animate-pulse rounded bg-paper-subtle" />
            </div>
          )}

          {error && !loading && (
            <div className="flex items-start gap-3 rounded-xl border border-rose-300 bg-rose-50/70 p-4 text-sm text-rose-800 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-200">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <div>
                <p className="font-semibold">Summary Unavailable</p>
                <p className="mt-1 text-xs">{error}</p>
              </div>
            </div>
          )}

          {result && !loading && !error && (
            <div className="space-y-5 text-sm">
              <section>
                <h3 className="text-xs font-bold uppercase tracking-wider text-accent">Overview</h3>
                <p className="mt-2 leading-relaxed text-ink">{result.summary}</p>
              </section>

              {Array.isArray(result.mainPoints) && result.mainPoints.length > 0 && (
                <section>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-ink-muted">Main Points</h3>
                  <ul className="mt-2 list-disc space-y-1.5 pl-5 text-ink-secondary">
                    {result.mainPoints.map((pt, idx) => (
                      <li key={idx}>{pt}</li>
                    ))}
                  </ul>
                </section>
              )}

              {Array.isArray(result.importantFacts) && result.importantFacts.length > 0 && (
                <section className="rounded-xl border border-border bg-paper-subtle p-4">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-ink-muted">
                    Important Facts From Article
                  </h3>
                  <ul className="mt-2 space-y-1.5 text-ink">
                    {result.importantFacts.map((fact, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                        <span>{fact}</span>
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              {Array.isArray(result.keyTakeaways) && result.keyTakeaways.length > 0 && (
                <section>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                    Key Takeaways
                  </h3>
                  <ul className="mt-2 list-disc space-y-1.5 pl-5 text-ink-secondary">
                    {result.keyTakeaways.map((tk, idx) => (
                      <li key={idx}>{tk}</li>
                    ))}
                  </ul>
                </section>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
