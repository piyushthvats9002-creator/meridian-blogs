/**
 * Centralized server-only environment inspector.
 * Reports capability availability without ever exposing secret values.
 */

export function getAppConfig() {
  return {
    appName: process.env.NEXT_PUBLIC_APP_NAME || 'Meridian',
    appTagline:
      process.env.NEXT_PUBLIC_APP_TAGLINE ||
      'Deep Reading, Verified Knowledge & AI-Assisted Inquiry',
    appUrl: (process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000').replace(/\/$/, ''),
  };
}

export function getAiConfig() {
  return {
    primaryProvider: (process.env.AI_PRIMARY_PROVIDER || 'gemini').toLowerCase(),
    primaryModel: process.env.AI_PRIMARY_MODEL || 'gemini-2.5-flash',
    fallbackProvider: (process.env.AI_FALLBACK_PROVIDER || 'groq').toLowerCase(),
    fallbackModel: process.env.AI_FALLBACK_MODEL || 'openai/gpt-oss-20b',
    maxArticleChars: Number.parseInt(process.env.AI_MAX_ARTICLE_CHARS || '14000', 10),
    maxQuestionChars: Number.parseInt(process.env.AI_MAX_QUESTION_CHARS || '600', 10),
    maxOutputTokens: Number.parseInt(process.env.AI_MAX_OUTPUT_TOKENS || '1200', 10),
    deepAnalysisMaxTokens: Number.parseInt(
      process.env.AI_DEEP_ANALYSIS_MAX_TOKENS || '2400',
      10
    ),
    hasGemini: Boolean(process.env.GEMINI_API_KEY?.trim()),
    hasGroq: Boolean(process.env.GROQ_API_KEY?.trim()),
    hasOpenRouter: Boolean(process.env.OPENROUTER_API_KEY?.trim()),
  };
}

export function getServiceStatus() {
  const ai = getAiConfig();
  return {
    databaseConfigured: Boolean(process.env.DATABASE_URL?.trim()),
    authConfigured: Boolean(process.env.BETTER_AUTH_SECRET?.trim()),
    googleOAuthConfigured: Boolean(
      process.env.GOOGLE_CLIENT_ID?.trim() && process.env.GOOGLE_CLIENT_SECRET?.trim()
    ),
    aiConfigured: ai.hasGemini || ai.hasGroq || ai.hasOpenRouter,
    aiPrimaryProvider: ai.primaryProvider,
    aiFallbackConfigured:
      (ai.fallbackProvider === 'groq' && ai.hasGroq) ||
      (ai.fallbackProvider === 'openrouter' && ai.hasOpenRouter) ||
      (ai.fallbackProvider === 'gemini' && ai.hasGemini),
    emailProvider: (process.env.EMAIL_PROVIDER || 'console').toLowerCase(),
    emailLiveConfigured:
      (process.env.EMAIL_PROVIDER === 'brevo' && Boolean(process.env.BREVO_API_KEY?.trim())) ||
      (process.env.EMAIL_PROVIDER === 'resend' && Boolean(process.env.RESEND_API_KEY?.trim())),
    cloudinaryConfigured: Boolean(
      process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME?.trim() &&
        process.env.CLOUDINARY_API_KEY?.trim() &&
        process.env.CLOUDINARY_API_SECRET?.trim()
    ),
    redisConfigured: Boolean(
      process.env.UPSTASH_REDIS_REST_URL?.trim() &&
        process.env.UPSTASH_REDIS_REST_TOKEN?.trim()
    ),
  };
}
