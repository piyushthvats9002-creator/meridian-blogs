import { NextResponse } from 'next/server';
import { getPublishedArticles } from '@/lib/queries';

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const query = searchParams.get('q') || '';
  const categorySlug = searchParams.get('category') || '';
  const tagSlug = searchParams.get('tag') || '';
  const maxMinutes = Number.parseInt(searchParams.get('maxMinutes') || '0', 10) || 0;
  const sort = searchParams.get('sort') || 'newest';
  const limit = Math.min(Number.parseInt(searchParams.get('limit') || '24', 10) || 24, 50);

  const articles = await getPublishedArticles({
    query,
    categorySlug,
    tagSlug,
    maxMinutes,
    sort,
    limit,
  });

  return NextResponse.json({ articles, count: articles.length });
}
