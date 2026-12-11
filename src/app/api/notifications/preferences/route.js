import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { getServerSession } from '@/lib/auth';
import { notificationPrefSchema } from '@/lib/validators';
import { getAppConfig } from '@/lib/env';
import { buildVerificationEmailHtml, sendDeduplicatedEmail } from '@/lib/email/mailer';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';

export async function GET() {
  const session = await getServerSession();
  if (!session?.user) {
    return NextResponse.json({ preference: null });
  }

  const preference = await prisma.notificationPreference.findFirst({
    where: { OR: [{ userId: session.user.id }, { email: session.user.email }] },
  });

  return NextResponse.json({ preference });
}

export async function POST(request) {
  try {
    const session = await getServerSession();
    const rl = await checkRateLimit({
      bucket: 'notifications-pref',
      identifier: session?.user?.id || getClientIp(request),
      limit: 10,
      windowSeconds: 600,
    });
    if (!rl.allowed) {
      return NextResponse.json({ error: 'Too many requests. Please wait a moment.' }, { status: 429 });
    }

    const body = await request.json();
    const parsed = notificationPrefSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Invalid preferences' }, { status: 400 });
    }

    const targetEmail = (session?.user?.email || parsed.data.email || '').trim().toLowerCase();
    if (!targetEmail) {
      return NextResponse.json({ error: 'Email address is required' }, { status: 400 });
    }

    const existing = await prisma.notificationPreference.findUnique({ where: { email: targetEmail } });
    const verifyToken = existing?.isVerified ? null : crypto.randomBytes(24).toString('hex');
    const unsubscribeToken = existing?.unsubscribeToken || crypto.randomBytes(24).toString('hex');
    const isVerified = Boolean(existing?.isVerified || session?.user?.emailVerified);

    const saved = await prisma.notificationPreference.upsert({
      where: { email: targetEmail },
      update: {
        userId: session?.user?.id || existing?.userId || null,
        frequency: parsed.data.frequency,
        notifyNewPosts: parsed.data.notifyNewPosts,
        notifySpecialTopics: parsed.data.notifySpecialTopics,
        notifyWeeklyTrend: parsed.data.notifyWeeklyTrend,
        notifyFeatured: parsed.data.notifyFeatured,
        followedCategories: parsed.data.followedCategories,
        ...(verifyToken && !isVerified ? { verifyToken } : {}),
        isVerified,
      },
      create: {
        userId: session?.user?.id || null,
        email: targetEmail,
        isVerified,
        verifyToken,
        unsubscribeToken,
        frequency: parsed.data.frequency,
        notifyNewPosts: parsed.data.notifyNewPosts,
        notifySpecialTopics: parsed.data.notifySpecialTopics,
        notifyWeeklyTrend: parsed.data.notifyWeeklyTrend,
        notifyFeatured: parsed.data.notifyFeatured,
        followedCategories: parsed.data.followedCategories,
      },
    });

    let verificationSent = false;
    if (!saved.isVerified && saved.verifyToken) {
      const { appUrl, appName } = getAppConfig();
      const verifyUrl = `${appUrl}/notifications/verify?token=${saved.verifyToken}`;
      const unsubscribeUrl = `${appUrl}/notifications/unsubscribe?token=${saved.unsubscribeToken}`;
      await sendDeduplicatedEmail({
        to: saved.email,
        subject: `Verify your ${appName} email subscription`,
        html: buildVerificationEmailHtml({ verifyUrl, unsubscribeUrl }),
        notificationType: 'VERIFY',
        referenceKey: saved.verifyToken,
      });
      verificationSent = true;
    }

    return NextResponse.json({
      preference: saved,
      verificationSent,
      message: saved.isVerified
        ? 'Notification preferences saved.'
        : 'Preferences saved. Please check your inbox to verify your email address.',
    });
  } catch {
    return NextResponse.json({ error: 'Unable to save notification preferences' }, { status: 500 });
  }
}
