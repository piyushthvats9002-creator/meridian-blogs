import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { requireUser } from '@/lib/auth';

export async function POST(_request, context) {
  try {
    const session = await requireUser();
    const { id: categoryId } = await context.params;

    const existing = await prisma.categoryFollow.findUnique({
      where: { userId_categoryId: { userId: session.user.id, categoryId } },
    });

    let following = false;
    if (existing) {
      await prisma.categoryFollow.delete({
        where: { userId_categoryId: { userId: session.user.id, categoryId } },
      });
    } else {
      await prisma.categoryFollow.create({
        data: { userId: session.user.id, categoryId },
      });
      following = true;
    }

    return NextResponse.json({ following });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || 'Unable to update followed category' },
      { status: err.status || 500 }
    );
  }
}
