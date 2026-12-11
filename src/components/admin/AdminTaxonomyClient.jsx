'use client';

import { useState } from 'react';
import { Trash2, Plus } from 'lucide-react';

export default function AdminTaxonomyClient({ initialCategories = [], initialTags = [] }) {
  const [categories, setCategories] = useState(initialCategories);
  const [tags, setTags] = useState(initialTags);

  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');
  const [isSpecialTopic, setIsSpecialTopic] = useState(false);
  const [tagName, setTagName] = useState('');
  const [msg, setMsg] = useState('');

  const addCategory = async (e) => {
    e.preventDefault();
    setMsg('');
    const res = await fetch('/api/admin/categories', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: catName, description: catDesc, isSpecialTopic }),
    });
    const json = await res.json();
    if (!res.ok) return setMsg(json.error || 'Could not add category');
    setCategories([...categories, { ...json.category, _count: { articles: 0 } }]);
    setCatName('');
    setCatDesc('');
    setIsSpecialTopic(false);
  };

  const deleteCategory = async (id) => {
    setMsg('');
    const res = await fetch(`/api/admin/categories?id=${id}`, { method: 'DELETE' });
    const json = await res.json();
    if (!res.ok) return setMsg(json.error || 'Could not delete category');
    setCategories(categories.filter((c) => c.id !== id));
  };

  const addTag = async (e) => {
    e.preventDefault();
    const res = await fetch('/api/admin/tags', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: tagName }),
    });
    const json = await res.json();
    if (res.ok) {
      setTags([...tags.filter((t) => t.id !== json.tag.id), { ...json.tag, _count: { articles: 0 } }]);
      setTagName('');
    }
  };

  const deleteTag = async (id) => {
    const res = await fetch(`/api/admin/tags?id=${id}`, { method: 'DELETE' });
    if (res.ok) setTags(tags.filter((t) => t.id !== id));
  };

  return (
    <div className="space-y-8 max-w-5xl">
      <header className="border-b border-border pb-5">
        <p className="text-xs font-semibold uppercase tracking-wider text-accent">Taxonomy</p>
        <h1 className="font-serif text-3xl font-bold text-ink">Categories &amp; Tags</h1>
      </header>

      {msg && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900">
          {msg}
        </div>
      )}

      <div className="grid gap-8 lg:grid-cols-12">
        <section className="lg:col-span-7 space-y-4">
          <h2 className="font-serif text-xl font-bold text-ink">Categories ({categories.length})</h2>
          <form onSubmit={addCategory} className="rounded-2xl border border-border bg-paper-elevated p-4 space-y-3 text-xs">
            <input
              required
              value={catName}
              onChange={(e) => setCatName(e.target.value)}
              placeholder="New category name..."
              className="w-full rounded-lg border border-border bg-paper-subtle px-3 py-2 text-ink"
            />
            <input
              required
              value={catDesc}
              onChange={(e) => setCatDesc(e.target.value)}
              placeholder="Concise editorial description..."
              className="w-full rounded-lg border border-border bg-paper-subtle px-3 py-2 text-ink"
            />
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={isSpecialTopic}
                  onChange={(e) => setIsSpecialTopic(e.target.checked)}
                />
                <span>Highlight under Special Topics</span>
              </label>
              <button
                type="submit"
                className="inline-flex items-center gap-1 rounded-lg bg-accent px-3.5 py-1.5 font-semibold text-white"
              >
                <Plus className="h-3.5 w-3.5" /> Add Category
              </button>
            </div>
          </form>

          <div className="divide-y divide-border rounded-2xl border border-border bg-paper-elevated">
            {categories.map((cat) => (
              <div key={cat.id} className="flex items-center justify-between gap-3 p-3.5 text-xs">
                <div>
                  <p className="font-semibold text-ink">
                    {cat.name}{' '}
                    {cat.isSpecialTopic && (
                      <span className="ml-1 rounded bg-accent-soft px-1.5 py-0.5 text-[10px] text-accent">
                        Special
                      </span>
                    )}
                  </p>
                  <p className="text-ink-muted">{cat._count?.articles ?? 0} articles · /{cat.slug}</p>
                </div>
                <button
                  type="button"
                  onClick={() => deleteCategory(cat.id)}
                  className="rounded-lg p-1.5 text-ink-muted hover:text-rose-600"
                  title="Delete category"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </section>

        <section className="lg:col-span-5 space-y-4">
          <h2 className="font-serif text-xl font-bold text-ink">Tags ({tags.length})</h2>
          <form onSubmit={addTag} className="flex gap-2">
            <input
              required
              value={tagName}
              onChange={(e) => setTagName(e.target.value)}
              placeholder="Add tag..."
              className="flex-1 rounded-xl border border-border bg-paper-elevated px-3 py-2 text-xs text-ink"
            />
            <button
              type="submit"
              className="rounded-xl bg-accent px-3.5 py-2 text-xs font-semibold text-white"
            >
              Add
            </button>
          </form>

          <div className="flex flex-wrap gap-2 rounded-2xl border border-border bg-paper-elevated p-4">
            {tags.map((t) => (
              <span
                key={t.id}
                className="inline-flex items-center gap-1.5 rounded-full border border-border bg-paper-subtle px-3 py-1 text-xs text-ink"
              >
                #{t.name}
                <button
                  type="button"
                  onClick={() => deleteTag(t.id)}
                  className="text-ink-muted hover:text-rose-600"
                  aria-label={`Delete ${t.name}`}
                >
                  ×
                </button>
              </span>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
