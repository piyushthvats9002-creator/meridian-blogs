'use client';

import { useState } from 'react';
import Link from 'next/link';
import { MessageSquare, Reply, Send } from 'lucide-react';
import { useSession } from '@/lib/auth-client';

export default function CommentSection({ articleId, initialComments = [] }) {
  const { data: session } = useSession();
  const [comments, setComments] = useState(initialComments);
  const [body, setBody] = useState('');
  const [replyTo, setReplyTo] = useState(null);
  const [replyBody, setReplyBody] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const postComment = async (text, parentId = null) => {
    setSubmitting(true);
    setError('');
    try {
      const res = await fetch(`/api/articles/${articleId}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ body: text, parentId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not post comment');

      if (parentId) {
        setComments((prev) =>
          prev.map((c) =>
            c.id === parentId ? { ...c, replies: [...(c.replies || []), data.comment] } : c
          )
        );
        setReplyTo(null);
        setReplyBody('');
      } else {
        setComments((prev) => [data.comment, ...prev]);
        setBody('');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="comments" className="mt-12 border-t border-border pt-10 no-print">
      <div className="mb-6 flex items-center gap-2">
        <MessageSquare className="h-5 w-5 text-accent" />
        <h2 className="font-serif text-2xl font-bold text-ink">
          Reader Discussion ({comments.length})
        </h2>
      </div>

      {session?.user ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (body.trim().length >= 2) postComment(body.trim());
          }}
          className="mb-8 space-y-3 rounded-xl border border-border bg-paper-elevated p-4"
        >
          <textarea
            rows={3}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Share a thoughtful question, perspective, or critique..."
            className="w-full resize-none rounded-lg border border-border bg-paper-subtle p-3 text-sm text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none"
          />
          {error && <p className="text-xs text-red-600 dark:text-red-400">{error}</p>}
          <div className="flex items-center justify-between">
            <span className="text-xs text-ink-muted">Commenting as {session.user.name}</span>
            <button
              type="submit"
              disabled={submitting || body.trim().length < 2}
              className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-4 py-2 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50"
            >
              <Send className="h-3.5 w-3.5" />
              {submitting ? 'Posting...' : 'Post Comment'}
            </button>
          </div>
        </form>
      ) : (
        <div className="mb-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 rounded-xl border border-border bg-paper-subtle p-4 text-sm">
          <p className="text-ink-secondary">
            Reading is always free without an account. Sign in to join the discussion.
          </p>
          <Link
            href="/sign-in"
            className="shrink-0 rounded-lg bg-ink px-4 py-2 text-xs font-semibold text-paper hover:opacity-90"
          >
            Sign In to Comment
          </Link>
        </div>
      )}

      {comments.length === 0 ? (
        <p className="text-sm text-ink-muted">No comments yet. Start the discussion above.</p>
      ) : (
        <div className="space-y-5">
          {comments.map((comment) => (
            <div key={comment.id} className="rounded-xl border border-border bg-paper-elevated p-4">
              <div className="flex items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-ink">{comment.user?.name || 'Reader'}</span>
                  {comment.user?.role === 'ADMIN' && (
                    <span className="rounded bg-accent-soft px-1.5 py-0.5 font-semibold text-accent">
                      Author
                    </span>
                  )}
                  {comment.isSample && (
                    <span className="rounded bg-paper-subtle px-1.5 py-0.5 text-ink-muted">Sample</span>
                  )}
                </div>
                <time className="text-ink-muted">
                  {new Date(comment.createdAt).toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                  })}
                </time>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-ink-secondary">{comment.body}</p>

              {session?.user && (
                <button
                  type="button"
                  onClick={() => setReplyTo(replyTo === comment.id ? null : comment.id)}
                  className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-ink-muted hover:text-accent"
                >
                  <Reply className="h-3.5 w-3.5" /> Reply
                </button>
              )}

              {replyTo === comment.id && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (replyBody.trim().length >= 2) postComment(replyBody.trim(), comment.id);
                  }}
                  className="mt-3 flex gap-2"
                >
                  <input
                    type="text"
                    value={replyBody}
                    onChange={(e) => setReplyBody(e.target.value)}
                    placeholder="Write a reply..."
                    className="flex-1 rounded-lg border border-border bg-paper-subtle px-3 py-1.5 text-xs text-ink focus:border-accent focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={submitting}
                    className="rounded-lg bg-accent px-3 py-1.5 text-xs font-semibold text-white"
                  >
                    Reply
                  </button>
                </form>
              )}

              {Array.isArray(comment.replies) && comment.replies.length > 0 && (
                <div className="mt-4 space-y-3 border-l-2 border-border pl-4">
                  {comment.replies.map((reply) => (
                    <div key={reply.id} className="text-sm">
                      <div className="flex items-center gap-2 text-xs">
                        <span className="font-semibold text-ink">{reply.user?.name}</span>
                        {reply.user?.role === 'ADMIN' && (
                          <span className="rounded bg-accent-soft px-1.5 py-0.5 font-semibold text-accent">
                            Author
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-ink-secondary">{reply.body}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
