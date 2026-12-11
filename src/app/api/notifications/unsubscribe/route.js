import { NextResponse } from 'next/server';
import prisma from '@/lib/db';

async function handleUnsubscribe(token) {
  if (!token) {
    return NextResponse.json({ error: 'Unsubscribe token is required' }, { status: 400 });
  }

  const pref = await prisma.notificationPreference.findUnique({
    where: { unsubscribeToken: token },
  });
  if (!pref) {
    return NextResponse.json({ error: 'Unsubscribe link not found' }, { status: 404 });
  }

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

  return NextResponse.json({ ok: true, email: pref.email });
}

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  return handleUnsubscribe(searchParams.get('token')?.trim());
}

export async function POST(request) {
  const body = await request.json().catch(() => ({}));
  return handleUnsubscribe(String(body?.token || '').trim());
}
