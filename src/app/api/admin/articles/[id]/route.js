import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import prisma from '@/lib/db';
import { requireAdmin } from '@/lib/auth';
import { updateArticleSchema } from '@/lib/validators';
import { extractTextFromTiptap } from '@/lib/preprocess';
import { calculateReadingStats } from '@/lib/reading-time';

export async function GET(_request, context) {
  try {
    await requireAdmin();
    const { id } = await context.params;
    const article = await prisma.article.findUnique({
      where: { id },
      include: {
        category: true,
        tags: { include: { tag: true } },
        metrics: true,
      },
    });
    if (!article) return NextResponse.json({ error: 'Article not found' }, { status: 404 });
    return NextResponse.json({ article });
  } catch (err) {
    return NextResponse.json({ error: err.message || 'Unauthorized' }, { status: err.status || 500 });
  }
}

export async function PATCH(request, context) {
  try {
    await requireAdmin();
    const { id } = await context.params;
    const existing = await prisma.article.findUnique({
      where: { id },
      include: { category: true },
    });
    if (!existing) return NextResponse.json({ error: 'Article not found' }, { status: 404 });

    const body = await request.json();
    const parsed = updateArticleSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Validation failed' },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const updatePayload = {};

    const directFields = [
      'title', 'subtitle', 'slug', 'excerpt', 'coverImageUrl', 'coverImageAlt',
      'coverCaption', 'categoryId', 'status', 'isFeatured', 'isEditorsPick',
      'language', 'referencesJson', 'glossaryJson', 'timelineJson', 'seoTitle', 'seoDescription',
    ];
    for (const field of directFields) {
      if (data[field] !== undefined) updatePayload[field] = data[field];
    }

    if (data.contentJson) {
      const contentText = extractTextFromTiptap(data.contentJson);
      const { wordCount, readingTimeMin } = calculateReadingStats(contentText);
      updatePayload.contentJson = data.contentJson;
      updatePayload.contentText = contentText;
      updatePayload.wordCount = wordCount;
      updatePayload.readingTimeMin = readingTimeMin;
    }

    if (data.status === 'PUBLISHED' && !existing.publishedAt) {
      updatePayload.publishedAt = new Date();
      updatePayload.scheduledFor = null;
    }
    if (data.status === 'SCHEDULED' && data.scheduledFor) {
      updatePayload.scheduledFor = new Date(data.scheduledFor);
    }

    const updated = await prisma.article.update({
      where: { id },
      data: {
        ...updatePayload,
        ...(Array.isArray(data.tagIds)
          ? {
              tags: {
                deleteMany: {},
                create: data.tagIds.map((tagId) => ({ tagId })),
              },
            }
          : {}),
      },
      include: { category: true, tags: { include: { tag: true } } },
    });

    revalidatePath('/');
    revalidatePath('/explore');
    revalidatePath('/trending');
    revalidatePath(`/categories/${existing.category.slug}`);
    revalidatePath(`/categories/${updated.category.slug}`);
    revalidatePath(`/blog/${existing.slug}`);
    revalidatePath(`/blog/${updated.slug}`);

    return NextResponse.json({ article: updated });
  } catch (err) {
    return NextResponse.json({ error: err.message || 'Unable to update article' }, { status: err.status || 500 });
  }
}

export async function DELETE(_request, context) {
  try {
    await requireAdmin();
    const { id } = await context.params;
    const deleted = await prisma.article.delete({
      where: { id },
      include: { category: true },
    });

    revalidatePath('/');
    revalidatePath('/explore');
    revalidatePath('/trending');
    revalidatePath(`/categories/${deleted.category.slug}`);
    revalidatePath(`/blog/${deleted.slug}`);

    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json({ error: err.message || 'Unable to delete article' }, { status: err.status || 500 });
  }
}
