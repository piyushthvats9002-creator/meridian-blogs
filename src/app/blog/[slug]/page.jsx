import { notFound } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { Clock, Calendar, ExternalLink, ChevronLeft, ChevronRight, Tag } from 'lucide-react';
import prisma from '@/lib/db';
import { getArticleBySlug } from '@/lib/queries';
import { getServerSession } from '@/lib/auth';
import { getAppConfig } from '@/lib/env';
import { extractTableOfContents } from '@/lib/reading-time';
import ArticleRenderer from '@/components/article/ArticleRenderer';
import ArticleReaderShell from '@/components/article/ArticleReaderShell';
import TableOfContents from '@/components/article/TableOfContents';
import InteractiveTimeline from '@/components/article/InteractiveTimeline';
import GlossarySection from '@/components/article/GlossarySection';
import CommentSection from '@/components/article/CommentSection';
import ArticleCard from '@/components/article/ArticleCard';

export const revalidate = 120;

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const data = await getArticleBySlug(slug);
  if (!data) return { title: 'Article Not Found' };

  const { article } = data;
  const { appUrl } = getAppConfig();
  const title = article.seoTitle || article.title;
  const description = article.seoDescription || article.excerpt;

  return {
    title,
    description,
    alternates: { canonical: `${appUrl}/blog/${article.slug}` },
    openGraph: {
      type: 'article',
      title,
      description,
      url: `${appUrl}/blog/${article.slug}`,
      publishedTime: article.publishedAt ? new Date(article.publishedAt).toISOString() : undefined,
      modifiedTime: new Date(article.updatedAt).toISOString(),
      authors: [article.author.name],
      images: article.coverImageUrl ? [{ url: article.coverImageUrl, alt: article.coverImageAlt || title }] : [],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: article.coverImageUrl ? [article.coverImageUrl] : [],
    },
  };
}

