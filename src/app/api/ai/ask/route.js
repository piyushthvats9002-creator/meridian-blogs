import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { getServerSession } from '@/lib/auth';
import { askAiRequestSchema } from '@/lib/validators';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';
import { preprocessTextForAI } from '@/lib/preprocess';
import { getAiConfig } from '@/lib/env';
import { buildAskAiPrompt } from '@/lib/ai/prompts';
import { AiServiceError, generateAiCompletion } from '@/lib/ai/client';

export async function POST(request) {
  try {
    const body = await request.json();
    const parsed = askAiRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Invalid question' }, { status: 400 });
    }

    const session = await getServerSession();
    const identifier = session?.user?.id || getClientIp(request);
    const rl = await checkRateLimit({
      bucket: 'ai-ask',
      identifier,
      limit: session?.user ? 25 : 10,
      windowSeconds: 600,
    });
    if (!rl.allowed) {
      return NextResponse.json(
        { error: 'Ask AI rate limit reached. Please pause briefly before asking more questions.' },
        { status: 429 }
      );
    }

    const { articleId, question, history, locale } = parsed.data;
    const article = await prisma.article.findFirst({
      where: { id: articleId, status: 'PUBLISHED' },
      select: {
        id: true,
        title: true,
        contentText: true,
        category: { select: { name: true } },
      },
    });
    if (!article) {
      return NextResponse.json({ error: 'Article not found' }, { status: 404 });
    }

    const aiCfg = getAiConfig();
    // Server always re-normalizes authoritative DB content and user question independently.
    const cleanArticle = preprocessTextForAI(article.contentText, { maxChars: aiCfg.maxArticleChars });
    const cleanQuestion = preprocessTextForAI(question, { maxChars: aiCfg.maxQuestionChars });
    const cleanHistory = history.slice(-6).map((h) => ({
      role: h.role,
      content: preprocessTextForAI(h.content, { maxChars: 900 }),
    }));

    const prompt = buildAskAiPrompt({
      title: article.title,
      category: article.category.name,
      articleContent: cleanArticle,
      question: cleanQuestion,
      history: cleanHistory,
      locale,
    });

    const result = await generateAiCompletion({
      feature: 'ASK_AI',
      systemInstruction: prompt.systemInstruction,
      userPrompt: prompt.userPrompt,
      maxOutputTokens: Math.min(aiCfg.maxOutputTokens, 900),
      expectJson: false,
    });

    return NextResponse.json({
      answer: result.text,
      model: `${result.provider}:${result.model}`,
    });
  } catch (err) {
    if (err instanceof AiServiceError) {
      return NextResponse.json(
        { error: err.message, code: err.code, retryAfter: err.retryAfter },
        { status: err.status }
      );
    }
    return NextResponse.json({ error: 'Unable to answer right now.' }, { status: 500 });
  }
}
