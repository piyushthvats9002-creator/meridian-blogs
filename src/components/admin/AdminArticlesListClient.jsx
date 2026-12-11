'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { PenSquare, Trash2, Eye, Globe, Archive } from 'lucide-react';

export default function AdminArticlesListClient({ initialArticles = [] }) {
  const router = useRouter();
  const [articles, setArticles] = useState(initialArticles);
  const [filter, setFilter] = useState('ALL');

  const visible = filter === 'ALL' ? articles : articles.filter((a) => a.status === filter);

  const updateStatus = async (id, nextStatus) => {
    const res = await fetch(`/api/admin/articles/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: nextStatus }),
    });
    if (res.ok) {
      setArticles((prev) => prev.map((a) => (a.id === id ? { ...a, status: nextStatus } : a)));
      router.refresh();
    }
  };

  const handleDelete = async (id, title) => {
    if (!window.confirm(`Delete "${title}" permanently?`)) return;
    const res = await fetch(`/api/admin/articles/${id}`, { method: 'DELETE' });
    if (res.ok) {
      setArticles((prev) => prev.filter((a) => a.id !== id));
      router.refresh();
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-accent">Content Management</p>
          <h1 className="font-serif text-3xl font-bold text-ink">Manage Articles ({articles.length})</h1>
        </div>
        <Link
          href="/admin/articles/new"
          className="inline-flex items-center gap-1.5 rounded-xl bg-accent px-4 py-2 text-xs font-semibold text-white"
        >
          <PenSquare className="h-4 w-4" /> Write New Article
        </Link>
      </div>

      <div className="flex flex-wrap gap-2 text-xs">
        {['ALL', 'PUBLISHED', 'DRAFT', 'SCHEDULED', 'UNPUBLISHED'].map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setFilter(tab)}
            className={`rounded-full border px-3.5 py-1.5 font-semibold ${
              filter === tab
                ? 'border-accent bg-accent text-white'
                : 'border-border bg-paper-elevated text-ink-secondary'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      <div className="overflow-x-auto rounded-2xl border border-border bg-paper-elevated">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border bg-paper-subtle text-xs uppercase text-ink-muted">
            <tr>
              <th className="px-4 py-3">Title</th>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Views</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {visible.map((article) => (
              <tr key={article.id} className="hover:bg-paper-subtle/60">
                <td className="px-4 py-3.5">
                  <div className="font-semibold text-ink">{article.title}</div>
                  <div className="text-xs text-ink-muted flex items-center gap-2">
                    <span>/{article.slug}</span>
                    {article.isSample && (
                      <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800 dark:bg-amber-950/50 dark:text-amber-300">
                        Sample
                      </span>
                    )}
                    {article.isFeatured && (
                      <span className="rounded bg-accent-soft px-1.5 py-0.5 text-[10px] font-semibold text-accent">
                        Featured
                      </span>
                    )}
                  </div>
                </td>
                <td className="px-4 py-3.5 text-xs text-ink-secondary">{article.category?.name}</td>
                <td className="px-4 py-3.5">
                  <span className="rounded-full border border-border px-2.5 py-0.5 text-[11px] font-semibold text-ink">
                    {article.status}
                  </span>
                </td>
                <td className="px-4 py-3.5 text-xs text-ink-secondary">
                  {(article.metrics?.views || 0).toLocaleString()}
                </td>
                <td className="px-4 py-3.5 text-right">
                  <div className="inline-flex items-center gap-1.5">
                    {article.status === 'PUBLISHED' ? (
                      <>
                        <Link
                          href={`/blog/${article.slug}`}
                          target="_blank"
                          title="View live"
                          className="rounded-lg p-1.5 text-ink-muted hover:bg-paper-subtle hover:text-ink"
                        >
                          <Eye className="h-4 w-4" />
                        </Link>
                        <button
                          type="button"
                          onClick={() => updateStatus(article.id, 'UNPUBLISHED')}
                          title="Unpublish"
                          className="rounded-lg p-1.5 text-ink-muted hover:bg-paper-subtle hover:text-amber-600"
                        >
                          <Archive className="h-4 w-4" />
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => updateStatus(article.id, 'PUBLISHED')}
                        title="Publish now"
                        className="rounded-lg p-1.5 text-ink-muted hover:bg-paper-subtle hover:text-emerald-600"
                      >
                        <Globe className="h-4 w-4" />
                      </button>
                    )}
                    <Link
                      href={`/admin/articles/${article.id}/edit`}
                      className="rounded-lg border border-border px-2.5 py-1 text-xs font-medium text-ink hover:border-accent"
                    >
                      Edit
                    </Link>
                    <button
                      type="button"
                      onClick={() => handleDelete(article.id, article.title)}
                      title="Delete"
                      className="rounded-lg p-1.5 text-ink-muted hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