export default async function BlogArticlePage({ params }) {
  const { slug } = await params;
  const [data, session] = await Promise.all([getArticleBySlug(slug), getServerSession()]);
  if (!data) notFound();

  const { article, related, previousArticle, nextArticle } = data;
  const toc = extractTableOfContents(article.contentJson);
  const { appUrl, appName } = getAppConfig();

  let initialLiked = false;
  let initialBookmarked = false;
  if (session?.user) {
    const [like, bookmark] = await Promise.all([
      prisma.like.findUnique({ where: { userId_articleId: { userId: session.user.id, articleId: article.id } } }),
      prisma.bookmark.findUnique({ where: { userId_articleId: { userId: session.user.id, articleId: article.id } } }),
    ]);
    initialLiked = Boolean(like);
    initialBookmarked = Boolean(bookmark);
  }

  const articleJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: article.title,
    description: article.excerpt,
    image: article.coverImageUrl ? [article.coverImageUrl] : undefined,
    datePublished: article.publishedAt ? new Date(article.publishedAt).toISOString() : undefined,
    dateModified: new Date(article.updatedAt).toISOString(),
    author: { '@type': 'Person', name: article.author.name },
    publisher: { '@type': 'Organization', name: appName },
    mainEntityOfPage: `${appUrl}/blog/${article.slug}`,
  };

  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: appUrl },
      { '@type': 'ListItem', position: 2, name: article.category.name, item: `${appUrl}/categories/${article.category.slug}` },
      { '@type': 'ListItem', position: 3, name: article.title, item: `${appUrl}/blog/${article.slug}` },
    ],
  };

  const references = Array.isArray(article.referencesJson) ? article.referencesJson : [];
  const glossary = Array.isArray(article.glossaryJson) ? article.glossaryJson : [];
  const timeline = Array.isArray(article.timelineJson) ? article.timelineJson : [];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(articleJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }} />

      {/* Breadcrumbs */}
      <nav aria-label="Breadcrumb" className="mb-6 flex flex-wrap items-center gap-2 text-xs text-ink-muted no-print">
        <Link href="/" className="hover:text-accent">Home</Link>
        <span>/</span>
        <Link href={`/categories/${article.category.slug}`} className="hover:text-accent">
          {article.category.name}
        </Link>
        <span>/</span>
        <span className="text-ink truncate max-w-xs">{article.title}</span>
      </nav>

      {/* Article Header */}
      <header className="mx-auto max-w-4xl space-y-4">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <Link
            href={`/categories/${article.category.slug}`}
            className="rounded-full bg-accent-soft px-3 py-1 font-semibold text-accent hover:underline"
          >
            {article.category.name}
          </Link>
          {article.isSample && (
            <span className="rounded-full border border-amber-300 bg-amber-50 px-2.5 py-0.5 font-medium text-amber-800 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300">
              Sample Showcase Article — Replace or Clear in Admin Studio
            </span>
          )}
        </div>

        <h1 className="font-serif text-3xl sm:text-5xl font-bold leading-tight tracking-tight text-ink">
          {article.title}
        </h1>

        {article.subtitle && (
          <p className="font-serif text-lg sm:text-xl leading-relaxed text-ink-secondary">
            {article.subtitle}
          </p>
        )}

        <div className="flex flex-wrap items-center justify-between gap-4 border-y border-border py-4 text-xs text-ink-muted">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-accent text-sm font-bold text-white">
              {article.author.name?.[0]?.toUpperCase() || 'A'}
            </span>
            <div>
              <p className="font-semibold text-sm text-ink">{article.author.name}</p>
              <p className="text-xs text-ink-muted">{article.author.bio || 'Editorial Author'}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            {article.publishedAt && (
              <span className="inline-flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5" />
                Published{' '}
                <time dateTime={new Date(article.publishedAt).toISOString()}>
                  {new Date(article.publishedAt).toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                  })}
                </time>
              </span>
            )}
            <span>
              Updated{' '}
              <time dateTime={new Date(article.updatedAt).toISOString()}>
                {new Date(article.updatedAt).toLocaleDateString('en-US', {
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric',
                })}
              </time>
            </span>
            <span className="inline-flex items-center gap-1 font-medium text-ink">
              <Clock className="h-3.5 w-3.5 text-accent" />
              {article.readingTimeMin} min read
            </span>
          </div>
        </div>
      </header>

      {/* Cover Image with Priority LCP Loading */}
      {article.coverImageUrl && (
        <figure className="mx-auto my-8 max-w-5xl overflow-hidden rounded-2xl border border-border bg-paper-subtle">
          <div className="relative aspect-[16/9] w-full">
            <Image
              src={article.coverImageUrl}
              alt={article.coverImageAlt || article.title}
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 1024px"
              className="object-cover"
            />
          </div>
          {article.coverCaption && (
            <figcaption className="border-t border-border px-4 py-2.5 text-xs text-ink-muted">
              {article.coverCaption}
            </figcaption>
          )}
        </figure>
      )}

      {/* Main Grid: Sticky Table of Contents + Reading Column */}
      <div className="mx-auto grid max-w-6xl gap-10 lg:grid-cols-12">
        <aside className="hidden lg:block lg:col-span-3 no-print">
          <div className="sticky top-24 space-y-5">
            <TableOfContents items={toc} />
          </div>
        </aside>

        <article className="lg:col-span-9 max-w-reading">
          {/* Mobile ToC */}
          {toc.length > 0 && (
            <div className="mb-6 lg:hidden no-print">
              <TableOfContents items={toc} />
            </div>
          )}

          <ArticleReaderShell
            article={article}
            initialLiked={initialLiked}
            initialBookmarked={initialBookmarked}
          >
            <ArticleRenderer contentJson={article.contentJson} />
          </ArticleReaderShell>

          {/* Optional Interactive Timeline */}
          <InteractiveTimeline events={timeline} />

          {/* Optional Glossary */}
          <GlossarySection terms={glossary} />

          {/* Tags */}
          {article.tags.length > 0 && (
            <div className="mt-10 flex flex-wrap items-center gap-2 border-t border-border pt-6">
              <Tag className="h-4 w-4 text-ink-muted" />
              {article.tags.map((item) => (
                <Link
                  key={item.tag.slug}
                  href={`/explore?q=${encodeURIComponent(item.tag.name)}`}
                  className="rounded-full border border-border bg-paper-elevated px-3 py-1 text-xs font-medium text-ink-secondary hover:border-accent hover:text-accent"
                >
                  #{item.tag.name}
                </Link>
              ))}
            </div>
          )}

          {/* References & External Sources */}
          {references.length > 0 && (
            <section className="mt-10 rounded-2xl border border-border bg-paper-elevated p-6">
              <h2 className="font-serif text-xl font-bold text-ink mb-3">References &amp; External Sources</h2>
              <ol className="list-decimal space-y-2 pl-5 text-sm text-ink-secondary">
                {references.map((ref, idx) => (
                  <li key={idx}>
                    <a
                      href={ref.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-medium text-accent hover:underline"
                    >
                      {ref.title}
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                    {(ref.publisher || ref.year) && (
                      <span className="ml-2 text-xs text-ink-muted">
                        ({[ref.publisher, ref.year].filter(Boolean).join(', ')})
                      </span>
                    )}
                  </li>
                ))}
              </ol>
            </section>
          )}

          {/* Previous / Next Navigation */}
          {(previousArticle || nextArticle) && (
            <nav
              aria-label="Article sequence navigation"
              className="mt-10 grid gap-4 border-t border-border pt-8 sm:grid-cols-2 no-print"
            >
              {previousArticle ? (
                <Link
                  href={`/blog/${previousArticle.slug}`}
                  className="rounded-xl border border-border bg-paper-elevated p-4 hover:border-accent transition-colors"
                >
                  <span className="inline-flex items-center gap-1 text-xs text-ink-muted">
                    <ChevronLeft className="h-3.5 w-3.5" /> Previous Article
                  </span>
                  <p className="mt-1 font-serif text-base font-bold text-ink line-clamp-2">
                    {previousArticle.title}
                  </p>
                </Link>
              ) : (
                <div />
              )}
              {nextArticle && (
                <Link
                  href={`/blog/${nextArticle.slug}`}
                  className="rounded-xl border border-border bg-paper-elevated p-4 text-right hover:border-accent transition-colors"
                >
                  <span className="inline-flex items-center justify-end gap-1 text-xs text-ink-muted">
                    Next Article <ChevronRight className="h-3.5 w-3.5" />
                  </span>
                  <p className="mt-1 font-serif text-base font-bold text-ink line-clamp-2">
                    {nextArticle.title}
                  </p>
                </Link>
              )}
            </nav>
          )}

          {/* Comments */}
          <CommentSection articleId={article.id} initialComments={article.comments} />
        </article>
      </div>

      {/* Related Articles */}
      {related.length > 0 && (
        <section className="mx-auto mt-16 max-w-6xl border-t border-border pt-12 space-y-6 no-print">
          <h2 className="font-serif text-2xl sm:text-3xl font-bold text-ink">Related Reading</h2>
          <div className="grid gap-6 md:grid-cols-3">
            {related.map((item) => (
              <ArticleCard key={item.id} article={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
