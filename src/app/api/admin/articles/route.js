import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import prisma from '@/lib/db';
import { requireAdmin } from '@/lib/auth';
import { createArticleSchema } from '@/lib/validators';
import { extractTextFromTiptap } from '@/lib/preprocess';
import { calculateReadingStats, slugify } from '@/lib/reading-time';
import { getAppConfig } from '@/lib/env';
import { buildArticleNotificationHtml, sendDeduplicatedEmail } from '@/lib/email/mailer';

export async function GET(request) {
  try {
    await requireAdmin();
    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status') || '';

    const articles = await prisma.article.findMany({
      where: status ? { status } : {},
      orderBy: [{ updatedAt: 'desc' }],
      include: {
        category: { select: { id: true, name: true, slug: true } },
        metrics: true,
        tags: { include: { tag: true } },
      },
    });

    return NextResponse.json({ articles });
  } catch (err) {
    return NextResponse.json({ error: err.message || 'Unauthorized' }, { status: err.status || 500 });
  }
}

export async function POST(request) {
  try {
    const session = await requireAdmin();
    const body = await request.json();
    const parsed = createArticleSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Validation failed', issues: parsed.error.issues },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const baseSlug = data.slug || slugify(data.title) || `article-${Date.now()}`;
    const existingSlug = await prisma.article.findUnique({ where: { slug: baseSlug } });
    const finalSlug = existingSlug ? `${baseSlug}-${Date.now().toString(36)}` : baseSlug;

    const contentText = extractTextFromTiptap(data.contentJson);
    const { wordCount, readingTimeMin } = calculateReadingStats(contentText);
    const previewToken = crypto.randomBytes(16).toString('hex');

    const now = new Date();
    const publishedAt = data.status === 'PUBLISHED' ? now : null;
    const scheduledFor =
      data.status === 'SCHEDULED' && data.scheduledFor ? new Date(data.scheduledFor) : null;

    const article = await prisma.article.create({
      data: {
        slug: finalSlug,
        title: data.title,
        subtitle: data.subtitle || null,
        excerpt: data.excerpt,
        contentJson: data.contentJson,
        contentText,
        coverImageUrl: data.coverImageUrl || null,
        coverImageAlt: data.coverImageAlt || null,
        coverCaption: data.coverCaption || null,
        categoryId: data.categoryId,
        authorId: session.user.id,
        status: data.status,
        isFeatured: data.isFeatured,
        isEditorsPick: data.isEditorsPick,
        isSample: false,
        language: data.language,
        wordCount,
        readingTimeMin,
        previewToken,
        referencesJson: data.referencesJson || null,
        glossaryJson: data.glossaryJson || null,
        timelineJson: data.timelineJson || null,
        seoTitle: data.seoTitle || null,
        seoDescription: data.seoDescription || null,
        publishedAt,
        scheduledFor,
        tags: {
          create: (data.tagIds || []).map((tagId) => ({ tagId })),
        },
        metrics: {
          create: { isSample: false },
        },
      },
      include: { category: true },
    });

    if (article.status === 'PUBLISHED') {
      revalidatePath('/');
      revalidatePath('/explore');
      revalidatePath('/trending');
      revalidatePath(`/categories/${article.category.slug}`);
      revalidatePath(`/blog/${article.slug}`);

      // Notify instant verified subscribers asynchronously (bounded to protect daily free email quotas)
      notifyInstantSubscribers(article).catch(() => {});
    }

    return NextResponse.json({ article }, { status: 201 });
  } catch (err) {
    return NextResponse.json({ error: err.message || 'Could not create article' }, { status: err.status || 500 });
  }
}

async function notifyInstantSubscribers(article) {
  const { appUrl } = getAppConfig();
  const subscribers = await prisma.notificationPreference.findMany({
    where: {
      isVerified: true,
      frequency: 'INSTANT',
      notifyNewPosts: true,
    },
    take: 80,
  });

  for (const sub of subscribers) {
    const followsCategory =
      sub.followedCategories.length === 0 ||
      sub.followedCategories.includes(article.category.slug) ||
      (article.isFeatured && sub.notifyFeatured);

    if (!followsCategory) continue;

    await sendDeduplicatedEmail({
      to: sub.email,
      subject: `New in ${article.category.name}: ${article.title}`,
      html: buildArticleNotificationHtml({
        article,
        categoryName: article.category.name,
        articleUrl: `${appUrl}/blog/${article.slug}`,
        preferencesUrl: `${appUrl}/notifications`,
        unsubscribeUrl: `${appUrl}/notifications/unsubscribe?token=${sub.unsubscribeToken}`,
      }),
      notificationType: 'NEW_ARTICLE',
      referenceKey: article.id,
    });
  }
}
