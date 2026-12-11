import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { getAppConfig } from '@/lib/env';
import { buildWeeklyDigestHtml, sendDeduplicatedEmail } from '@/lib/email/mailer';

function verifyCronAuth(request) {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret) return false;
  const authHeader = request.headers.get('authorization') || '';
  const expected = `Bearer ${secret}`;
  if (authHeader.length !== expected.length) return false;
  return crypto.timingSafeEqual(Buffer.from(authHeader), Buffer.from(expected));
}

function getIsoWeekKey(date = new Date()) {
  const d = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((d - yearStart) / 86400000 + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

async function runWeeklyDigest(request) {
  if (!verifyCronAuth(request)) {
    return NextResponse.json({ error: 'Unauthorized cron invocation' }, { status: 401 });
  }

  const weekKey = getIsoWeekKey();
  const { appUrl, appName } = getAppConfig();

  const topArticles = await prisma.article.findMany({
    where: { status: 'PUBLISHED', isSample: false },
    orderBy: [{ metrics: { trendingScoreWeekly: 'desc' } }, { publishedAt: 'desc' }],
    take: 5,
    include: { category: { select: { name: true, slug: true } } },
  });

  if (topArticles.length === 0) {
    return NextResponse.json({ ok: true, sent: 0, note: 'No non-sample published articles to include in digest.' });
  }

  // Respect free-tier daily email caps by batching up to 250 verified subscribers per run
  const subscribers = await prisma.notificationPreference.findMany({
    where: {
      isVerified: true,
      frequency: { in: ['WEEKLY', 'DAILY'] },
      notifyWeeklyTrend: true,
    },
    take: 250,
  });

  let sent = 0;
  let skipped = 0;

  for (const sub of subscribers) {
    const res = await sendDeduplicatedEmail({
      to: sub.email,
      subject: `${appName} Weekly Knowledge Digest (${weekKey})`,
      html: buildWeeklyDigestHtml({
        articles: topArticles,
        preferencesUrl: `${appUrl}/notifications`,
        unsubscribeUrl: `${appUrl}/notifications/unsubscribe?token=${sub.unsubscribeToken}`,
      }),
      notificationType: 'WEEKLY_DIGEST',
      referenceKey: weekKey,
    });
    if (res.skipped) skipped += 1;
    else if (res.status === 'SENT' || res.status === 'CONSOLE') sent += 1;
  }

  return NextResponse.json({ ok: true, weekKey, sent, skipped });
}

export async function GET(request) {
  return runWeeklyDigest(request);
}

export async function POST(request) {
  return runWeeklyDigest(request);
}
