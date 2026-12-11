import Link from 'next/link';
import Image from 'next/image';
import { Clock, Eye, Heart, Sparkles } from 'lucide-react';

export function formatShortDate(dateValue) {
  if (!dateValue) return '';
  return new Date(dateValue).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export default function ArticleCard({ article, variant = 'standard', priority = false }) {
  if (!article) return null;

  if (variant === 'featured') {
    return (
      <article className="group grid overflow-hidden rounded-2xl border border-border bg-paper-elevated shadow-sm transition-shadow hover:shadow-md md:grid-cols-12">
        <Link
          href={`/blog/${article.slug}`}
          className="relative aspect-[16/10] md:aspect-auto md:col-span-7 overflow-hidden bg-paper-subtle"
        >
          {article.coverImageUrl ? (
            <Image
              src={article.coverImageUrl}
              alt={article.coverImageAlt || article.title}
              fill
              priority={priority}
              sizes="(max-width: 768px) 100vw, 58vw"
              className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-ink-muted font-serif text-lg">
              Meridian Editorial
            </div>
          )}
        </Link>
        <div className="flex flex-col justify-between p-6 sm:p-8 md:col-span-5">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <Link
                href={`/categories/${article.category?.slug}`}
                className="rounded-full bg-accent-soft px-2.5 py-0.5 font-semibold text-accent hover:underline"
              >
                {article.category?.name}
              </Link>
              {article.isSample && (
                <span className="rounded-full border border-amber-300 bg-amber-50 px-2 py-0.5 font-medium text-amber-800 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300">
                  Sample Article
                </span>
              )}
            </div>
            <Link href={`/blog/${article.slug}`} className="block">
              <h2 className="font-serif text-2xl sm:text-3xl font-bold leading-snug text-ink group-hover:text-accent transition-colors">
                {article.title}
              </h2>
            </Link>
            <p className="text-sm sm:text-base leading-relaxed text-ink-secondary line-clamp-3">
              {article.excerpt}
            </p>
          </div>
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4 text-xs text-ink-muted">
            <div className="flex items-center gap-2">
              <span className="font-medium text-ink">{article.author?.name}</span>
              <span>·</span>
              <time dateTime={article.publishedAt ? new Date(article.publishedAt).toISOString() : undefined}>
                {formatShortDate(article.publishedAt)}
              </time>
            </div>
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3.5 w-3.5" />
                {article.readingTimeMin} min
              </span>
              {article.metrics && (
                <span className="inline-flex items-center gap-1">
                  <Eye className="h-3.5 w-3.5" />
                  {article.metrics.views.toLocaleString()}
                </span>
              )}
            </div>
          </div>
        </div>
      </article>
    );
  }

  return (
    <article className="group flex flex-col overflow-hidden rounded-xl border border-border bg-paper-elevated shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md">
      {article.coverImageUrl && (
        <Link
          href={`/blog/${article.slug}`}
          className="relative aspect-[16/9] w-full overflow-hidden bg-paper-subtle"
        >
          <Image
            src={article.coverImageUrl}
            alt={article.coverImageAlt || article.title}
            fill
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
            className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />
        </Link>
      )}
      <div className="flex flex-1 flex-col justify-between p-5">
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <Link
              href={`/categories/${article.category?.slug}`}
              className="font-semibold uppercase tracking-wide text-accent hover:underline"
            >
              {article.category?.name}
            </Link>
            {article.isEditorsPick && (
              <span className="inline-flex items-center gap-0.5 text-amber-700 dark:text-amber-400">
                <Sparkles className="h-3 w-3" /> Pick
              </span>
            )}
            {article.isSample && (
              <span className="rounded bg-paper-subtle px-1.5 py-0.5 text-[11px] text-ink-muted">
                Sample
              </span>
            )}
          </div>
          <Link href={`/blog/${article.slug}`} className="block">
            <h3 className="font-serif text-xl font-bold leading-snug text-ink group-hover:text-accent transition-colors line-clamp-2">
              {article.title}
            </h3>
          </Link>
          <p className="text-sm leading-relaxed text-ink-secondary line-clamp-2">
            {article.excerpt}
          </p>
        </div>

        <div className="mt-5 flex items-center justify-between border-t border-border pt-3 text-xs text-ink-muted">
          <div className="flex items-center gap-2">
            <time dateTime={article.publishedAt ? new Date(article.publishedAt).toISOString() : undefined}>
              {formatShortDate(article.publishedAt)}
            </time>
            <span>·</span>
            <span>{article.readingTimeMin} min read</span>
          </div>
          {article.metrics && (
            <div className="flex items-center gap-2.5">
              <span className="inline-flex items-center gap-1">
                <Heart className="h-3 w-3" />
                {article.metrics.likesCount}
              </span>
              <span className="inline-flex items-center gap-1">
                <Eye className="h-3 w-3" />
                {article.metrics.views.toLocaleString()}
              </span>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
