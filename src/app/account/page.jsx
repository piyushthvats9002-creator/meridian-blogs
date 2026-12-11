import { redirect } from 'next/navigation';
import Link from 'next/link';
import { Bookmark, Bell, Shield, Compass } from 'lucide-react';
import prisma from '@/lib/db';
import { getServerSession } from '@/lib/auth';
import ArticleCard from '@/components/article/ArticleCard';

export const metadata = {
  title: 'Your Account',
  robots: { index: false, follow: false },
};

export default async function AccountPage() {
  const session = await getServerSession();
  if (!session?.user) redirect('/sign-in');

  const [user, bookmarks, follows] = await Promise.all([
    prisma.user.findUnique({ where: { id: session.user.id } }),
    prisma.bookmark.findMany({
      where: { userId: session.user.id },
      orderBy: { createdAt: 'desc' },
      include: {
        article: {
          include: {
            author: { select: { id: true, name: true, image: true } },
            category: true,
            metrics: true,
          },
        },
      },
    }),
    prisma.categoryFollow.findMany({
      where: { userId: session.user.id },
      include: { category: true },
    }),
  ]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 space-y-10">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-accent">Reader Profile</p>
          <h1 className="font-serif text-3xl font-bold text-ink">{user?.name || session.user.name}</h1>
          <p className="text-sm text-ink-secondary">{user?.email || session.user.email}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/notifications"
            className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-paper-elevated px-4 py-2 text-xs font-semibold text-ink hover:border-accent"
          >
            <Bell className="h-4 w-4 text-accent" /> Notification Preferences
          </Link>
          {user?.role === 'ADMIN' && (
            <Link
              href="/admin"
              className="inline-flex items-center gap-1.5 rounded-xl bg-accent px-4 py-2 text-xs font-semibold text-white"
            >
              <Shield className="h-4 w-4" /> Open Admin Studio
            </Link>
          )}
        </div>
      </header>

      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <Compass className="h-5 w-5 text-accent" />
          <h2 className="font-serif text-2xl font-bold text-ink">
            Followed Categories ({follows.length})
          </h2>
        </div>
        {follows.length === 0 ? (
          <p className="text-sm text-ink-muted">
            You are not following any categories yet.{' '}
            <Link href="/categories" className="text-accent hover:underline">
              Explore categories →
            </Link>
          </p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {follows.map((f) => (
              <Link
                key={f.categoryId}
                href={`/categories/${f.category.slug}`}
                className="rounded-full border border-border bg-paper-elevated px-4 py-1.5 text-xs font-semibold text-ink hover:border-accent"
              >
                {f.category.name}
              </Link>
            ))}
          </div>
        )}
      </section>

      <section id="bookmarks" className="space-y-4">
        <div className="flex items-center gap-2">
          <Bookmark className="h-5 w-5 text-accent" />
          <h2 className="font-serif text-2xl font-bold text-ink">
            Saved Articles ({bookmarks.length})
          </h2>
        </div>
        {bookmarks.length === 0 ? (
          <div className="rounded-2xl border border-border bg-paper-elevated p-8 text-sm text-ink-muted">
            No cross-device bookmarks saved yet. Click <strong>Save</strong> on any article to keep it here.
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {bookmarks.map((b) => (
              <ArticleCard key={b.id} article={b.article} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
