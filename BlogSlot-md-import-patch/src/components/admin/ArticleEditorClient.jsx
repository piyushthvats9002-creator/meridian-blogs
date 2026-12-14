'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Underline from '@tiptap/extension-underline';
import Highlight from '@tiptap/extension-highlight';
import TiptapLink from '@tiptap/extension-link';
import TiptapImage from '@tiptap/extension-image';
import Table from '@tiptap/extension-table';
import TableRow from '@tiptap/extension-table-row';
import TableCell from '@tiptap/extension-table-cell';
import TableHeader from '@tiptap/extension-table-header';
import Placeholder from '@tiptap/extension-placeholder';
import {
  Bold,
  Italic,
  Underline as UnderlineIcon,
  Highlighter,
  Heading2,
  Heading3,
  List,
  ListOrdered,
  Quote,
  Code,
  Link2,
  ImagePlus,
  Table as TableIcon,
  Save,
  Eye,
  Upload,
  Plus,
  Trash2,
  FileText,
} from 'lucide-react';
import { CalloutBox, CALLOUT_OPTIONS } from '@/components/admin/CalloutExtension';
import { slugify } from '@/lib/reading-time';
import { markdownToHtml } from '@/lib/markdown';

const DEFAULT_DOC = {
  type: 'doc',
  content: [
    {
      type: 'paragraph',
      content: [{ type: 'text', text: '' }],
    },
  ],
};

