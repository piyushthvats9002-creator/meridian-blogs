import prisma from '@/lib/db';
import { getAppConfig } from '@/lib/env';

/**
 * Email delivery adapter supporting Brevo (300/day free), Resend (100/day, 3K/mo free),
 * and local `console` preview mode, with built-in duplicate prevention via EmailDispatchLog.
 */

function escapeHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function buildVerificationEmailHtml({ verifyUrl, unsubscribeUrl }) {
  const { appName } = getAppConfig();
  return `
    <div style="font-family:Inter,system-ui,sans-serif;max-width:580px;margin:0 auto;padding:24px;color:#14171c;background:#fcfcfa;border:1px solid #e5e3dc;border-radius:10px;">
      <p style="font-size:12px;letter-spacing:0.08em;text-transform:uppercase;color:#1d4ed8;margin:0 0 8px;">${escapeHtml(appName)}</p>
      <h1 style="font-family:Georgia,serif;font-size:24px;margin:0 0 14px;">Confirm your email notifications</h1>
      <p style="line-height:1.6;color:#4a525e;">You requested editorial updates and digests from ${escapeHtml(appName)}. Click below to verify your email address and activate your preferences.</p>
      <p style="margin:24px 0;">
        <a href="${escapeHtml(verifyUrl)}" style="display:inline-block;background:#1d4ed8;color:#ffffff;text-decoration:none;padding:12px 22px;border-radius:6px;font-weight:600;">Verify Email Address</a>
      </p>
      <p style="font-size:12px;color:#737c8a;border-top:1px solid #e5e3dc;padding-top:16px;">
        Didn't sign up? You can ignore this email or <a href="${escapeHtml(unsubscribeUrl)}" style="color:#1d4ed8;">unsubscribe immediately</a>.
      </p>
    </div>
  `;
}

export function buildArticleNotificationHtml({ article, categoryName, articleUrl, preferencesUrl, unsubscribeUrl }) {
  const { appName } = getAppConfig();
  return `
    <div style="font-family:Inter,system-ui,sans-serif;max-width:600px;margin:0 auto;padding:24px;color:#14171c;background:#fcfcfa;border:1px solid #e5e3dc;border-radius:10px;">
      <p style="font-size:12px;letter-spacing:0.08em;text-transform:uppercase;color:#1d4ed8;margin:0 0 6px;">${escapeHtml(appName)} · ${escapeHtml(categoryName)}</p>
      <h1 style="font-family:Georgia,serif;font-size:24px;line-height:1.25;margin:0 0 10px;">${escapeHtml(article.title)}</h1>
      <p style="line-height:1.65;color:#4a525e;margin:0 0 20px;">${escapeHtml(article.excerpt)}</p>
      <p style="margin:22px 0;">
        <a href="${escapeHtml(articleUrl)}" style="display:inline-block;background:#1d4ed8;color:#ffffff;text-decoration:none;padding:11px 20px;border-radius:6px;font-weight:600;">Read Full Article (${article.readingTimeMin || 4} min)</a>
      </p>
      <p style="font-size:12px;color:#737c8a;border-top:1px solid #e5e3dc;padding-top:16px;">
        <a href="${escapeHtml(preferencesUrl)}" style="color:#1d4ed8;">Manage notification preferences</a> ·
        <a href="${escapeHtml(unsubscribeUrl)}" style="color:#737c8a;">One-click unsubscribe</a>
      </p>
    </div>
  `;
}

