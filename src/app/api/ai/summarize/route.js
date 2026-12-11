import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { getServerSession } from '@/lib/auth';
import { summarizeRequestSchema } from '@/lib/validators';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';
import { preprocessTextForAI } from '@/lib/preprocess';
import { getAiConfig } from '@/lib/env';
import { buildSummarizePrompt } from '@/lib/ai/prompts';
import { AiServiceError, generateAiCompletion, parseAiJson } from '@/lib/ai/client';

export async function POST(request) {
  try {
    const body = await request.json();
    const parsed = summarizeRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Invalid request' }, { status: 400 });
    }

    const { articleId, mode, locale } = parsed.data;

    const article = await prisma.article.findFirst({
      where: { id: articleId, status: 'PUBLISHED' },
      select: {
        id: true,
        title: true,
        contentText: true,
        updatedAt: true,
        category: { select: { name: true } },
      },
    });

    if (!article) {
      return NextResponse.json({ error: 'Article not found' }, { status: 404 });
    }

    // 1. Check PostgreSQL cache first — zero tokens spent if article has not changed!
    const cached = await prisma.aiSummaryCache.findUnique({
      where: { articleId_mode_locale: { articleId, mode, locale } },
    });

    if (cached && cached.articleUpdatedAt.getTime() === article.updatedAt.getTime()) {
      prisma.aiUsageLog
        .create({
          data: {
            feature: 'SUMMARIZE',
            provider: 'cache',
            model: cached.modelUsed,
            cached: true,
            success: true,
            latencyMs: 5,
          },
        })
        .catch(() => {});

      return NextResponse.json({
        data: cached.responseJson,
        cached: true,
        model: cached.modelUsed,
      });
    }

    // 2. Rate-limit live AI generation
    const session = await getServerSession();
    const identifier = session?.user?.id || getClientIp(request);
    const rl = await checkRateLimit({
      bucket: 'ai-summarize',
      identifier,
      limit: session?.user ? 20 : 8,
      windowSeconds: 600,
    });
    if (!rl.allowed) {
      return NextResponse.json(
        { error: 'Rate limit reached for AI summaries. Please try again in a few minutes.' },
        { status: 429 }
      );
    }

    // 3. Server-side preprocessing & prompt build
    const aiCfg = getAiConfig();
    const cleanContent = preprocessTextForAI(article.contentText, { maxChars: aiCfg.maxArticleChars });
    const prompt = buildSummarizePrompt({
      title: article.title,
      category: article.category.name,
      content: cleanContent,
      mode,
      locale,
    });

    const result = await generateAiCompletion({
      feature: 'SUMMARIZE',
      systemInstruction: prompt.systemInstruction,
      userPrompt: prompt.userPrompt,
      maxOutputTokens: mode === 'DETAILED' ? 1100 : 650,
      expectJson: true,
    });

    const structured = parseAiJson(result.text);

    await prisma.aiSummaryCache.upsert({
      where: { articleId_mode_locale: { articleId, mode, locale } },
      update: {
        articleUpdatedAt: article.updatedAt,
        responseJson: structured,
        modelUsed: `${result.provider}:${result.model}`,
      },
      create: {
        articleId,
        articleUpdatedAt: article.updatedAt,
        mode,
        locale,
        responseJson: structured,
        modelUsed: `${result.provider}:${result.model}`,
      },
    });

    return NextResponse.json({
      data: structured,
      cached: false,
      model: `${result.provider}:${result.model}`,
    });
  } catch (err) {
    if (err instanceof AiServiceError) {
      return NextResponse.json(
        { error: err.message, code: err.code, retryAfter: err.retryAfter },
        { status: err.status }
      );
    }
    return NextResponse.json({ error: 'Unable to generate summary right now.' }, { status: 500 });
  }
}
