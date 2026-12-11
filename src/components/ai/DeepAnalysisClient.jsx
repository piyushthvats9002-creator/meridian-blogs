'use client';

import { useState } from 'react';
import { useLocale } from 'next-intl';
import { Sparkles, ShieldCheck, BrainCircuit, AlertCircle, Printer, CheckCircle2, XCircle } from 'lucide-react';
import { preprocessTextForAI } from '@/lib/preprocess';

const SAMPLE_TOPICS = [
  'Nuclear Fusion Energy & Tokamak Containment',
  'CRISPR Gene Editing in Clinical Medicine',
  'Global Semiconductor Supply Chains',
  'The Economics of Carbon Pricing',
];

export default function DeepAnalysisClient() {
  const locale = useLocale();
  const [topic, setTopic] = useState('');
  const [focusArea, setFocusArea] = useState('');
  const [depth, setDepth] = useState('COMPREHENSIVE');
  const [loading, setLoading] = useState(false);
  const [report, setReport] = useState(null);
  const [meta, setMeta] = useState(null);
  const [error, setError] = useState('');

  const runAnalysis = async (chosenTopic = topic) => {
    const cleanTopic = preprocessTextForAI(chosenTopic, { maxChars: 220 });
    if (cleanTopic.length < 3) return;
    setTopic(cleanTopic);
    setLoading(true);
    setError('');

    try {
      const res = await fetch('/api/ai/deep-analysis', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic: cleanTopic,
          focusArea: preprocessTextForAI(focusArea, { maxChars: 140 }),
          depth,
          locale,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Could not generate report');
      setReport(json.report);
      setMeta({ model: json.model, cached: json.cached });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Input Studio */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          runAnalysis(topic);
        }}
        className="rounded-2xl border border-border bg-paper-elevated p-6 shadow-sm space-y-4 no-print"
      >
        <div className="grid gap-4 md:grid-cols-12">
          <div className="md:col-span-6">
            <label htmlFor="deep-topic" className="block text-xs font-semibold uppercase tracking-wider text-ink-muted mb-1.5">
              Subject or Topic to Analyze
            </label>
            <input
              id="deep-topic"
              type="text"
              required
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="e.g., Quantum Error Correction, Monetary Inflation, CRISPR..."
              className="w-full rounded-xl border border-border bg-paper-subtle px-4 py-2.5 text-sm text-ink focus:border-accent focus:outline-none"
            />
          </div>
          <div className="md:col-span-4">
            <label htmlFor="deep-focus" className="block text-xs font-semibold uppercase tracking-wider text-ink-muted mb-1.5">
              Optional Focus Angle
            </label>
            <input
              id="deep-focus"
              type="text"
              value={focusArea}
              onChange={(e) => setFocusArea(e.target.value)}
              placeholder="e.g., Historical evolution, real-world limits..."
              className="w-full rounded-xl border border-border bg-paper-subtle px-4 py-2.5 text-sm text-ink focus:border-accent focus:outline-none"
            />
          </div>
          <div className="md:col-span-2">
            <label htmlFor="deep-depth" className="block text-xs font-semibold uppercase tracking-wider text-ink-muted mb-1.5">
              Depth
            </label>
            <select
              id="deep-depth"
              value={depth}
              onChange={(e) => setDepth(e.target.value)}
              className="w-full rounded-xl border border-border bg-paper-subtle px-3 py-2.5 text-sm text-ink focus:border-accent focus:outline-none"
            >
              <option value="COMPREHENSIVE">Comprehensive</option>
              <option value="STANDARD">Standard</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs text-ink-muted">Try:</span>
            {SAMPLE_TOPICS.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => runAnalysis(item)}
                className="rounded-full border border-border bg-paper-subtle px-3 py-1 text-xs text-ink-secondary hover:border-accent hover:text-accent transition-colors"
              >
                {item}
              </button>
            ))}
          </div>
          <button
            type="submit"
            disabled={loading || topic.trim().length < 3}
            className="inline-flex items-center gap-2 rounded-xl bg-accent px-5 py-2.5 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50"
          >
            <Sparkles className="h-4 w-4" />
            {loading ? 'Analyzing Topic...' : 'Generate Deep Analysis'}
          </button>
        </div>
      </form>

      {error && (
        <div className="flex items-start gap-3 rounded-xl border border-rose-300 bg-rose-50/70 p-4 text-sm text-rose-800 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-200">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
          <div>
            <p className="font-semibold">Deep Analysis Could Not Complete</p>
            <p className="mt-1 text-xs">{error}</p>
          </div>
        </div>
      )}

      {loading && (
        <div className="rounded-2xl border border-border bg-paper-elevated p-8 space-y-4">
          <div className="h-7 w-2/3 animate-pulse rounded bg-paper-subtle" />
          <div className="h-4 w-full animate-pulse rounded bg-paper-subtle" />
          <div className="h-4 w-5/6 animate-pulse rounded bg-paper-subtle" />
          <div className="grid gap-4 pt-4 md:grid-cols-2">
            <div className="h-28 animate-pulse rounded-xl bg-paper-subtle" />
            <div className="h-28 animate-pulse rounded-xl bg-paper-subtle" />
          </div>
        </div>
      )}

      {report && !loading && (
        <article className="space-y-8 rounded-2xl border border-border bg-paper-elevated p-6 sm:p-10 shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-6">
            <div className="space-y-2 max-w-3xl">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 font-semibold text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300">
                  <ShieldCheck className="h-3.5 w-3.5" /> Established Context Labeled
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-violet-50 px-2.5 py-0.5 font-semibold text-violet-800 dark:bg-violet-950/50 dark:text-violet-300">
                  <BrainCircuit className="h-3.5 w-3.5" /> AI Synthesis Clearly Separated
                </span>
                {meta?.model && <span className="text-ink-muted">· {meta.model}</span>}
              </div>
              <h2 className="font-serif text-3xl font-bold text-ink">{report.title}</h2>
              <p className="text-base leading-relaxed text-ink-secondary">{report.executiveOverview}</p>
            </div>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs font-medium text-ink-secondary hover:text-ink no-print"
            >
              <Printer className="h-3.5 w-3.5" /> Print Report
            </button>
          </div>

          {report.epistemicNote && (
            <div className="rounded-xl border border-amber-300 bg-amber-50/70 p-4 text-xs leading-relaxed text-amber-950 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-200">
              <strong>Epistemic Transparency Notice:</strong> {report.epistemicNote}
            </div>
          )}

          {/* Dual-Labeled Sections */}
          {[
            ['1. Introduction', report.sections?.introduction],
            ['2. Background & History', report.sections?.backgroundAndHistory],
          ].map(([heading, sec]) =>
            sec ? (
              <section key={heading} className="space-y-3">
                <h3 className="font-serif text-2xl font-bold text-ink">{heading}</h3>
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-4 dark:border-emerald-900/60 dark:bg-emerald-950/20">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
                      Established Knowledge
                    </span>
                    <p className="mt-2 text-sm leading-relaxed text-ink">{sec.verifiedContext}</p>
                  </div>
                  <div className="rounded-xl border border-violet-200 bg-violet-50/40 p-4 dark:border-violet-900/60 dark:bg-violet-950/20">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-violet-800 dark:text-violet-300">
                      AI Analytical Synthesis
                    </span>
                    <p className="mt-2 text-sm leading-relaxed text-ink">{sec.aiSynthesis}</p>
                  </div>
                </div>
              </section>
            ) : null
          )}

          {/* Fundamental Concepts */}
          {Array.isArray(report.sections?.fundamentalConcepts) && (
            <section className="space-y-3">
              <h3 className="font-serif text-2xl font-bold text-ink">3. Fundamental Concepts</h3>
              <div className="grid gap-3 sm:grid-cols-2">
                {report.sections.fundamentalConcepts.map((c, idx) => (
                  <div key={idx} className="rounded-xl border border-border bg-paper-subtle p-4">
                    <h4 className="font-semibold text-sm text-ink">{c.term}</h4>
                    <p className="mt-1 text-xs leading-relaxed text-ink-secondary">{c.explanation}</p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Detailed Explanations */}
          {report.sections?.detailedExplanations && (
            <section className="space-y-2">
              <h3 className="font-serif text-2xl font-bold text-ink">4. Detailed Explanations</h3>
              <p className="text-sm sm:text-base leading-relaxed text-ink whitespace-pre-line">
                {report.sections.detailedExplanations}
              </p>
            </section>
          )}

          {/* Perspectives */}
          {Array.isArray(report.sections?.differentPerspectives) && (
            <section className="space-y-3">
              <h3 className="font-serif text-2xl font-bold text-ink">5. Different Perspectives</h3>
              <div className="grid gap-3 md:grid-cols-2">
                {report.sections.differentPerspectives.map((p, idx) => (
                  <div key={idx} className="rounded-xl border border-border bg-paper-subtle p-4">
                    <h4 className="font-semibold text-sm text-accent">{p.viewpoint}</h4>
                    <p className="mt-1.5 text-xs leading-relaxed text-ink-secondary">{p.argument}</p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Pros & Cons */}
          <section className="grid gap-4 md:grid-cols-2">
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-5 dark:border-emerald-900/50 dark:bg-emerald-950/20">
              <h3 className="font-serif text-lg font-bold text-emerald-900 dark:text-emerald-200">
                6. Advantages
              </h3>
              <ul className="mt-3 space-y-2 text-sm text-ink">
                {(report.sections?.advantages || []).map((item, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="rounded-xl border border-rose-200 bg-rose-50/40 p-5 dark:border-rose-900/50 dark:bg-rose-950/20">
              <h3 className="font-serif text-lg font-bold text-rose-900 dark:text-rose-200">
                7. Disadvantages &amp; Trade-offs
              </h3>
              <ul className="mt-3 space-y-2 text-sm text-ink">
                {(report.sections?.disadvantages || []).map((item, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </section>

          {/* Evidence, Applications, Discoveries, Controversies */}
          <div className="grid gap-6 md:grid-cols-2 text-sm">
            {report.sections?.evidenceAndSupport && (
              <section className="space-y-2">
                <h3 className="font-serif text-xl font-bold text-ink">8. Evidence &amp; Support</h3>
                <p className="leading-relaxed text-ink-secondary">{report.sections.evidenceAndSupport}</p>
              </section>
            )}
            {Array.isArray(report.sections?.realWorldApplications) && (
              <section className="space-y-2">
                <h3 className="font-serif text-xl font-bold text-ink">9. Real-World Applications</h3>
                <ul className="list-disc space-y-1.5 pl-5 text-ink-secondary">
                  {report.sections.realWorldApplications.map((a, i) => (
                    <li key={i}>{a}</li>
                  ))}
                </ul>
              </section>
            )}
            {Array.isArray(report.sections?.importantDiscoveries) && (
              <section className="space-y-2">
                <h3 className="font-serif text-xl font-bold text-ink">10. Important Discoveries</h3>
                <ul className="list-disc space-y-1.5 pl-5 text-ink-secondary">
                  {report.sections.importantDiscoveries.map((d, i) => (
                    <li key={i}>{d}</li>
                  ))}
                </ul>
              </section>
            )}
            {Array.isArray(report.sections?.limitationsAndControversies) && (
              <section className="space-y-2">
                <h3 className="font-serif text-xl font-bold text-ink">11. Limitations &amp; Controversies</h3>
                <ul className="list-disc space-y-1.5 pl-5 text-ink-secondary">
                  {report.sections.limitationsAndControversies.map((l, i) => (
                    <li key={i}>{l}</li>
                  ))}
                </ul>
              </section>
            )}
          </div>

          {report.sections?.conclusion && (
            <section className="rounded-xl border border-border bg-paper-subtle p-5">
              <h3 className="font-serif text-xl font-bold text-ink">12. Conclusion</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink">{report.sections.conclusion}</p>
            </section>
          )}

          {Array.isArray(report.sections?.furtherReading) && (
            <section className="space-y-3 border-t border-border pt-6">
              <h3 className="font-serif text-xl font-bold text-ink">Further Reading &amp; Research Directions</h3>
              <div className="grid gap-3 sm:grid-cols-2">
                {report.sections.furtherReading.map((r, i) => (
                  <div key={i} className="rounded-xl border border-border p-4 text-xs">
                    <p className="font-semibold text-ink">{r.topic}</p>
                    <p className="text-accent mt-0.5">{r.suggestedSourceType}</p>
                    <p className="text-ink-secondary mt-1">{r.whyUseful}</p>
                  </div>
                ))}
              </div>
            </section>
          )}
        </article>
      )}
    </div>
  );
}
