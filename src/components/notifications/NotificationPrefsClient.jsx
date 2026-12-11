'use client';

import { useState } from 'react';
import { Bell, CheckCircle2, AlertCircle } from 'lucide-react';

export default function NotificationPrefsClient({
  categories = [],
  initialPref = null,
  userEmail = '',
}) {
  const [email, setEmail] = useState(initialPref?.email || userEmail || '');
  const [frequency, setFrequency] = useState(initialPref?.frequency || 'WEEKLY');
  const [notifyNewPosts, setNotifyNewPosts] = useState(initialPref?.notifyNewPosts ?? true);
  const [notifySpecialTopics, setNotifySpecialTopics] = useState(initialPref?.notifySpecialTopics ?? true);
  const [notifyWeeklyTrend, setNotifyWeeklyTrend] = useState(initialPref?.notifyWeeklyTrend ?? true);
  const [notifyFeatured, setNotifyFeatured] = useState(initialPref?.notifyFeatured ?? true);
  const [followedCategories, setFollowedCategories] = useState(initialPref?.followedCategories || []);

  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState({ type: '', message: '' });

  const toggleCategory = (slug) => {
    setFollowedCategories((prev) =>
      prev.includes(slug) ? prev.filter((s) => s !== slug) : [...prev, slug]
    );
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setStatus({ type: '', message: '' });
    try {
      const res = await fetch('/api/notifications/preferences', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email,
          frequency,
          notifyNewPosts,
          notifySpecialTopics,
          notifyWeeklyTrend,
          notifyFeatured,
          followedCategories,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Could not save preferences');
      setStatus({ type: 'success', message: json.message });
    } catch (err) {
      setStatus({ type: 'error', message: err.message });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={handleSave}
      className="rounded-2xl border border-border bg-paper-elevated p-6 sm:p-8 shadow-sm space-y-6"
    >
      <div>
        <label htmlFor="notif-email" className="block text-xs font-semibold uppercase tracking-wider text-ink-muted mb-1.5">
          Subscriber Email Address
        </label>
        <input
          id="notif-email"
          type="email"
          required
          disabled={Boolean(userEmail)}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          className="w-full max-w-md rounded-xl border border-border bg-paper-subtle px-4 py-2.5 text-sm text-ink disabled:opacity-70 focus:border-accent focus:outline-none"
        />
        {initialPref && (
          <p className="mt-1.5 text-xs text-ink-muted">
            Verification status:{' '}
            <strong className={initialPref.isVerified ? 'text-emerald-600' : 'text-amber-600'}>
              {initialPref.isVerified ? 'Verified' : 'Pending email verification'}
            </strong>
          </p>
        )}
      </div>

      {/* Frequency Selector */}
      <div className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">Delivery Frequency</p>
        <div className="grid gap-2.5 sm:grid-cols-4">
          {[
            ['INSTANT', 'Instant Alerts', 'When new matching essays publish'],
            ['DAILY', 'Daily Summary', 'At most once per day'],
            ['WEEKLY', 'Weekly Digest', 'Curated Sunday roundup'],
            ['PAUSED', 'Paused', 'No emails until resumed'],
          ].map(([val, label, desc]) => (
            <button
              key={val}
              type="button"
              onClick={() => setFrequency(val)}
              className={`rounded-xl border p-3.5 text-left transition-colors ${
                frequency === val
                  ? 'border-accent bg-accent-soft'
                  : 'border-border bg-paper-subtle hover:border-ink-muted'
              }`}
            >
              <p className="text-sm font-semibold text-ink">{label}</p>
              <p className="mt-0.5 text-[11px] text-ink-secondary">{desc}</p>
            </button>
          ))}
        </div>
      </div>

      {/* Notification Types */}
      <div className="space-y-2.5">
        <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">What You Receive</p>
        {[
          [notifyNewPosts, setNotifyNewPosts, 'New blog publications in your chosen subjects'],
          [notifySpecialTopics, setNotifySpecialTopics, 'Special Topic deep dives and curated series'],
          [notifyWeeklyTrend, setNotifyWeeklyTrend, 'Weekly trending & most-discussed articles'],
          [notifyFeatured, setNotifyFeatured, 'Important featured & editor-pick essays'],
        ].map(([checked, setter, label]) => (
          <label key={label} className="flex items-center gap-3 text-sm text-ink cursor-pointer">
            <input
              type="checkbox"
              checked={checked}
              onChange={(e) => setter(e.target.checked)}
              className="h-4 w-4 rounded border-border text-accent focus:ring-accent"
            />
            <span>{label}</span>
          </label>
        ))}
      </div>

      {/* Categories */}
      <div className="space-y-2.5">
        <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
          Follow Specific Categories (leave empty for all subjects)
        </p>
        <div className="flex flex-wrap gap-2">
          {categories.map((cat) => {
            const selected = followedCategories.includes(cat.slug);
            return (
              <button
                key={cat.slug}
                type="button"
                onClick={() => toggleCategory(cat.slug)}
                className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
                  selected
                    ? 'border-accent bg-accent text-white'
                    : 'border-border bg-paper-subtle text-ink-secondary hover:text-ink'
                }`}
              >
                {cat.name}
              </button>
            );
          })}
        </div>
      </div>

      {status.message && (
        <div
          className={`flex items-center gap-2 rounded-xl p-3.5 text-xs font-medium ${
            status.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200'
              : 'bg-rose-50 text-rose-800 dark:bg-rose-950/40 dark:text-rose-200'
          }`}
        >
          {status.type === 'success' ? <CheckCircle2 className="h-4 w-4" /> : <AlertCircle className="h-4 w-4" />}
          <span>{status.message}</span>
        </div>
      )}

      <div className="flex items-center justify-between border-t border-border pt-5">
        <p className="text-xs text-ink-muted">
          Zero spam guarantee: duplicate deliveries are blocked automatically and every email includes one-click unsubscribe.
        </p>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-xl bg-accent px-5 py-2.5 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50"
        >
          <Bell className="h-4 w-4" />
          {saving ? 'Saving...' : 'Save Preferences'}
        </button>
      </div>
    </form>
  );
}
