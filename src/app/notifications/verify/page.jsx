import Link from 'next/link';
import prisma from '@/lib/db';

export const metadata = { title: 'Verify Email Subscription' };

export default async function VerifySubscriptionPage({ searchParams }) {
  const params = await searchParams;
  const token = typeof params?.token === 'string' ? params.token.trim() : '';

  let verifiedEmail = null;
  if (token) {
    const pref = await prisma.notificationPreference
      .findUnique({ where: { verifyToken: token } })
      .catch(() => null);
    if (pref) {
      await prisma.notificationPreference.update({
        where: { id: pref.id },
        data: { isVerified: true, verifyToken: null },
      });
      verifiedEmail = pref.email;
    }
  }

  return (
    <div className="mx-auto max-w-lg px-4 py-20 text-center space-y-4">
      <h1 className="font-serif text-3xl font-bold text-ink">
        {verifiedEmail ? 'Email Confirmed' : 'Verification Link Invalid'}
      </h1>
      <p className="text-sm text-ink-secondary">
        {verifiedEmail
          ? `${verifiedEmail} is now verified and active for your chosen Meridian email updates.`
          : 'This verification token has already been used or is invalid.'}
      </p>
      <div className="pt-2">
        <Link href="/notifications" className="rounded-xl bg-accent px-5 py-2.5 text-sm font-semibold text-white">
          Manage Preferences
        </Link>
      </div>
    </div>
  );
}