export function buildWeeklyDigestHtml({ articles, preferencesUrl, unsubscribeUrl }) {
  const { appName, appUrl } = getAppConfig();
  const rows = articles
    .map(
      (a) => `
      <li style="margin-bottom:18px;padding-bottom:14px;border-bottom:1px solid #ebe9e2;">
        <p style="font-size:11px;text-transform:uppercase;color:#1d4ed8;margin:0 0 4px;">${escapeHtml(a.category?.name || 'Editorial')} · ${a.readingTimeMin || 4} min read</p>
        <a href="${escapeHtml(`${appUrl}/blog/${a.slug}`)}" style="font-family:Georgia,serif;font-size:18px;color:#14171c;text-decoration:none;font-weight:700;">${escapeHtml(a.title)}</a>
        <p style="font-size:14px;color:#4a525e;line-height:1.55;margin:6px 0 0;">${escapeHtml(a.excerpt)}</p>
      </li>`
    )
    .join('');

  return `
    <div style="font-family:Inter,system-ui,sans-serif;max-width:600px;margin:0 auto;padding:24px;color:#14171c;background:#fcfcfa;border:1px solid #e5e3dc;border-radius:10px;">
      <p style="font-size:12px;letter-spacing:0.08em;text-transform:uppercase;color:#1d4ed8;margin:0 0 8px;">${escapeHtml(appName)} Weekly Knowledge Digest</p>
      <h1 style="font-family:Georgia,serif;font-size:24px;margin:0 0 18px;">This Week's Trending & Featured Reading</h1>
      <ul style="list-style:none;padding:0;margin:0;">${rows}</ul>
      <p style="font-size:12px;color:#737c8a;margin-top:20px;">
        <a href="${escapeHtml(preferencesUrl)}" style="color:#1d4ed8;">Adjust frequency or pause emails</a> ·
        <a href="${escapeHtml(unsubscribeUrl)}" style="color:#737c8a;">Unsubscribe</a>
      </p>
    </div>
  `;
}

async function sendViaBrevo({ to, subject, html, fromName, fromAddress }) {
  const apiKey = process.env.BREVO_API_KEY?.trim();
  if (!apiKey) throw new Error('BREVO_API_KEY is missing');

  const res = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'api-key': apiKey,
    },
    body: JSON.stringify({
      sender: { name: fromName, email: fromAddress },
      to: [{ email: to }],
      subject,
      htmlContent: html,
    }),
  });

  if (!res.ok) {
    const err = await res.text().catch(() => '');
    throw new Error(`Brevo API error (${res.status}): ${err.slice(0, 160)}`);
  }
}

async function sendViaResend({ to, subject, html, fromName, fromAddress }) {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) throw new Error('RESEND_API_KEY is missing');

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      from: `${fromName} <${fromAddress}>`,
      to: [to],
      subject,
      html,
    }),
  });

  if (!res.ok) {
    const err = await res.text().catch(() => '');
    throw new Error(`Resend API error (${res.status}): ${err.slice(0, 160)}`);
  }
}

/**
 * Dispatches an email with automatic deduplication via EmailDispatchLog.
 */
export async function sendDeduplicatedEmail({
  to,
  subject,
  html,
  notificationType,
  referenceKey,
}) {
  const provider = (process.env.EMAIL_PROVIDER || 'console').toLowerCase();
  const fromName = process.env.EMAIL_FROM_NAME || 'Meridian Editorial';
  const fromAddress = process.env.EMAIL_FROM_ADDRESS || 'noreply@meridian.local';

  // Duplicate prevention check
  const existing = await prisma.emailDispatchLog
    .findUnique({
      where: {
        recipientEmail_notificationType_referenceKey: {
          recipientEmail: to,
          notificationType,
          referenceKey,
        },
      },
    })
    .catch(() => null);

  if (existing && (existing.status === 'SENT' || existing.status === 'CONSOLE')) {
    return { skipped: true, reason: 'already_sent' };
  }

  let status = 'SENT';
  let errorMessage = null;

  try {
    if (provider === 'brevo') {
      await sendViaBrevo({ to, subject, html, fromName, fromAddress });
    } else if (provider === 'resend') {
      await sendViaResend({ to, subject, html, fromName, fromAddress });
    } else {
      status = 'CONSOLE';
      console.log(`[Meridian Email Preview | ${notificationType}] To: ${to} | Subject: ${subject}`);
    }
  } catch (err) {
    status = 'FAILED';
    errorMessage = err?.message || 'Unknown email delivery error';
  }

  await prisma.emailDispatchLog
    .upsert({
      where: {
        recipientEmail_notificationType_referenceKey: {
          recipientEmail: to,
          notificationType,
          referenceKey,
        },
      },
      update: { status, errorMessage, provider, sentAt: new Date() },
      create: {
        recipientEmail: to,
        notificationType,
        referenceKey,
        provider,
        status,
        errorMessage,
      },
    })
    .catch(() => {});

  return { skipped: false, status, provider, errorMessage };
}