export default function ArticleEditorClient({
  mode = 'create',
  initialArticle = null,
  categories = [],
  tags = [],
}) {
  const router = useRouter();

  const [title, setTitle] = useState(initialArticle?.title || '');
  const [subtitle, setSubtitle] = useState(initialArticle?.subtitle || '');
  const [slug, setSlug] = useState(initialArticle?.slug || '');
  const [excerpt, setExcerpt] = useState(initialArticle?.excerpt || '');
  const [categoryId, setCategoryId] = useState(initialArticle?.categoryId || categories[0]?.id || '');
  const [selectedTags, setSelectedTags] = useState(
    (initialArticle?.tags || []).map((t) => t.tagId || t.tag?.id).filter(Boolean)
  );
  const [coverImageUrl, setCoverImageUrl] = useState(initialArticle?.coverImageUrl || '');
  const [coverImageAlt, setCoverImageAlt] = useState(initialArticle?.coverImageAlt || '');
  const [coverCaption, setCoverCaption] = useState(initialArticle?.coverCaption || '');
  const [status, setStatus] = useState(initialArticle?.status || 'DRAFT');
  const [scheduledFor, setScheduledFor] = useState(
    initialArticle?.scheduledFor ? new Date(initialArticle.scheduledFor).toISOString().slice(0, 16) : ''
  );
  const [isFeatured, setIsFeatured] = useState(Boolean(initialArticle?.isFeatured));
  const [isEditorsPick, setIsEditorsPick] = useState(Boolean(initialArticle?.isEditorsPick));
  const [language, setLanguage] = useState(initialArticle?.language || 'en');
  const [seoTitle, setSeoTitle] = useState(initialArticle?.seoTitle || '');
  const [seoDescription, setSeoDescription] = useState(initialArticle?.seoDescription || '');

  const [references, setReferences] = useState(
    Array.isArray(initialArticle?.referencesJson) ? initialArticle.referencesJson : []
  );
  const [glossary, setGlossary] = useState(
    Array.isArray(initialArticle?.glossaryJson) ? initialArticle.glossaryJson : []
  );
  const [timeline, setTimeline] = useState(
    Array.isArray(initialArticle?.timelineJson) ? initialArticle.timelineJson : []
  );

  const [calloutChoice, setCalloutChoice] = useState('highlighted_fact');
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit,
      Underline,
      Highlight,
      TiptapLink.configure({ openOnClick: false }),
      TiptapImage,
      Table.configure({ resizable: false }),
      TableRow,
      TableHeader,
      TableCell,
      CalloutBox,
      Placeholder.configure({
        placeholder: 'Write your essay here. Use the toolbar above for headings, underlined key facts, highlights, tables, code blocks, and editorial callout boxes...',
      }),
    ],
    content: initialArticle?.contentJson || DEFAULT_DOC,
    editorProps: {
      attributes: {
        class:
          'min-h-[380px] p-5 focus:outline-none prose prose-slate dark:prose-invert max-w-none',
      },
    },
  });

  const uploadToCloudinary = async (file) => {
    setUploading(true);
    setFeedback({ type: '', message: '' });
    try {
      const signRes = await fetch('/api/admin/media/sign', { method: 'POST' });
      const signData = await signRes.json();
      if (!signRes.ok || !signData.configured) {
        throw new Error(signData.error || 'Cloudinary not configured');
      }

      const formData = new FormData();
      formData.append('file', file);
      formData.append('api_key', signData.apiKey);
      formData.append('timestamp', String(signData.timestamp));
      formData.append('signature', signData.signature);
      formData.append('folder', signData.folder);

      const uploadRes = await fetch(signData.uploadUrl, { method: 'POST', body: formData });
      const uploadJson = await uploadRes.json();
      if (!uploadRes.ok || !uploadJson.secure_url) {
        throw new Error(uploadJson.error?.message || 'Image upload failed');
      }
      return uploadJson.secure_url;
    } catch (err) {
      setFeedback({ type: 'error', message: err.message });
      return null;
    } finally {
      setUploading(false);
    }
  };

  const handleCoverFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = await uploadToCloudinary(file);
    if (url) setCoverImageUrl(url);
  };

  const handleImportMarkdown = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const raw = await file.text();
      const { html, title: mdTitle, subtitle: mdSubtitle, excerpt: mdExcerpt } = markdownToHtml(raw);
      editor?.commands.setContent(html);
      if (!title.trim() && mdTitle) {
        setTitle(mdTitle);
        if (mode === 'create' && !slug.trim()) setSlug(slugify(mdTitle));
      }
      if (!subtitle.trim() && mdSubtitle) setSubtitle(mdSubtitle);
      if (!excerpt.trim() && mdExcerpt) setExcerpt(mdExcerpt);
      setFeedback({ type: 'success', message: `Imported "${file.name}" into the editor.` });
    } catch (err) {
      setFeedback({ type: 'error', message: err.message || 'Could not import Markdown file' });
    }
  };

  const handleInsertInlineImage = async () => {
    const url = window.prompt('Enter image HTTPS URL (or upload via Cloudinary Cover button first):');
    if (!url) return;
    const alt = window.prompt('Enter descriptive alt text (required for accessibility & SEO):', '');
    if (!alt) return;
    editor?.chain().focus().setImage({ src: url.trim(), alt: alt.trim() }).run();
  };

  const handleInsertLink = () => {
    const url = window.prompt('Enter destination HTTPS URL:');
    if (!url) return;
    editor?.chain().focus().extendMarkRange('link').setLink({ href: url.trim() }).run();
  };

  const handleInsertCallout = () => {
    const opt = CALLOUT_OPTIONS.find((o) => o.variant === calloutChoice);
    const boxTitle = window.prompt('Callout title:', opt?.label || 'Important Fact');
    if (boxTitle === null) return;
    editor?.chain().focus().insertCalloutBox({ variant: calloutChoice, title: boxTitle }).run();
  };

  const toggleTag = (tagId) => {
    setSelectedTags((prev) =>
      prev.includes(tagId) ? prev.filter((id) => id !== tagId) : [...prev, tagId]
    );
  };

  const handleSave = async (overrideStatus) => {
    if (!editor) return;
    setSaving(true);
    setFeedback({ type: '', message: '' });

    const finalStatus = overrideStatus || status;
    const payload = {
      title,
      subtitle: subtitle || null,
      slug: slug || slugify(title),
      excerpt,
      contentJson: editor.getJSON(),
      coverImageUrl: coverImageUrl || null,
      coverImageAlt: coverImageAlt || null,
      coverCaption: coverCaption || null,
      categoryId,
      tagIds: selectedTags,
      status: finalStatus,
      scheduledFor:
        finalStatus === 'SCHEDULED' && scheduledFor ? new Date(scheduledFor).toISOString() : null,
      isFeatured,
      isEditorsPick,
      language,
      seoTitle: seoTitle || null,
      seoDescription: seoDescription || null,
      referencesJson: references.filter((r) => r.title && r.url),
      glossaryJson: glossary.filter((g) => g.term && g.definition),
      timelineJson: timeline.filter((t) => t.year && t.title && t.description),
    };

    try {
      const endpoint =
        mode === 'edit' && initialArticle
          ? `/api/admin/articles/${initialArticle.id}`
          : '/api/admin/articles';
      const method = mode === 'edit' ? 'PATCH' : 'POST';

      const res = await fetch(endpoint, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Could not save article');

      setStatus(finalStatus);
      setFeedback({ type: 'success', message: `Article saved (${finalStatus}).` });

      if (mode === 'create' && json.article?.id) {
        router.push(`/admin/articles/${json.article.id}/edit`);
      } else {
        router.refresh();
      }
    } catch (err) {
      setFeedback({ type: 'error', message: err.message });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-6xl">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-accent">Human Authoring Studio</p>
          <h1 className="font-serif text-3xl font-bold text-ink">
            {mode === 'edit' ? 'Edit Article' : 'Write New Article'}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-border bg-paper-elevated px-3.5 py-2 text-xs font-semibold text-ink hover:bg-paper-subtle">
            <FileText className="h-3.5 w-3.5 text-accent" /> Import .md
            <input
              type="file"
              accept=".md,.markdown,.txt,text/markdown,text/plain"
              onChange={handleImportMarkdown}
              className="hidden"
            />
          </label>
          {initialArticle?.previewToken && (
            <Link
              href={`/blog/preview/${initialArticle.previewToken}`}
              target="_blank"
              className="inline-flex items-center gap-1.5 rounded-xl border border-border px-3.5 py-2 text-xs font-semibold text-ink hover:bg-paper-subtle"
            >
              <Eye className="h-3.5 w-3.5" /> Preview Draft
            </Link>
          )}
          <button
            type="button"
            disabled={saving}
            onClick={() => handleSave('DRAFT')}
            className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-paper-elevated px-4 py-2 text-xs font-semibold text-ink hover:bg-paper-subtle"
          >
            <Save className="h-3.5 w-3.5" /> Save Draft
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => handleSave('PUBLISHED')}
            className="inline-flex items-center gap-1.5 rounded-xl bg-accent px-4 py-2 text-xs font-semibold text-white hover:opacity-90"
          >
            {saving ? 'Saving...' : 'Publish Now'}
          </button>
        </div>
      </div>

      {feedback.message && (
        <div
          className={`rounded-xl border p-3.5 text-xs font-medium ${
            feedback.type === 'success'
              ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
              : 'border-rose-300 bg-rose-50 text-rose-900'
          }`}
        >
          {feedback.message}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Main Writing Column */}
        <div className="lg:col-span-8 space-y-5">
          <div className="rounded-2xl border border-border bg-paper-elevated p-5 space-y-4">
            <input
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (mode === 'create') setSlug(slugify(e.target.value));
              }}
              placeholder="Article headline..."
              className="w-full bg-transparent font-serif text-2xl sm:text-3xl font-bold text-ink placeholder:text-ink-muted focus:outline-none"
            />
            <input
              type="text"
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              placeholder="Optional subtitle clarifying the thesis..."
              className="w-full bg-transparent font-serif text-base text-ink-secondary placeholder:text-ink-muted focus:outline-none"
            />
            <textarea
              rows={2}
              value={excerpt}
              onChange={(e) => setExcerpt(e.target.value)}
              placeholder="Short editorial excerpt (20-500 chars) shown on cards & meta description..."
              className="w-full rounded-xl border border-border bg-paper-subtle p-3 text-xs text-ink focus:border-accent focus:outline-none"
            />
          </div>

          {/* Tiptap Rich Text Editor */}
          <div className="overflow-hidden rounded-2xl border border-border bg-paper-elevated">
            <div className="flex flex-wrap items-center gap-1 border-b border-border bg-paper-subtle p-2.5 text-xs">
              {[
                { label: 'H2', icon: Heading2, fn: () => editor?.chain().focus().toggleHeading({ level: 2 }).run() },
                { label: 'H3', icon: Heading3, fn: () => editor?.chain().focus().toggleHeading({ level: 3 }).run() },
                { label: 'Bold', icon: Bold, fn: () => editor?.chain().focus().toggleBold().run() },
                { label: 'Italic', icon: Italic, fn: () => editor?.chain().focus().toggleItalic().run() },
                { label: 'Underline Fact', icon: UnderlineIcon, fn: () => editor?.chain().focus().toggleUnderline().run() },
                { label: 'Highlight', icon: Highlighter, fn: () => editor?.chain().focus().toggleHighlight().run() },
                { label: 'Bullet List', icon: List, fn: () => editor?.chain().focus().toggleBulletList().run() },
                { label: 'Ordered List', icon: ListOrdered, fn: () => editor?.chain().focus().toggleOrderedList().run() },
                { label: 'Quote', icon: Quote, fn: () => editor?.chain().focus().toggleBlockquote().run() },
                { label: 'Code Block', icon: Code, fn: () => editor?.chain().focus().toggleCodeBlock().run() },
                { label: 'Link', icon: Link2, fn: handleInsertLink },
                { label: 'Image', icon: ImagePlus, fn: handleInsertInlineImage },
                {
                  label: 'Table',
                  icon: TableIcon,
                  fn: () => editor?.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run(),
                },
              ].map((btn) => {
                const Icon = btn.icon;
                return (
                  <button
                    key={btn.label}
                    type="button"
                    title={btn.label}
                    onClick={btn.fn}
                    className="rounded-lg p-1.5 text-ink-secondary hover:bg-paper-elevated hover:text-ink"
                  >
                    <Icon className="h-4 w-4" />
                  </button>
                );
              })}

              <div className="ml-auto flex items-center gap-1.5">
                <select
                  value={calloutChoice}
                  onChange={(e) => setCalloutChoice(e.target.value)}
                  className="rounded-lg border border-border bg-paper-elevated px-2 py-1 text-xs text-ink"
                >
                  {CALLOUT_OPTIONS.map((o) => (
                    <option key={o.variant} value={o.variant}>
                      {o.label}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={handleInsertCallout}
                  className="rounded-lg bg-accent px-2.5 py-1 text-xs font-semibold text-white"
                >
                  + Box
                </button>
              </div>
            </div>

            <EditorContent editor={editor} />
          </div>

          {/* Structured References, Glossary & Timeline Builders */}
          <div className="rounded-2xl border border-border bg-paper-elevated p-5 space-y-6 text-xs">
            {/* References */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-sm text-ink">References &amp; External Sources</h3>
                <button
                  type="button"
                  onClick={() => setReferences([...references, { title: '', url: '', publisher: '', year: '' }])}
                  className="inline-flex items-center gap-1 text-accent font-semibold"
                >
                  <Plus className="h-3.5 w-3.5" /> Add Reference
                </button>
              </div>
              {references.map((ref, idx) => (
                <div key={idx} className="grid gap-2 sm:grid-cols-12">
                  <input
                    value={ref.title}
                    onChange={(e) => {
                      const next = [...references];
                      next[idx] = { ...next[idx], title: e.target.value };
                      setReferences(next);
                    }}
                    placeholder="Source title"
                    className="sm:col-span-5 rounded-lg border border-border bg-paper-subtle px-2.5 py-1.5"
                  />
                  <input
                    value={ref.url}
                    onChange={(e) => {
                      const next = [...references];
                      next[idx] = { ...next[idx], url: e.target.value };
                      setReferences(next);
                    }}
                    placeholder="https://..."
                    className="sm:col-span-5 rounded-lg border border-border bg-paper-subtle px-2.5 py-1.5"
                  />
                  <button
                    type="button"
                    onClick={() => setReferences(references.filter((_, i) => i !== idx))}
                    className="sm:col-span-2 inline-flex items-center justify-center rounded-lg border border-border text-rose-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>

            {/* Glossary */}
            <div className="space-y-2.5 border-t border-border pt-4">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-sm text-ink">Glossary Terms</h3>
                <button
                  type="button"
                  onClick={() => setGlossary([...glossary, { term: '', definition: '' }])}
                  className="inline-flex items-center gap-1 text-accent font-semibold"
                >
                  <Plus className="h-3.5 w-3.5" /> Add Term
                </button>
              </div>
              {glossary.map((g, idx) => (
                <div key={idx} className="grid gap-2 sm:grid-cols-12">
                  <input
                    value={g.term}
                    onChange={(e) => {
                      const next = [...glossary];
                      next[idx] = { ...next[idx], term: e.target.value };
                      setGlossary(next);
                    }}
                    placeholder="Term"
                    className="sm:col-span-4 rounded-lg border border-border bg-paper-subtle px-2.5 py-1.5"
                  />
                  <input
                    value={g.definition}
                    onChange={(e) => {
                      const next = [...glossary];
                      next[idx] = { ...next[idx], definition: e.target.value };
                      setGlossary(next);
                    }}
                    placeholder="Clear definition..."
                    className="sm:col-span-6 rounded-lg border border-border bg-paper-subtle px-2.5 py-1.5"
                  />
                  <button
                    type="button"
                    onClick={() => setGlossary(glossary.filter((_, i) => i !== idx))}
                    className="sm:col-span-2 inline-flex items-center justify-center rounded-lg border border-border text-rose-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>

            {/* Historical Timeline */}
            <div className="space-y-2.5 border-t border-border pt-4">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-sm text-ink">Interactive Timeline Events</h3>
                <button
                  type="button"
                  onClick={() => setTimeline([...timeline, { year: '', title: '', description: '' }])}
                  className="inline-flex items-center gap-1 text-accent font-semibold"
                >
                  <Plus className="h-3.5 w-3.5" /> Add Event
                </button>
              </div>
              {timeline.map((ev, idx) => (
                <div key={idx} className="grid gap-2 sm:grid-cols-12">
                  <input
                    value={ev.year}
                    onChange={(e) => {
                      const next = [...timeline];
                      next[idx] = { ...next[idx], year: e.target.value };
                      setTimeline(next);
                    }}
                    placeholder="Year"
                    className="sm:col-span-2 rounded-lg border border-border bg-paper-subtle px-2.5 py-1.5"
                  />
                  <input
                    value={ev.title}
                    onChange={(e) => {
                      const next = [...timeline];
                      next[idx] = { ...next[idx], title: e.target.value };
                      setTimeline(next);
                    }}
                    placeholder="Milestone title"
                    className="sm:col-span-4 rounded-lg border border-border bg-paper-subtle px-2.5 py-1.5"
                  />
                  <input
                    value={ev.description}
                    onChange={(e) => {
                      const next = [...timeline];
                      next[idx] = { ...next[idx], description: e.target.value };
                      setTimeline(next);
                    }}
                    placeholder="Description..."
                    className="sm:col-span-4 rounded-lg border border-border bg-paper-subtle px-2.5 py-1.5"
                  />
                  <button
                    type="button"
                    onClick={() => setTimeline(timeline.filter((_, i) => i !== idx))}
                    className="sm:col-span-2 inline-flex items-center justify-center rounded-lg border border-border text-rose-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Publishing Settings Sidebar */}
        <aside className="lg:col-span-4 space-y-5 text-xs">
          <div className="rounded-2xl border border-border bg-paper-elevated p-5 space-y-4">
            <h2 className="font-semibold text-sm text-ink">Publishing &amp; Schedule</h2>

            <div>
              <label className="block text-ink-muted mb-1">URL Slug</label>
              <input
                type="text"
                value={slug}
                onChange={(e) => setSlug(slugify(e.target.value))}
                className="w-full rounded-lg border border-border bg-paper-subtle px-3 py-2 font-mono text-ink"
              />
            </div>

            <div>
              <label className="block text-ink-muted mb-1">Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="w-full rounded-lg border border-border bg-paper-subtle px-3 py-2 text-ink"
              >
                <option value="DRAFT">Draft</option>
                <option value="SCHEDULED">Scheduled</option>
                <option value="PUBLISHED">Published</option>
                <option value="UNPUBLISHED">Unpublished</option>
              </select>
            </div>

            {status === 'SCHEDULED' && (
              <div>
                <label className="block text-ink-muted mb-1">Schedule Publication (Local Time)</label>
                <input
                  type="datetime-local"
                  value={scheduledFor}
                  onChange={(e) => setScheduledFor(e.target.value)}
                  className="w-full rounded-lg border border-border bg-paper-subtle px-3 py-2 text-ink"
                />
                <button
                  type="button"
                  onClick={() => handleSave('SCHEDULED')}
                  className="mt-2 w-full rounded-lg bg-indigo-600 py-2 font-semibold text-white"
                >
                  Save Schedule
                </button>
              </div>
            )}

            <div>
              <label className="block text-ink-muted mb-1">Category</label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full rounded-lg border border-border bg-paper-subtle px-3 py-2 text-ink"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-ink-muted mb-1">Original Article Language</label>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="w-full rounded-lg border border-border bg-paper-subtle px-3 py-2 text-ink"
              >
                <option value="en">English (en)</option>
                <option value="hi">Hindi (hi)</option>
              </select>
            </div>

            <div className="space-y-2 pt-1">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isFeatured}
                  onChange={(e) => setIsFeatured(e.target.checked)}
                />
                <span>Feature on Homepage</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isEditorsPick}
                  onChange={(e) => setIsEditorsPick(e.target.checked)}
                />
                <span>Mark as Editor&apos;s Pick</span>
              </label>
            </div>
          </div>

          {/* Cover Image */}
          <div className="rounded-2xl border border-border bg-paper-elevated p-5 space-y-3">
            <h2 className="font-semibold text-sm text-ink">Cover Image</h2>
            <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-paper-subtle px-3 py-3 font-medium text-ink hover:border-accent">
              <Upload className="h-4 w-4 text-accent" />
              <span>{uploading ? 'Uploading to Cloudinary...' : 'Upload via Cloudinary'}</span>
              <input type="file" accept="image/*" onChange={handleCoverFileChange} className="hidden" />
            </label>
            <input
              type="url"
              value={coverImageUrl}
              onChange={(e) => setCoverImageUrl(e.target.value)}
              placeholder="Or paste HTTPS image URL..."
              className="w-full rounded-lg border border-border bg-paper-subtle px-3 py-2 text-ink"
            />
            <input
              type="text"
              value={coverImageAlt}
              onChange={(e) => setCoverImageAlt(e.target.value)}
              placeholder="Image alt text (for SEO & accessibility)"
              className="w-full rounded-lg border border-border bg-paper-subtle px-3 py-2 text-ink"
            />
            <input
              type="text"
              value={coverCaption}
              onChange={(e) => setCoverCaption(e.target.value)}
              placeholder="Optional caption / photo credit"
              className="w-full rounded-lg border border-border bg-paper-subtle px-3 py-2 text-ink"
            />
          </div>

          {/* Tags */}
          <div className="rounded-2xl border border-border bg-paper-elevated p-5 space-y-3">
            <h2 className="font-semibold text-sm text-ink">Tags</h2>
            <div className="flex flex-wrap gap-1.5 max-h-40 overflow-y-auto">
              {tags.map((t) => {
                const active = selectedTags.includes(t.id);
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => toggleTag(t.id)}
                    className={`rounded-full border px-2.5 py-1 text-[11px] font-medium ${
                      active
                        ? 'border-accent bg-accent text-white'
                        : 'border-border bg-paper-subtle text-ink-secondary'
                    }`}
                  >
                    #{t.name}
                  </button>
                );
              })}
            </div>
          </div>

          {/* SEO Overrides */}
          <div className="rounded-2xl border border-border bg-paper-elevated p-5 space-y-3">
            <h2 className="font-semibold text-sm text-ink">SEO Overrides (Optional)</h2>
            <input
              type="text"
              value={seoTitle}
              onChange={(e) => setSeoTitle(e.target.value)}
              placeholder="Custom SEO <title> (defaults to headline)"
              className="w-full rounded-lg border border-border bg-paper-subtle px-3 py-2 text-ink"
            />
            <textarea
              rows={2}
              value={seoDescription}
              onChange={(e) => setSeoDescription(e.target.value)}
              placeholder="Custom meta description (defaults to excerpt)"
              className="w-full rounded-lg border border-border bg-paper-subtle p-2.5 text-ink"
            />
          </div>
        </aside>
      </div>
    </div>
  );
}
