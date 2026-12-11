import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  preprocessTextForAI,
  extractTextFromTiptap,
  estimateTokenCount,
} from '../src/lib/preprocess.js';
import {
  slugify,
  calculateReadingStats,
  extractTableOfContents,
} from '../src/lib/reading-time.js';
import {
  computeTrendingScores,
  createDailyVisitorHash,
} from '../src/lib/trending.js';
import { resolveLocale, SUPPORTED_LOCALES } from '../src/lib/i18n.js';
import {
  buildSummarizePrompt,
  buildAskAiPrompt,
  buildDeepAnalysisPrompt,
} from '../src/lib/ai/prompts.js';
import { createCloudinaryUploadSignature } from '../src/lib/cloudinary.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

function walkFiles(dir, result = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkFiles(full, result);
    else result.push(full);
  }
  return result;
}

test('AI prompts enforce grounding, anti-fabrication, and JSON schema contracts', () => {
  const sum = buildSummarizePrompt({
    title: 'JWST',
    category: 'Space',
    content: 'Sample content.',
    mode: 'DETAILED',
    locale: 'en',
  });
  assert.ok(sum.systemInstruction.includes('Rely ONLY on the supplied article text'));
  assert.ok(sum.userPrompt.includes('DETAILED'));

  const ask = buildAskAiPrompt({
    title: 'JWST',
    category: 'Space',
    articleContent: 'Light stretches.',
    question: 'What is redshift?',
    history: [{ role: 'user', content: 'Hi' }],
    locale: 'hi',
  });
  assert.ok(ask.systemInstruction.includes('Hindi'));
  assert.ok(ask.userPrompt.includes('What is redshift?'));

  const deep = buildDeepAnalysisPrompt({ topic: 'CRISPR', focusArea: 'Ethics', depth: 'COMPREHENSIVE' });
  assert.ok(deep.systemInstruction.includes('NEVER fabricate statistics'));
  assert.ok(deep.systemInstruction.includes('verifiedContext'));
  assert.ok(deep.systemInstruction.includes('aiSynthesis'));
});

test('Cloudinary signature fails safely when credentials are unset and signs properly when set', () => {
  const prevCloud = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
  const prevKey = process.env.CLOUDINARY_API_KEY;
  const prevSecret = process.env.CLOUDINARY_API_SECRET;

  delete process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
  delete process.env.CLOUDINARY_API_KEY;
  delete process.env.CLOUDINARY_API_SECRET;
  const unset = createCloudinaryUploadSignature();
  assert.equal(unset.configured, false);

  process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME = 'demo-cloud';
  process.env.CLOUDINARY_API_KEY = '123456';
  process.env.CLOUDINARY_API_SECRET = 'super-secret';
  const signed = createCloudinaryUploadSignature();
  assert.equal(signed.configured, true);
  assert.equal(signed.signature.length, 40);
  assert.ok(signed.uploadUrl.includes('demo-cloud'));

  if (prevCloud !== undefined) process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME = prevCloud;
  else delete process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
  if (prevKey !== undefined) process.env.CLOUDINARY_API_KEY = prevKey;
  else delete process.env.CLOUDINARY_API_KEY;
  if (prevSecret !== undefined) process.env.CLOUDINARY_API_SECRET = prevSecret;
  else delete process.env.CLOUDINARY_API_SECRET;
});

test('Every /api/admin/* route strictly imports and calls requireAdmin() server-side', () => {
  const adminApiDir = path.join(rootDir, 'src/app/api/admin');
  const routeFiles = walkFiles(adminApiDir).filter((f) => f.endsWith('route.js'));
  assert.ok(routeFiles.length >= 8, 'Expected at least 8 admin API routes');

  for (const file of routeFiles) {
    const src = fs.readFileSync(file, 'utf8');
    assert.ok(src.includes('requireAdmin'), `Missing requireAdmin import in ${file}`);
    assert.ok(src.includes('await requireAdmin()'), `Missing await requireAdmin() call in ${file}`);
  }
});

