import { notFound, redirect } from 'next/navigation';
import Link from 'next/link';
import prisma from '@/lib/db';
import { getServerSession } from '@/lib/auth';
import ArticleRenderer from '@/components/article/ArticleRenderer';
import InteractiveTimeline from '@/components/article/InteractiveTimeline';
import GlossarySection from '@/components/article/GlossarySection';

export const metadata = {
  title: 'Draft Preview',
  robots: { index: false, follow: false },
};

export default async function PreviewArticlePage({ params }) {
  const session = await getServerSession();
  if (!session?.user) redirect('/sign-in');

  const dbUser = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { role: true },
  });
  if (dbUser?.role !== 'ADMIN') redirect('/');

  const { token } = await params;
  const article = await prisma.article.findUnique({
    where: { previewToken: token },
    include: { category: true, author: { select: { name: true } } },
  });
  if (!article) notFound();

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-950 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-200">
        <span>
          <strong>Admin Draft Preview</strong> — Status: {article.status}. This preview is hidden from
          search engines and public visitors.
        </span>
        <Link href={`/admin/articles/${article.id}/edit`} className="font-semibold underline">
          Return to Editor →
        </Link>
      </div>

      <header className="space-y-3 border-b border-border pb-6">
        <span className="rounded-full bg-accent-soft px-3 py-1 text-xs font-semibold text-accent">
          {article.category.name}
        </span>
        <h1 className="font-serif text-4xl font-bold text-ink">{article.title}</h1>
        {article.subtitle && <p className="font-serif text-xl text-ink-secondary">{article.subtitle}</p>}
        <p className="text-xs text-ink-muted">
          By {article.author.name} · {article.readingTimeMin} min read
        </p>
      </header>

      <ArticleRenderer contentJson={article.contentJson} />
      <InteractiveTimeline events={article.timelineJson || []} />
      <GlossarySection terms={article.glossaryJson || []} />
    </div>
  );
}
