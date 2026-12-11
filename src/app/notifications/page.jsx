import prisma from '@/lib/db';
import { getServerSession } from '@/lib/auth';
import { getAllCategories } from '@/lib/queries';
import NotificationPrefsClient from '@/components/notifications/NotificationPrefsClient';

export const metadata = {
  title: 'Email Notification Preferences',
  description: 'Control which subjects, weekly digests, and featured updates you receive by email.',
};

export default async function NotificationsPage() {
  const [session, categories] = await Promise.all([getServerSession(), getAllCategories()]);

  let initialPref = null;
  if (session?.user) {
    initialPref = await prisma.notificationPreference
      .findFirst({
        where: { OR: [{ userId: session.user.id }, { email: session.user.email }] },
      })
      .catch(() => null);
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      <header className="space-y-2 border-b border-border pb-6">
        <p className="text-xs font-semibold uppercase tracking-wider text-accent">Reader Controls</p>
        <h1 className="font-serif text-3xl sm:text-4xl font-bold text-ink">
          Email Notification Preferences
        </h1>
        <p className="text-sm text-ink-secondary">
          Choose the exact categories and cadence you want, or pause emails anytime.
        </p>
      </header>

      <NotificationPrefsClient
        categories={categories}
        initialPref={initialPref}
        userEmail={session?.user?.email || ''}
      />
    </div>
  );
}
