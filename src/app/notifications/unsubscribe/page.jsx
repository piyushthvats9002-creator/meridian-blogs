import Link from 'next/link';
import prisma from '@/lib/db';

export const metadata = { title: 'Unsubscribe' };

export default async function UnsubscribePage({ searchParams }) {
  const params = await searchParams;
  const token = typeof params?.token === 'string' ? params.token.trim() : '';

  let unsubscribedEmail = null;
  if (token) {
    const pref = await prisma.notificationPreference
      .findUnique({ where: { unsubscribeToken: token } })
      .catch(() => null);
    if (pref) {
      await prisma.notificationPreference.update({
        where: { id: pref.id },
        data: {
          frequency: 'PAUSED',
          notifyNewPosts: false,
          notifySpecialTopics: false,
          notifyWeeklyTrend: false,
          notifyFeatured: false,
        },
      });
      unsubscribedEmail = pref.email;
    }
  }

  return (
    <div className="mx-auto max-w-lg px-4 py-20 text-center space-y-4">
      <h1 className="font-serif text-3xl font-bold text-ink">
        {unsubscribedEmail ? 'You Have Been Unsubscribed' : 'Unsubscribe Link Not Found'}
      </h1>
      <p className="text-sm text-ink-secondary">
        {unsubscribedEmail
          ? `All editorial emails for ${unsubscribedEmail} have been paused immediately.`
          : 'This unsubscribe token could not be matched. You can manage preferences directly below.'}
      </p>
      <div className="flex justify-center gap-3 pt-2">
        <Link href="/notifications" className="rounded-xl border border-border px-4 py-2 text-xs font-semibold text-ink">
          Update Preferences
        </Link>
        <Link href="/" className="rounded-xl bg-accent px-4 py-2 text-xs font-semibold text-white">
          Return Home
        </Link>
      </div>
    </div>
  );
}
