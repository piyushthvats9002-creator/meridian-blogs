'use client';

import { useEffect, useState, useRef } from 'react';
import { useLocale } from 'next-intl';
import { MessageCircleQuestion, Send, X, Trash2, AlertCircle } from 'lucide-react';
import { preprocessTextForAI } from '@/lib/preprocess';

const STARTER_PROMPTS = [
  'Explain the main idea in simple terms.',
  'Define the hardest technical terms in this article.',
  'How do the key sections connect together?',
];

export default function AskAiDrawer({ open, onClose, articleId, articleTitle, articlePlainText }) {
  const locale = useLocale();
  const storageKey = `meridian-ask-ai:${articleId}`;
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const endRef = useRef(null);

  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(storageKey);
      if (saved) setMessages(JSON.parse(saved));
    } catch {
      // Ignore storage errors
    }
  }, [storageKey]);

  useEffect(() => {
    if (!open) return;
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, open]);

  const persistMessages = (next) => {
    setMessages(next);
    try {
      sessionStorage.setItem(storageKey, JSON.stringify(next.slice(-12)));
    } catch {
      // Ignore storage errors
    }
  };

  const askQuestion = async (rawQuestion) => {
    const cleanedQuestion = preprocessTextForAI(rawQuestion, { maxChars: 600 });
    if (cleanedQuestion.length < 3 || loading) return;

    // Frontend preprocessing of article text (non-destructive copy) to trim noise before transport
    const preprocessedContext = preprocessTextForAI(articlePlainText || '', { maxChars: 12000 });
    const historyForApi = messages.slice(-6).map((m) => ({ role: m.role, content: m.content }));

    const nextMessages = [...messages, { role: 'user', content: cleanedQuestion }];
    persistMessages(nextMessages);
    setInput('');
    setLoading(true);
    setError('');

    try {
      const res = await fetch('/api/ai/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          articleId,
          question: cleanedQuestion,
          preprocessedContext,
          history: historyForApi,
          locale,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Could not reach AI assistant');
      persistMessages([
        ...nextMessages,
        { role: 'assistant', content: json.answer, model: json.model },
      ]);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-[2px] no-print">
      <aside
        role="dialog"
        aria-label="Ask AI reading assistant"
        className="flex h-full w-full max-w-md flex-col border-l border-border bg-paper-elevated shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <div className="flex items-center gap-2 min-w-0">
            <MessageCircleQuestion className="h-5 w-5 text-accent shrink-0" />
            <div className="min-w-0">
              <h2 className="font-serif text-base font-bold text-ink">Ask AI While Reading</h2>
              <p className="text-xs text-ink-muted truncate">{articleTitle}</p>
            </div>
          </div>
          <div className="flex items-center gap-1">
            {messages.length > 0 && (
              <button
                type="button"
                onClick={() => persistMessages([])}
                title="Clear conversation"
                className="rounded-lg p-1.5 text-ink-muted hover:bg-paper-subtle hover:text-ink"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Ask AI drawer"
              className="rounded-lg p-1.5 text-ink-muted hover:bg-paper-subtle hover:text-ink"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {messages.length === 0 && (
            <div className="space-y-3 rounded-xl border border-border bg-paper-subtle p-4 text-xs text-ink-secondary">
              <p className="font-semibold text-ink">Grounded in this article</p>
              <p>
                Ask about terminology, complex mechanisms, or connections across sections. Session
                context is kept while you read.
              </p>
              <div className="flex flex-col gap-1.5 pt-1">
                {STARTER_PROMPTS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => askQuestion(q)}
                    className="rounded-lg border border-border bg-paper-elevated px-3 py-2 text-left text-xs text-ink hover:border-accent hover:text-accent transition-colors"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((msg, idx) => (
            <div
              key={idx}
              className={`rounded-xl px-4 py-3 text-sm leading-relaxed ${
                msg.role === 'user'
                  ? 'ml-8 bg-accent text-white'
                  : 'mr-4 border border-border bg-paper-subtle text-ink whitespace-pre-wrap'
              }`}
            >
              {msg.content}
              {msg.model && (
                <p className="mt-2 text-[10px] text-ink-muted">Model: {msg.model}</p>
              )}
            </div>
          ))}

          {loading && (
            <div className="mr-8 rounded-xl border border-border bg-paper-subtle p-4 space-y-2">
              <div className="h-3 w-3/4 animate-pulse rounded bg-border" />
              <div className="h-3 w-1/2 animate-pulse rounded bg-border" />
            </div>
          )}

          {error && (
            <div className="flex items-start gap-2 rounded-xl border border-rose-300 bg-rose-50/70 p-3 text-xs text-rose-800 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-200">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}
          <div ref={endRef} />
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            askQuestion(input);
          }}
          className="border-t border-border p-3"
        >
          <div className="flex items-center gap-2 rounded-xl border border-border bg-paper-subtle px-3 py-2 focus-within:border-accent">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask anything about this article..."
              maxLength={600}
              className="flex-1 bg-transparent text-sm text-ink placeholder:text-ink-muted focus:outline-none"
            />
            <button
              type="submit"
              disabled={loading || input.trim().length < 3}
              aria-label="Send question"
              className="rounded-lg bg-accent p-2 text-white hover:opacity-90 disabled:opacity-40"
            >
              <Send className="h-4 w-4" />
            </button>
          </div>
        </form>
      </aside>
    </div>
  );
}
