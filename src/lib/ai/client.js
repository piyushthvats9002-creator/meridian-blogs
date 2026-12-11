import { GoogleGenAI } from '@google/genai';
import prisma from '@/lib/db';
import { getAiConfig } from '@/lib/env';
import { estimateTokenCount, preprocessTextForAI } from '@/lib/preprocess';

/**
 * Centralized server-only AI provider router.
 * Supports Google Gemini (primary), Groq (fallback), and OpenRouter (optional fallback).
 * Never exposes API keys to the browser; logs anonymized token/latency stats to AiUsageLog.
 */

export class AiServiceError extends Error {
  constructor(message, { code = 'AI_ERROR', status = 500, retryAfter = null } = {}) {
    super(message);
    this.name = 'AiServiceError';
    this.code = code;
    this.status = status;
    this.retryAfter = retryAfter;
  }
}

async function callGemini({ model, systemInstruction, userPrompt, maxOutputTokens, expectJson }) {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new AiServiceError('GEMINI_API_KEY is not configured', {
      code: 'NOT_CONFIGURED',
      status: 503,
    });
  }

  const ai = new GoogleGenAI({ apiKey });
  const response = await ai.models.generateContent({
    model,
    contents: userPrompt,
    config: {
      systemInstruction,
      maxOutputTokens,
      temperature: expectJson ? 0.25 : 0.4,
      ...(expectJson ? { responseMimeType: 'application/json' } : {}),
    },
  });

  const text = response?.text?.trim() || '';
  if (!text) {
    throw new AiServiceError('Empty response from Gemini', { code: 'EMPTY_RESPONSE', status: 502 });
  }

  return {
    text,
    provider: 'gemini',
    model,
    promptTokens: response?.usageMetadata?.promptTokenCount || estimateTokenCount(systemInstruction + userPrompt),
    completionTokens: response?.usageMetadata?.candidatesTokenCount || estimateTokenCount(text),
  };
}

