import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';
import { getServerSession } from '@/lib/auth';
import { preprocessTextForAI } from '@/lib/preprocess';
import { buildTranslationPrompt } from '@/lib/ai/prompts';
import { AiServiceError, generateAiCompletion, parseAiJson } from '@/lib/ai/client';
import { resolveLocale } from '@/lib/i18n';

export async function POST(request) {
  try {
    const body = await request.json();
    const articleId = String(body?.articleId || '');
    const targetLocale = resolveLocale(body?.locale);

    if (!articleId) {
      return NextResponse.json({ error: 'Missing articleId' }, { status: 400 });
    }

    const article = await prisma.article.findFirst({
      where: { id: articleId, status: 'PUBLISHED' },
      select: {
        id: true,
        title: true,
        subtitle: true,
        excerpt: true,
        language: true,
        contentText: true,
        updatedAt: true,
      },
    });

    if (!article) {
      return NextResponse.json({ error: 'Article not found' }, { status: 404 });
    }

    if (article.language === targetLocale) {
      return NextResponse.json({ isOriginal: true, locale: targetLocale });
    }

    const existing = await prisma.articleTranslation.findUnique({
      where: { articleId_locale: { articleId, locale: targetLocale } },
    });
    if (existing && existing.sourceUpdated.getTime() === article.updatedAt.getTime()) {
      return NextResponse.json({ translation: existing, cached: true });
    }

    const session = await getServerSession();
    const rl = await checkRateLimit({
      bucket: 'ai-translate',
      identifier: session?.user?.id || getClientIp(request),
      limit: 6,
      windowSeconds: 900,
    });
    if (!rl.allowed) {
      return NextResponse.json({ error: 'Translation rate limit reached.' }, { status: 429 });
    }

    const prompt = buildTranslationPrompt({
      title: article.title,
      subtitle: article.subtitle,
      excerpt: article.excerpt,
      plainText: preprocessTextForAI(article.contentText, { maxChars: 11000 }),
      targetLocale,
    });

    const result = await generateAiCompletion({
      feature: 'TRANSLATE',
      systemInstruction: prompt.systemInstruction,
      userPrompt: prompt.userPrompt,
      maxOutputTokens: 2000,
      expectJson: true,
    });

    const translated = parseAiJson(result.text);
    const contentJson = {
      type: 'doc',
      content: (translated.paragraphs || []).map((p) => ({
        type: 'paragraph',
        content: [{ type: 'text', text: String(p) }],
      })),
    };

    const saved = await prisma.articleTranslation.upsert({
      where: { articleId_locale: { articleId, locale: targetLocale } },
      update: {
        title: translated.title || article.title,
        subtitle: translated.subtitle || article.subtitle,
        excerpt: translated.excerpt || article.excerpt,
        contentJson,
        isAiTranslated: true,
        sourceUpdated: article.updatedAt,
      },
      create: {
        articleId,
        locale: targetLocale,
        title: translated.title || article.title,
        subtitle: translated.subtitle || article.subtitle,
        excerpt: translated.excerpt || article.excerpt,
        contentJson,
        isAiTranslated: true,
        sourceUpdated: article.updatedAt,
      },
    });

    return NextResponse.json({ translation: saved, cached: false });
  } catch (err) {
    if (err instanceof AiServiceError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: err.status });
    }
    return NextResponse.json({ error: 'Translation unavailable right now.' }, { status: 500 });
  }
}
