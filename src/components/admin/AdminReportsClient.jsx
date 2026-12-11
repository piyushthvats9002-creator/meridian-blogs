'use client';

import { useState } from 'react';
import Link from 'next/link';

export default function AdminReportsClient({ initialReports = [] }) {
  const [reports, setReports] = useState(initialReports);

  const updateReport = async (id, status) => {
    const res = await fetch('/api/admin/reports', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, status }),
    });
    if (res.ok) {
      setReports((prev) => prev.map((r) => (r.id === id ? { ...r, status } : r)));
    }
  };

  return (
    <div className="space-y-6 max-w-5xl">
      <header className="border-b border-border pb-5">
        <p className="text-xs font-semibold uppercase tracking-wider text-accent">Fact-Check Queue</p>
        <h1 className="font-serif text-3xl font-bold text-ink">
          Reader Correction Reports ({reports.length})
        </h1>
      </header>

      {reports.length === 0 ? (
        <div className="rounded-2xl border border-border bg-paper-elevated p-10 text-center text-sm text-ink-muted">
          No correction reports submitted yet.
        </div>
      ) : (
        <div className="space-y-4">
          {reports.map((report) => (
            <div
              key={report.id}
              className="rounded-2xl border border-border bg-paper-elevated p-5 space-y-3 text-sm"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Link
                  href={`/admin/articles/${report.article.id}/edit`}
                  className="font-serif text-lg font-bold text-ink hover:text-accent"
                >
                  {report.article.title}
                </Link>
                <span className="rounded-full border border-border px-2.5 py-0.5 text-xs font-semibold">
                  {report.status}
                </span>
              </div>
              {report.excerpt && (
                <blockquote className="border-l-2 border-accent pl-3 text-xs italic text-ink-muted">
                  &ldquo;{report.excerpt}&rdquo;
                </blockquote>
              )}
              <p className="text-xs leading-relaxed text-ink-secondary">{report.details}</p>
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3 text-xs">
                <span className="text-ink-muted">
                  Reported by {report.user?.name || report.reporterEmail || 'Anonymous Reader'}
                </span>
                <div className="flex gap-1.5">
                  {['REVIEWED', 'RESOLVED', 'DISMISSED'].map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => updateReport(report.id, st)}
                      className="rounded-lg border border-border px-2.5 py-1 font-medium text-ink hover:border-accent"
                    >
                      Mark {st}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
