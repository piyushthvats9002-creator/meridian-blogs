import { NextResponse } from 'next/server';
import { LOCALE_COOKIE_NAME, resolveLocale } from '@/lib/i18n';

export async function POST(request) {
  try {
    const body = await request.json();
    const locale = resolveLocale(body?.locale);
    const response = NextResponse.json({ ok: true, locale });
    response.cookies.set(LOCALE_COOKIE_NAME, locale, {
      httpOnly: false,
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 365,
    });
    return response;
  } catch {
    return NextResponse.json({ error: 'Invalid locale payload' }, { status: 400 });
  }
}
