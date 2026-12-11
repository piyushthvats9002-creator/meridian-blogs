import { redirect } from 'next/navigation';
import Link from 'next/link';
import {
  LayoutDashboard,
  FileText,
  PenSquare,
  FolderTree,
  Flag,
  ExternalLink,
  ShieldCheck,
} from 'lucide-react';
import prisma from '@/lib/db';
import { getServerSession } from '@/lib/auth';

export const metadata = {
  title: 'Admin Studio',
  robots: { index: false, follow: false },
};

export default async function AdminLayout({ children }) {
  const session = await getServerSession();
  if (!session?.user) {
    redirect('/sign-in');
  }

  // Strict server-side database check (never trusts client state or hidden UI buttons)
  const dbUser = await prisma.user
    .findUnique({
      where: { id: session.user.id },
      select: { id: true, name: true, email: true, role: true },
    })
    .catch(() => null);

  if (!dbUser || dbUser.role !== 'ADMIN') {
    redirect('/');
  }

  const navItems = [
    { href: '/admin', label: 'Analytics & Overview', icon: LayoutDashboard },
    { href: '/admin/articles', label: 'Manage Articles', icon: FileText },
    { href: '/admin/articles/new', label: 'Write New Article', icon: PenSquare },
    { href: '/admin/categories', label: 'Categories & Tags', icon: FolderTree },
    { href: '/admin/reports', label: 'Correction Reports', icon: Flag },
  ];

  return (
    <div className="min-h-screen bg-paper flex flex-col lg:flex-row">
      <aside className="w-full lg:w-64 shrink-0 border-b lg:border-b-0 lg:border-r border-border bg-paper-elevated p-5 flex flex-col justify-between gap-6">
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <Link href="/admin" className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent text-white font-serif font-bold">
                M
              </span>
              <div>
                <p className="font-serif text-base font-bold text-ink leading-none">Admin Studio</p>
                <p className="mt-0.5 inline-flex items-center gap-1 text-[11px] text-emerald-600 dark:text-emerald-400">
                  <ShieldCheck className="h-3 w-3" /> Human Editorial CMS
                </p>
              </div>
            </Link>
          </div>

          <nav aria-label="Admin navigation" className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium text-ink-secondary hover:bg-paper-subtle hover:text-ink transition-colors"
                >
                  <Icon className="h-4 w-4 text-accent" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="space-y-3 border-t border-border pt-4 text-xs">
          <div>
            <p className="font-semibold text-ink truncate">{dbUser.name}</p>
            <p className="text-ink-muted truncate">{dbUser.email}</p>
          </div>
          <Link
            href="/"
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-border px-3 py-2 font-medium text-ink-secondary hover:text-ink"
          >
            <ExternalLink className="h-3.5 w-3.5" /> View Public Site
          </Link>
        </div>
      </aside>

      <div className="flex-1 min-w-0 p-6 sm:p-8 lg:p-10">{children}</div>
    </div>
  );
}