async function callOpenAiCompatible({
  provider,
  baseUrl,
  apiKey,
  model,
  systemInstruction,
  userPrompt,
  maxOutputTokens,
  expectJson,
  extraHeaders = {},
}) {
  if (!apiKey) {
    throw new AiServiceError(`${provider.toUpperCase()} API key is not configured`, {
      code: 'NOT_CONFIGURED',
      status: 503,
    });
  }

  const res = await fetch(`${baseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
      ...extraHeaders,
    },
    body: JSON.stringify({
      model,
      temperature: expectJson ? 0.25 : 0.4,
      max_tokens: maxOutputTokens,
      ...(expectJson ? { response_format: { type: 'json_object' } } : {}),
      messages: [
        { role: 'system', content: systemInstruction },
        { role: 'user', content: userPrompt },
      ],
    }),
  });

  if (res.status === 429) {
    const retryAfter = Number.parseInt(res.headers.get('retry-after') || '60', 10);
    throw new AiServiceError(`${provider} rate limit exceeded`, {
      code: 'QUOTA_EXCEEDED',
      status: 429,
      retryAfter,
    });
  }

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new AiServiceError(`${provider} error (${res.status}): ${errText.slice(0, 160)}`, {
      code: 'PROVIDER_ERROR',
      status: res.status >= 500 ? 503 : 502,
    });
  }

  const data = await res.json();
  const text = data?.choices?.[0]?.message?.content?.trim() || '';
  if (!text) {
    throw new AiServiceError(`Empty response from ${provider}`, { code: 'EMPTY_RESPONSE', status: 502 });
  }

  return {
    text,
    provider,
    model,
    promptTokens: data?.usage?.prompt_tokens || estimateTokenCount(systemInstruction + userPrompt),
    completionTokens: data?.usage?.completion_tokens || estimateTokenCount(text),
  };
}

function getProviderChain() {
  const cfg = getAiConfig();
  const chain = [];

  const add = (provider, model) => {
    if (!provider || !model) return;
    if (provider === 'gemini' && cfg.hasGemini) chain.push({ provider, model });
    if (provider === 'groq' && cfg.hasGroq) chain.push({ provider, model });
    if (provider === 'openrouter' && cfg.hasOpenRouter) chain.push({ provider, model });
  };

  add(cfg.primaryProvider, cfg.primaryModel);
  if (cfg.fallbackProvider !== cfg.primaryProvider) {
    add(cfg.fallbackProvider, cfg.fallbackModel);
  }
  if (cfg.hasOpenRouter && !chain.some((c) => c.provider === 'openrouter')) {
    add('openrouter', 'openrouter/free');
  }

  return chain;
}

async function invokeSingleProvider(target, payload) {
  if (target.provider === 'gemini') {
    try {
      return await callGemini({ ...payload, model: target.model });
    } catch (err) {
      const msg = String(err?.message || '');
      if (err?.status === 429 || msg.includes('429') || msg.toLowerCase().includes('quota') || msg.toLowerCase().includes('rate')) {
        throw new AiServiceError('Gemini free-tier rate limit reached', {
          code: 'QUOTA_EXCEEDED',
          status: 429,
          retryAfter: 60,
        });
      }
      throw err;
    }
  }

  if (target.provider === 'groq') {
    return callOpenAiCompatible({
      ...payload,
      provider: 'groq',
      baseUrl: 'https://api.groq.com/openai/v1',
      apiKey: process.env.GROQ_API_KEY?.trim(),
      model: target.model,
    });
  }

  if (target.provider === 'openrouter') {
    return callOpenAiCompatible({
      ...payload,
      provider: 'openrouter',
      baseUrl: 'https://openrouter.ai/api/v1',
      apiKey: process.env.OPENROUTER_API_KEY?.trim(),
      model: target.model,
      extraHeaders: {
        'HTTP-Referer': process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000',
        'X-Title': process.env.NEXT_PUBLIC_APP_NAME || 'Meridian',
      },
    });
  }

  throw new AiServiceError(`Unsupported AI provider: ${target.provider}`, { code: 'INVALID_PROVIDER', status: 500 });
}

/**
 * Safely parses JSON returned by an LLM (strips accidental markdown code fences if present).
 * @param {string} raw
 * @returns {object}
 */
export function parseAiJson(raw) {
  const cleaned = String(raw || '')
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/, '')
    .trim();
  return JSON.parse(cleaned);
}

/**
 * Executes an AI completion through the configured primary → fallback chain,
 * logging usage telemetry cleanly to PostgreSQL.
 */
export async function generateAiCompletion({
  feature,
  systemInstruction,
  userPrompt,
  maxOutputTokens,
  expectJson = false,
}) {
  const cfg = getAiConfig();
  const chain = getProviderChain();

  if (chain.length === 0) {
    throw new AiServiceError(
      'No AI API key configured. Add GEMINI_API_KEY or GROQ_API_KEY in .env.local to enable AI tools.',
      { code: 'NOT_CONFIGURED', status: 503 }
    );
  }

  const normalizedPrompt = preprocessTextForAI(userPrompt, { maxChars: cfg.maxArticleChars + 2500 });
  const tokenLimit = maxOutputTokens || cfg.maxOutputTokens;
  let lastError = null;

  for (const target of chain) {
    const start = Date.now();
    try {
      const result = await invokeSingleProvider(target, {
        systemInstruction,
        userPrompt: normalizedPrompt,
        maxOutputTokens: tokenLimit,
        expectJson,
      });

      const latencyMs = Date.now() - start;
      prisma.aiUsageLog
        .create({
          data: {
            feature,
            provider: result.provider,
            model: result.model,
            promptTokens: result.promptTokens,
            completionTokens: result.completionTokens,
            cached: false,
            success: true,
            latencyMs,
          },
        })
        .catch(() => {});

      return result;
    } catch (err) {
      lastError = err;
      const latencyMs = Date.now() - start;
      prisma.aiUsageLog
        .create({
          data: {
            feature,
            provider: target.provider,
            model: target.model,
            cached: false,
            success: false,
            errorCode: err?.code || 'ERROR',
            latencyMs,
          },
        })
        .catch(() => {});
    }
  }

  if (lastError instanceof AiServiceError) {
    throw lastError;
  }

  throw new AiServiceError('AI providers are temporarily unavailable. Please try again shortly.', {
    code: 'QUOTA_EXCEEDED',
    status: 503,
    retryAfter: 60,
  });
}
