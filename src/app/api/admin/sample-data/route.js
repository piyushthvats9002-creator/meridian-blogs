import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import prisma from '@/lib/db';
import { requireAdmin } from '@/lib/auth';

/**
 * Deletes all seeded demo records (`isSample: true`) cleanly so the admin
 * can start fresh with 100% genuine editorial content and real analytics.
 */
export async function DELETE() {
  try {
    await requireAdmin();

    const [articles, comments, bookmarks, aiLogs, dailyFacts, prefs, users] =
      await prisma.$transaction([
        prisma.article.deleteMany({ where: { isSample: true } }),
        prisma.comment.deleteMany({ where: { isSample: true } }),
        prisma.bookmark.deleteMany({ where: { isSample: true } }),
        prisma.aiUsageLog.deleteMany({ where: { isSample: true } }),
        prisma.dailyFact.deleteMany({ where: { isSample: true } }),
        prisma.notificationPreference.deleteMany({ where: { isSample: true } }),
        prisma.user.deleteMany({ where: { isSample: true, role: 'USER' } }),
      ]);

    revalidatePath('/');
    revalidatePath('/explore');
    revalidatePath('/trending');
    revalidatePath('/discover');

    return NextResponse.json({
      ok: true,
      removed: {
        articles: articles.count,
        comments: comments.count,
        bookmarks: bookmarks.count,
        aiLogs: aiLogs.count,
        dailyFacts: dailyFacts.count,
        notificationPrefs: prefs.count,
        sampleUsers: users.count,
      },
    });
  } catch (err) {
    return NextResponse.json({ error: err.message || 'Unable to clear sample data' }, { status: err.status || 500 });
  }
}
