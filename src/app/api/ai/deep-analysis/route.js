import { NextResponse } from 'next/server';
import { getServerSession } from '@/lib/auth';
import { deepAnalysisRequestSchema } from '@/lib/validators';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';
import { preprocessTextForAI } from '@/lib/preprocess';
import { getAiConfig } from '@/lib/env';
import { buildDeepAnalysisPrompt } from '@/lib/ai/prompts';
import { AiServiceError, generateAiCompletion, parseAiJson } from '@/lib/ai/client';

// Lightweight server-memory cache for repeated identical topics within the same instance
const topicCache = new Map();

export async function POST(request) {
  try {
    const body = await request.json();
    const parsed = deepAnalysisRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Invalid topic' }, { status: 400 });
    }

    const topic = preprocessTextForAI(parsed.data.topic, { maxChars: 220 });
    const focusArea = parsed.data.focusArea
      ? preprocessTextForAI(parsed.data.focusArea, { maxChars: 140 })
      : '';
    const { depth, locale } = parsed.data;

    const cacheKey = `${topic.toLowerCase()}|${focusArea.toLowerCase()}|${depth}|${locale}`;
    const hit = topicCache.get(cacheKey);
    if (hit && Date.now() - hit.createdAt < 1000 * 60 * 60 * 6) {
      return NextResponse.json({ report: hit.report, cached: true, model: hit.model });
    }

    const session = await getServerSession();
    const identifier = session?.user?.id || getClientIp(request);
    const rl = await checkRateLimit({
      bucket: 'ai-deep-analysis',
      identifier,
      limit: session?.user ? 10 : 4,
      windowSeconds: 900,
    });
    if (!rl.allowed) {
      return NextResponse.json(
        { error: 'Deep Analysis rate limit reached. Please wait a few minutes before running another report.' },
        { status: 429 }
      );
    }

    const aiCfg = getAiConfig();
    const prompt = buildDeepAnalysisPrompt({ topic, focusArea, depth, locale });
    const result = await generateAiCompletion({
      feature: 'DEEP_ANALYSIS',
      systemInstruction: prompt.systemInstruction,
      userPrompt: prompt.userPrompt,
      maxOutputTokens: aiCfg.deepAnalysisMaxTokens,
      expectJson: true,
    });

    const report = parseAiJson(result.text);
    const modelLabel = `${result.provider}:${result.model}`;

    topicCache.set(cacheKey, { report, model: modelLabel, createdAt: Date.now() });
    if (topicCache.size > 100) {
      const oldestKey = topicCache.keys().next().value;
      if (oldestKey) topicCache.delete(oldestKey);
    }

    return NextResponse.json({ report, cached: false, model: modelLabel });
  } catch (err) {
    if (err instanceof AiServiceError) {
      return NextResponse.json(
        { error: err.message, code: err.code, retryAfter: err.retryAfter },
        { status: err.status }
      );
    }
    return NextResponse.json({ error: 'Unable to generate Deep Analysis report.' }, { status: 500 });
  }
}