test('Every /api/cron/* route verifies CRON_SECRET with timingSafeEqual', () => {
  const cronDir = path.join(rootDir, 'src/app/api/cron');
  const routeFiles = walkFiles(cronDir).filter((f) => f.endsWith('route.js'));
  assert.ok(routeFiles.length >= 2);
  for (const file of routeFiles) {
    const src = fs.readFileSync(file, 'utf8');
    assert.ok(src.includes('CRON_SECRET'), `Missing CRON_SECRET in ${file}`);
    assert.ok(src.includes('timingSafeEqual'), `Missing timingSafeEqual in ${file}`);
  }
});

test('No secret API keys are leaked via NEXT_PUBLIC_ anywhere in src/', () => {
  const allSrc = walkFiles(path.join(rootDir, 'src'));
  const forbidden = [
    'NEXT_PUBLIC_GEMINI',
    'NEXT_PUBLIC_GROQ',
    'NEXT_PUBLIC_OPENROUTER',
    'NEXT_PUBLIC_DATABASE_URL',
    'NEXT_PUBLIC_BETTER_AUTH_SECRET',
    'NEXT_PUBLIC_CLOUDINARY_API_SECRET',
    'NEXT_PUBLIC_BREVO_API_KEY',
    'NEXT_PUBLIC_RESEND_API_KEY',
    'NEXT_PUBLIC_CRON_SECRET',
  ];

  for (const file of allSrc) {
    const content = fs.readFileSync(file, 'utf8');
    for (const token of forbidden) {
      assert.ok(!content.includes(token), `Forbidden secret exposure ${token} found in ${file}`);
    }
  }
});

test('Core pages, SEO routes, and preprocessing/trending invariants all pass', () => {
  const requiredFiles = [
    'src/app/page.jsx',
    'src/app/explore/page.jsx',
    'src/app/trending/page.jsx',
    'src/app/special-topics/page.jsx',
    'src/app/categories/page.jsx',
    'src/app/categories/[slug]/page.jsx',
    'src/app/discover/page.jsx',
    'src/app/compare/page.jsx',
    'src/app/deep-analysis/page.jsx',
    'src/app/blog/[slug]/page.jsx',
    'src/app/blog/preview/[token]/page.jsx',
    'src/app/about/page.jsx',
    'src/app/sign-in/page.jsx',
    'src/app/sign-up/page.jsx',
    'src/app/account/page.jsx',
    'src/app/notifications/page.jsx',
    'src/app/notifications/verify/page.jsx',
    'src/app/notifications/unsubscribe/page.jsx',
    'src/app/admin/layout.jsx',
    'src/app/admin/page.jsx',
    'src/app/admin/articles/page.jsx',
    'src/app/admin/articles/new/page.jsx',
    'src/app/admin/articles/[id]/edit/page.jsx',
    'src/app/admin/categories/page.jsx',
    'src/app/admin/reports/page.jsx',
    'src/app/sitemap.js',
    'src/app/robots.js',
    'src/app/manifest.js',
    '.github/workflows/cron-scheduler.yml',
  ];

  for (const rel of requiredFiles) {
    assert.ok(fs.existsSync(path.join(rootDir, rel)), `Missing expected file: ${rel}`);
  }

  // Verify core utilities still work cleanly
  assert.equal(resolveLocale('hi-IN'), 'hi');
  assert.equal(SUPPORTED_LOCALES.length, 2);
  assert.equal(slugify('Deep Analysis — AI & Science'), 'deep-analysis-ai-science');
  assert.ok(estimateTokenCount(preprocessTextForAI('Hello   world\n\n\n\nNext')) > 0);
  assert.equal(extractTableOfContents({ type: 'doc', content: [] }).length, 0);
  assert.equal(calculateReadingStats('a '.repeat(225)).readingTimeMin, 1);
  assert.ok(
    computeTrendingScores({
      uniqueViews: 100,
      likesCount: 10,
      bookmarksCount: 5,
      commentsCount: 2,
      engagedReads: 50,
      publishedAt: new Date(),
    }).dailyScore > 0
  );
  assert.equal(createDailyVisitorHash('1.2.3.4', 'UA', '2026-12-06').visitorHash.length, 32);
  assert.equal(extractTextFromTiptap({ type: 'doc', content: [] }), '');
});
