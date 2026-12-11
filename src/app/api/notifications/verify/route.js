import { NextResponse } from 'next/server';
import prisma from '@/lib/db';

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const token = searchParams.get('token')?.trim();
  if (!token) {
    return NextResponse.json({ error: 'Verification token is missing' }, { status: 400 });
  }

  const pref = await prisma.notificationPreference.findUnique({ where: { verifyToken: token } });
  if (!pref) {
    return NextResponse.json({ error: 'Verification link is invalid or already used' }, { status: 404 });
  }

  await prisma.notificationPreference.update({
    where: { id: pref.id },
    data: { isVerified: true, verifyToken: null },
  });

  return NextResponse.json({ ok: true, email: pref.email });
}
