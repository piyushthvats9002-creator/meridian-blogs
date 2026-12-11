import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import prisma from '@/lib/db';
import { requireAdmin } from '@/lib/auth';
import { slugify } from '@/lib/reading-time';

export async function GET() {
  try {
    await requireAdmin();
    const categories = await prisma.category.findMany({
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
      include: { _count: { select: { articles: true } } },
    });
    return NextResponse.json({ categories });
  } catch (err) {
    return NextResponse.json({ error: err.message || 'Unauthorized' }, { status: err.status || 500 });
  }
}

export async function POST(request) {
  try {
    await requireAdmin();
    const body = await request.json();
    const name = String(body?.name || '').trim();
    const description = String(body?.description || '').trim();
    if (name.length < 2 || description.length < 5) {
      return NextResponse.json({ error: 'Name and description are required' }, { status: 400 });
    }

    const slug = slugify(body?.slug || name);
    const category = await prisma.category.create({
      data: {
        name,
        slug,
        description,
        icon: String(body?.icon || 'BookOpen'),
        accentColor: String(body?.accentColor || '#1d4ed8'),
        isSpecialTopic: Boolean(body?.isSpecialTopic),
        sortOrder: Number.parseInt(body?.sortOrder || '50', 10) || 50,
      },
    });

    revalidatePath('/categories');
    revalidatePath('/special-topics');
    return NextResponse.json({ category }, { status: 201 });
  } catch (err) {
    return NextResponse.json({ error: err.message || 'Could not create category' }, { status: err.status || 500 });
  }
}

export async function DELETE(request) {
  try {
    await requireAdmin();
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    if (!id) return NextResponse.json({ error: 'Missing category id' }, { status: 400 });

    const count = await prisma.article.count({ where: { categoryId: id } });
    if (count > 0) {
      return NextResponse.json(
        { error: 'Reassign or delete articles in this category before deleting it.' },
        { status: 409 }
      );
    }

    await prisma.category.delete({ where: { id } });
    revalidatePath('/categories');
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json({ error: err.message || 'Could not delete category' }, { status: err.status || 500 });
  }
}
