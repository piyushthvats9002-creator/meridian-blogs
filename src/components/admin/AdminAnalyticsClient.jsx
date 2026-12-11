'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';
import {
  FileText,
  Eye,
  Users,
  Mail,
  Sparkles,
  Flag,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  PenSquare,
} from 'lucide-react';

export default function AdminAnalyticsClient() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [clearing, setClearing] = useState(false);
  const [notice, setNotice] = useState('');

  const loadAnalytics = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/analytics');
      if (res.ok) setData(await res.json());
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAnalytics();
  }, []);

  const handleClearSampleData = async () => {
    if (!window.confirm('Remove all sample demo articles, comments, metrics, and logs?')) return;
    setClearing(true);
    try {
      const res = await fetch('/api/admin/sample-data', { method: 'DELETE' });
      const json = await res.json();
      if (res.ok) {
        setNotice(`Cleared ${json.removed.articles} sample articles and associated demo records.`);
        await loadAnalytics();
      }
    } finally {
      setClearing(false);
    }
  };

  if (loading || !data) {
    return (
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-28 animate-pulse rounded-2xl bg-paper-subtle" />
          ))}
        </div>
        <div className="h-80 animate-pulse rounded-2xl bg-paper-subtle" />
      </div>
    );
  }

  const { overview, topArticles, trendingCategories, aiUsage, services, includesSampleData } = data;

  const kpis = [
    { label: 'Published Articles', value: overview.publishedCount, sub: `${overview.draftCount} drafts · ${overview.scheduledCount} scheduled`, icon: FileText },
    { label: 'Total Article Views', value: overview.totalViews.toLocaleString(), sub: `${overview.uniqueViews.toLocaleString()} deduplicated unique`, icon: Eye },
    { label: 'Registered Users', value: overview.usersCount, sub: `${overview.subscribersCount} verified email subscribers`, icon: Users },
    { label: 'AI Requests', value: overview.aiTotalRequests, sub: `${overview.aiCacheHitRate}% served from cache`, icon: Sparkles },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-accent">Editorial Intelligence</p>
          <h1 className="font-serif text-3xl font-bold text-ink">Dashboard Overview</h1>
        </div>
        <div className="flex flex-wrap gap-2.5">
          {includesSampleData && (
            <button
              type="button"
              onClick={handleClearSampleData}
              disabled={clearing}
              className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-900 hover:bg-amber-100 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200"
            >
              <Trash2 className="h-3.5 w-3.5" />
              {clearing ? 'Clearing...' : 'Clear Sample Data'}
            </button>
          )}
          <Link
            href="/admin/articles/new"
            className="inline-flex items-center gap-1.5 rounded-xl bg-accent px-4 py-2 text-xs font-semibold text-white hover:opacity-90"
          >
            <PenSquare className="h-4 w-4" /> Write New Article
          </Link>
        </div>
      </div>

      {includesSampleData && (
        <div className="flex items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50/70 p-4 text-xs text-amber-950 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-200">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            <strong>Sample Data Active:</strong> Charts and totals currently include seeded demonstration
            articles ({overview.sampleArticlesCount} sample posts). They are never presented as genuine
            traffic—click <strong>Clear Sample Data</strong> when you are ready to launch with your own essays.
          </span>
        </div>
      )}

      {notice && (
        <div className="rounded-xl border border-emerald-300 bg-emerald-50 p-3.5 text-xs text-emerald-900">
          {notice}
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpis.map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.label} className="rounded-2xl border border-border bg-paper-elevated p-5 shadow-sm">
              <div className="flex items-center justify-between text-xs text-ink-muted">
                <span>{item.label}</span>
                <Icon className="h-4 w-4 text-accent" />
              </div>
              <p className="mt-2 font-serif text-3xl font-bold text-ink">{item.value}</p>
              <p className="mt-1 text-xs text-ink-secondary">{item.sub}</p>
            </div>
          );
        })}
      </div>

      {/* Charts */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-border bg-paper-elevated p-6">
          <h2 className="font-serif text-lg font-bold text-ink mb-4">Most Popular Articles (Views)</h2>
          {topArticles.length === 0 ? (
            <p className="text-xs text-ink-muted py-12 text-center">No published articles yet.</p>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={topArticles} layout="vertical" margin={{ left: 10, right: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                  <XAxis type="number" tick={{ fontSize: 11 }} />
                  <YAxis type="category" dataKey="title" width={145} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="views" fill="#1d4ed8" radius={[0, 6, 6, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-border bg-paper-elevated p-6">
          <h2 className="font-serif text-lg font-bold text-ink mb-4">Trending Categories (Total Views)</h2>
          {trendingCategories.length === 0 ? (
            <p className="text-xs text-ink-muted py-12 text-center">No category metrics yet.</p>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={trendingCategories} margin={{ left: 0, right: 16 }}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="views" fill="#0d9488" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* AI Usage & Integration Health */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-border bg-paper-elevated p-6 space-y-4">
          <h2 className="font-serif text-lg font-bold text-ink">AI Feature Usage</h2>
          {aiUsage.length === 0 ? (
            <p className="text-xs text-ink-muted">No AI calls logged yet.</p>
          ) : (
            <div className="space-y-3">
              {aiUsage.map((row) => (
                <div
                  key={row.feature}
                  className="flex items-center justify-between rounded-xl border border-border bg-paper-subtle px-4 py-3 text-xs"
                >
                  <span className="font-semibold text-ink">{row.feature.replace(/_/g, ' ')}</span>
                  <div className="flex items-center gap-4 text-ink-secondary">
                    <span>{row.requests} requests</span>
                    <span>{row.tokens.toLocaleString()} tokens</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-border bg-paper-elevated p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-lg font-bold text-ink">External Service Readiness</h2>
            {overview.openReportsCount > 0 && (
              <Link
                href="/admin/reports"
                className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-semibold text-rose-700 dark:bg-rose-950/40 dark:text-rose-300"
              >
                <Flag className="h-3 w-3" /> {overview.openReportsCount} Open Reports
              </Link>
            )}
          </div>
          <div className="grid gap-2.5 sm:grid-cols-2 text-xs">
            {[
              ['PostgreSQL Database', services.databaseConfigured],
              ['Better Auth Secret', services.authConfigured],
              [`AI Gateway (${services.aiPrimaryProvider})`, services.aiConfigured],
              ['AI Fallback Provider', services.aiFallbackConfigured],
              [`Email (${services.emailProvider})`, services.emailLiveConfigured],
              ['Cloudinary Media', services.cloudinaryConfigured],
              ['Upstash Redis', services.redisConfigured],
            ].map(([label, ready]) => (
              <div
                key={label}
                className="flex items-center justify-between rounded-xl border border-border bg-paper-subtle px-3.5 py-2.5"
              >
                <span className="font-medium text-ink">{label}</span>
                <span
                  className={`inline-flex items-center gap-1 font-semibold ${
                    ready ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'
                  }`}
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {ready ? 'Configured' : 'Fallback / Unset'}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
