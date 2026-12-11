'use client';

import { useEffect, useState, useRef } from 'react';
import dynamic from 'next/dynamic';
import {
  Sparkles,
  MessageCircleQuestion,
  Heart,
  Bookmark,
  Share2,
  Copy,
  Check,
  Printer,
  Volume2,
  Square,
  Maximize2,
  Minimize2,
  Flag,
  Languages,
  Type,
} from 'lucide-react';
import { useSession } from '@/lib/auth-client';
import ArticleRenderer from '@/components/article/ArticleRenderer';

const SummarizeModal = dynamic(() => import('@/components/ai/SummarizeModal'), { ssr: false });
const AskAiDrawer = dynamic(() => import('@/components/ai/AskAiDrawer'), { ssr: false });

const FONT_CLASSES = {
  sm: 'text-[15px]',
  md: 'text-[17px]',
  lg: 'text-[19px]',
  xl: 'text-[21px]',
};

export default function ArticleReaderShell({
  article,
  initialLiked = false,
  initialBookmarked = false,
  children,
}) {
  const { data: session } = useSession();

  const [progress, setProgress] = useState(0);
  const [fontSize, setFontSize] = useState('md');
  const [focusMode, setFocusMode] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [copied, setCopied] = useState(false);

  const [liked, setLiked] = useState(initialLiked);
  const [likesCount, setLikesCount] = useState(article.metrics?.likesCount || 0);
  const [bookmarked, setBookmarked] = useState(initialBookmarked);
  const [statusToast, setStatusToast] = useState('');

  const [summaryOpen, setSummaryOpen] = useState(false);
  const [askOpen, setAskOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportText, setReportText] = useState('');
  const [reportExcerpt, setReportExcerpt] = useState('');
  const [reportMsg, setReportMsg] = useState('');

  // Optional labeled AI translation state (preserves original article untouched)
  const [translatedDoc, setTranslatedDoc] = useState(null);
  const [translating, setTranslating] = useState(false);

  const engagedSentRef = useRef(false);

  const showToast = (msg) => {
    setStatusToast(msg);
    setTimeout(() => setStatusToast(''), 2800);
  };

  // Track reading progress, engaged read (>60%), and local recently viewed
  useEffect(() => {
    // 1. Record view once on load
    fetch(`/api/articles/${article.id}/view`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ engaged: false }),
    }).catch(() => {});

    // 2. Save to Recently Viewed in localStorage
    try {
      const key = 'meridian-recently-viewed';
      const existing = JSON.parse(localStorage.getItem(key) || '[]');
      const next = [
        {
          slug: article.slug,
          title: article.title,
          category: article.category?.name,
          readingTimeMin: article.readingTimeMin,
          viewedAt: Date.now(),
        },
        ...existing.filter((item) => item.slug !== article.slug),
      ].slice(0, 8);
      localStorage.setItem(key, JSON.stringify(next));

      // Check guest local bookmarks
      if (!session?.user) {
        const guestSaved = JSON.parse(localStorage.getItem('meridian-saved-articles') || '[]');
        if (guestSaved.some((s) => s.slug === article.slug)) setBookmarked(true);
      }
    } catch {
      // Ignore storage errors
    }

    const onScroll = () => {
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      if (docHeight <= 0) return;
      const pct = Math.min(100, Math.max(0, Math.round((window.scrollY / docHeight) * 100)));
      setProgress(pct);

      if (pct >= 60 && !engagedSentRef.current) {
        engagedSentRef.current = true;
        fetch(`/api/articles/${article.id}/view`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ engaged: true }),
        }).catch(() => {});
      }
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (typeof window !== 'undefined' && window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    };
  }, [article.id, article.slug, article.title, article.category?.name, article.readingTimeMin, session?.user]);

  const toggleSpeech = () => {
    if (typeof window === 'undefined' || !window.speechSynthesis) {
      showToast('Text-to-Speech is not supported by this browser.');
      return;
    }
    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }
    const utterance = new SpeechSynthesisUtterance(
      `${article.title}. ${article.subtitle || ''}. ${article.contentText.slice(0, 6000)}`
    );
    utterance.rate = 1.0;
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utterance);
    setSpeaking(true);
  };

  const handleLike = async () => {
    if (!session?.user) {
      showToast('Sign in to like articles and shape trending rankings.');
      return;
    }
    const res = await fetch(`/api/articles/${article.id}/like`, { method: 'POST' });
    if (res.ok) {
      const data = await res.json();
      setLiked(data.liked);
      setLikesCount(data.likesCount);
    }
  };

  const handleBookmark = async () => {
    if (!session?.user) {
      try {
        const key = 'meridian-saved-articles';
        const saved = JSON.parse(localStorage.getItem(key) || '[]');
        const exists = saved.some((s) => s.slug === article.slug);
        const next = exists
          ? saved.filter((s) => s.slug !== article.slug)
          : [
              {
                slug: article.slug,
                title: article.title,
                category: article.category?.name,
                readingTimeMin: article.readingTimeMin,
              },
              ...saved,
            ].slice(0, 30);
        localStorage.setItem(key, JSON.stringify(next));
        setBookmarked(!exists);
        showToast(!exists ? 'Saved for later on this device.' : 'Removed from saved articles.');
      } catch {
        showToast('Could not save locally.');
      }
      return;
    }

    const res = await fetch(`/api/articles/${article.id}/bookmark`, { method: 'POST' });
    if (res.ok) {
      const data = await res.json();
      setBookmarked(data.bookmarked);
      showToast(data.bookmarked ? 'Saved to your account bookmarks.' : 'Bookmark removed.');
    }
  };

  const handleCopyLink = async () => {
    await navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    showToast('Article link copied to clipboard.');
    setTimeout(() => setCopied(false), 1800);
  };

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title: article.title, text: article.excerpt, url: window.location.href });
        return;
      } catch {
        // Fallback to copy
      }
    }
    handleCopyLink();
  };

  const handleTranslateToggle = async () => {
    if (translatedDoc) {
      setTranslatedDoc(null);
      return;
    }
    setTranslating(true);
    try {
      const targetLocale = article.language === 'hi' ? 'en' : 'hi';
      const res = await fetch('/api/ai/translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ articleId: article.id, locale: targetLocale }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Translation unavailable');
      setTranslatedDoc(json.translation);
    } catch (err) {
      showToast(err.message);
    } finally {
      setTranslating(false);
    }
  };

  const handleReportSubmit = async (e) => {
    e.preventDefault();
    setReportMsg('');
    const res = await fetch(`/api/articles/${article.id}/report`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ excerpt: reportExcerpt, details: reportText }),
    });
    const json = await res.json();
    if (!res.ok) {
      setReportMsg(json.error || 'Could not submit report.');
      return;
    }
    setReportText('');
    setReportExcerpt('');
    setReportOpen(false);
    showToast('Thank you! Your correction report has been sent to the editor.');
  };

  return (
    <>
      {/* Top Reading Progress Indicator */}
      <div className="fixed left-0 top-0 z-50 h-1 w-full bg-transparent no-print" aria-hidden="true">
        <div
          className="h-full bg-accent transition-[width] duration-150"
          style={{ width: `${progress}%` }}
        />
      </div>

      {/* Action & AI Control Bar */}
      <div className="my-6 flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-border bg-paper-elevated px-3.5 py-2.5 shadow-sm no-print">
        {/* Primary AI Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSummaryOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90 transition-opacity"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Summarize with AI
          </button>
          <button
            type="button"
            onClick={() => setAskOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-accent/40 bg-accent-soft px-3 py-1.5 text-xs font-semibold text-accent hover:bg-accent hover:text-white transition-colors"
          >
            <MessageCircleQuestion className="h-3.5 w-3.5" />
            Ask AI
          </button>
          <button
            type="button"
            onClick={handleTranslateToggle}
            disabled={translating}
            className="inline-flex items-center gap-1 rounded-lg border border-border px-2.5 py-1.5 text-xs font-medium text-ink-secondary hover:text-ink"
          >
            <Languages className="h-3.5 w-3.5" />
            {translating
              ? 'Translating...'
              : translatedDoc
                ? 'Original Language'
                : article.language === 'hi'
                  ? 'Read in English (AI)'
                  : 'हिन्दी में पढ़ें (AI)'}
          </button>
        </div>

        {/* Reading Comfort & Engagement Tools */}
        <div className="flex flex-wrap items-center gap-1">
          <button
            type="button"
            onClick={handleLike}
            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
              liked
                ? 'bg-rose-50 text-rose-600 dark:bg-rose-950/40 dark:text-rose-400'
                : 'text-ink-secondary hover:bg-paper-subtle hover:text-ink'
            }`}
            title="Like article"
          >
            <Heart className={`h-3.5 w-3.5 ${liked ? 'fill-current' : ''}`} />
            <span>{likesCount}</span>
          </button>

          <button
            type="button"
            onClick={handleBookmark}
            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
              bookmarked ? 'bg-accent-soft text-accent' : 'text-ink-secondary hover:bg-paper-subtle hover:text-ink'
            }`}
            title="Bookmark / Save for later"
          >
            <Bookmark className={`h-3.5 w-3.5 ${bookmarked ? 'fill-current' : ''}`} />
            <span className="hidden sm:inline">{bookmarked ? 'Saved' : 'Save'}</span>
          </button>

          <button
            type="button"
            onClick={toggleSpeech}
            className={`inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-medium ${
              speaking ? 'bg-accent-soft text-accent' : 'text-ink-secondary hover:bg-paper-subtle hover:text-ink'
            }`}
            title="Listen with browser Text-to-Speech"
          >
            {speaking ? <Square className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
          </button>

          <button
            type="button"
            onClick={() => {
              const order = ['sm', 'md', 'lg', 'xl'];
              setFontSize(order[(order.indexOf(fontSize) + 1) % order.length]);
            }}
            className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-medium text-ink-secondary hover:bg-paper-subtle hover:text-ink"
            title={`Text size: ${fontSize.toUpperCase()}`}
          >
            <Type className="h-3.5 w-3.5" />
            <span className="uppercase">{fontSize}</span>
          </button>

          <button
            type="button"
            onClick={() => setFocusMode((v) => !v)}
            className={`rounded-lg p-1.5 ${
              focusMode ? 'bg-accent-soft text-accent' : 'text-ink-secondary hover:bg-paper-subtle hover:text-ink'
            }`}
            title={focusMode ? 'Exit Distraction-Free Mode' : 'Distraction-Free Focus Mode'}
          >
            {focusMode ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
          </button>

          <button
            type="button"
            onClick={handleCopyLink}
            className="rounded-lg p-1.5 text-ink-secondary hover:bg-paper-subtle hover:text-ink"
            title="Copy article link"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
          </button>

          <button
            type="button"
            onClick={handleShare}
            className="rounded-lg p-1.5 text-ink-secondary hover:bg-paper-subtle hover:text-ink"
            title="Share article"
          >
            <Share2 className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="rounded-lg p-1.5 text-ink-secondary hover:bg-paper-subtle hover:text-ink"
            title="Print-friendly layout"
          >
            <Printer className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() => setReportOpen(true)}
            className="rounded-lg p-1.5 text-ink-secondary hover:bg-paper-subtle hover:text-rose-600"
            title="Report incorrect information"
          >
            <Flag className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {statusToast && (
        <div className="fixed bottom-5 right-5 z-50 rounded-xl border border-border bg-ink px-4 py-2.5 text-xs font-medium text-paper shadow-lg no-print">
          {statusToast}
        </div>
      )}

      {/* Optional AI-Translated Banner */}
      {translatedDoc && (
        <div className="mb-6 rounded-xl border border-amber-300 bg-amber-50/75 p-4 text-xs text-amber-950 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-200">
          <strong>AI-Assisted Translation:</strong> You are viewing an automatically translated version
          of this article. The original human-authored version remains preserved and can be restored anytime.
        </div>
      )}

      {/* Main Editorial Content Container */}
      <div
        className={`${FONT_CLASSES[fontSize]} ${
          focusMode
            ? 'fixed inset-0 z-40 overflow-y-auto bg-paper px-6 py-12 sm:px-12'
            : ''
        }`}
      >
        {focusMode && (
          <div className="mx-auto mb-8 flex max-w-reading items-center justify-between border-b border-border pb-4 no-print">
            <span className="font-serif text-sm font-semibold text-ink-muted">
              Distraction-Free Reading · {progress}%
            </span>
            <button
              type="button"
              onClick={() => setFocusMode(false)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs font-medium text-ink hover:bg-paper-subtle"
            >
              <Minimize2 className="h-3.5 w-3.5" /> Exit Focus Mode
            </button>
          </div>
        )}

        <div className={focusMode ? 'mx-auto max-w-reading' : ''}>
          {translatedDoc ? (
            <div>
              <h2 className="font-serif text-2xl font-bold text-ink mb-2">{translatedDoc.title}</h2>
              {translatedDoc.subtitle && (
                <p className="text-ink-secondary mb-6">{translatedDoc.subtitle}</p>
              )}
              <ArticleRenderer contentJson={translatedDoc.contentJson} />
            </div>
          ) : (
            children
          )}
        </div>
      </div>

      {/* Report Inaccuracy Modal */}
      {reportOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm no-print">
          <form
            onSubmit={handleReportSubmit}
            className="w-full max-w-md rounded-2xl border border-border bg-paper-elevated p-6 shadow-2xl space-y-4"
          >
            <h3 className="font-serif text-xl font-bold text-ink">Report Incorrect Information</h3>
            <p className="text-xs text-ink-secondary">
              Help keep our editorial quality rigorous. Flag factual errors, outdated statistics, or broken links.
            </p>
            <div>
              <label className="block text-xs font-medium text-ink-muted mb-1">
                Quoted sentence or section (optional)
              </label>
              <input
                type="text"
                value={reportExcerpt}
                onChange={(e) => setReportExcerpt(e.target.value)}
                placeholder="Paste the relevant excerpt..."
                className="w-full rounded-lg border border-border bg-paper-subtle px-3 py-2 text-xs text-ink focus:border-accent focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-ink-muted mb-1">
                What needs correction? *
              </label>
              <textarea
                rows={4}
                required
                minLength={10}
                value={reportText}
                onChange={(e) => setReportText(e.target.value)}
                placeholder="Describe the issue and cite a reliable source if available..."
                className="w-full rounded-lg border border-border bg-paper-subtle p-3 text-xs text-ink focus:border-accent focus:outline-none"
              />
            </div>
            {reportMsg && <p className="text-xs text-rose-600">{reportMsg}</p>}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReportOpen(false)}
                className="rounded-lg border border-border px-3.5 py-2 text-xs font-medium text-ink-secondary"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-accent px-4 py-2 text-xs font-semibold text-white"
              >
                Submit Report
              </button>
            </div>
          </form>
        </div>
      )}

      <SummarizeModal
        open={summaryOpen}
        onClose={() => setSummaryOpen(false)}
        articleId={article.id}
        articleTitle={article.title}
      />

      <AskAiDrawer
        open={askOpen}
        onClose={() => setAskOpen(false)}
        articleId={article.id}
        articleTitle={article.title}
        articlePlainText={article.contentText}
      />
    </>
  );
}
