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

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

test('preprocessTextForAI cleans whitespace while preserving headings, paragraphs, and fenced code blocks', () => {
  const original = [
    '#   Quantum   Entanglement\u200B  ',
    '',
    '',
    '',
    'First   paragraph   with   extra   spaces.\r\n\r\n\r\n',
    '```python',
    'def keep_indent():',
    '    x =  1   # preserve exact code spacing',
    '',
    '    return x',
    '```',
    '',
    '',
    '##   Second  Heading  ',
    'Closing   paragraph\u00A0text.',
  ].join('\n');

  const cleaned = preprocessTextForAI(original);

  assert.ok(cleaned.includes('# Quantum Entanglement'));
  assert.ok(cleaned.includes('## Second Heading'));
  assert.ok(cleaned.includes('First paragraph with extra spaces.'));
  assert.ok(cleaned.includes('Closing paragraph text.'));
  assert.ok(cleaned.includes('    x =  1   # preserve exact code spacing'));
  assert.ok(!cleaned.includes('\u200B'));
  assert.ok(!/\n{3,}/.test(cleaned));
});

test('extractTextFromTiptap converts structured blocks without mutating input', () => {
  const doc = {
    type: 'doc',
    content: [
      { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: 'Intro   Section' }] },
      { type: 'paragraph', content: [{ type: 'text', text: 'Hello   world.' }] },
      {
        type: 'calloutBox',
        attrs: { variant: 'did_you_know', title: 'Gold Mirrors' },
        content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Gold reflects infrared.' }] }],
      },
    ],
  };
  const snapshot = JSON.stringify(doc);
  const extracted = extractTextFromTiptap(doc);

  assert.equal(JSON.stringify(doc), snapshot, 'Original Tiptap doc must never be mutated');
  assert.ok(extracted.includes('## Intro Section'));
  assert.ok(extracted.includes('[DID YOU KNOW: Gold Mirrors]'));
  assert.ok(estimateTokenCount(extracted) > 5);
});

test('calculateReadingStats and extractTableOfContents produce accurate stats and unique IDs', () => {
  const stats = calculateReadingStats('word '.repeat(450));
  assert.equal(stats.wordCount, 450);
  assert.equal(stats.readingTimeMin, 2);
  assert.equal(slugify('Hello, World! — 2026'), 'hello-world-2026');

  const toc = extractTableOfContents({
    type: 'doc',
    content: [
      { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: 'Overview' }] },
      { type: 'heading', attrs: { level: 3 }, content: [{ type: 'text', text: 'Details' }] },
      { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: 'Overview' }] },
    ],
  });
  assert.equal(toc.length, 3);
  assert.equal(toc[0].id, 'overview');
  assert.equal(toc[2].id, 'overview-2');
});

test('computeTrendingScores applies time decay and createDailyVisitorHash is deterministic & non-raw', () => {
  const now = new Date('2026-12-06T12:00:00Z');
  const fresh = computeTrendingScores({
    uniqueViews: 500,
    likesCount: 40,
    bookmarksCount: 25,
    commentsCount: 5,
    engagedReads: 250,
    publishedAt: new Date('2026-12-06T06:00:00Z'),
    now,
  });
  const older = computeTrendingScores({
    uniqueViews: 500,
    likesCount: 40,
    bookmarksCount: 25,
    commentsCount: 5,
    engagedReads: 250,
    publishedAt: new Date('2026-12-01T06:00:00Z'),
    now,
  });

  assert.ok(fresh.dailyScore > older.dailyScore);
  assert.ok(fresh.weeklyScore > older.weeklyScore);

  const h1 = createDailyVisitorHash('203.0.113.42', 'Mozilla/5.0', '2026-12-06');
  const h2 = createDailyVisitorHash('203.0.113.42', 'Mozilla/5.0', '2026-12-06');
  const hNextDay = createDailyVisitorHash('203.0.113.42', 'Mozilla/5.0', '2026-12-07');
  assert.equal(h1.visitorHash, h2.visitorHash);
  assert.notEqual(h1.visitorHash, hNextDay.visitorHash);
  assert.ok(!h1.visitorHash.includes('203.0.113.42'));
});

test('i18n dictionaries (en.json & hi.json) have 100% key parity and locale resolution works', () => {
  assert.equal(resolveLocale('hi-IN'), 'hi');
  assert.equal(resolveLocale('en-US'), 'en');
  assert.equal(resolveLocale('fr-FR'), 'en');
  assert.deepEqual(SUPPORTED_LOCALES, ['en', 'hi']);

  const flattenKeys = (obj, prefix = '') =>
    Object.entries(obj).flatMap(([k, v]) =>
      v && typeof v === 'object' ? flattenKeys(v, `${prefix}${k}.`) : `${prefix}${k}`
    );

  const en = JSON.parse(fs.readFileSync(path.join(rootDir, 'src/messages/en.json'), 'utf8'));
  const hi = JSON.parse(fs.readFileSync(path.join(rootDir, 'src/messages/hi.json'), 'utf8'));

  assert.deepEqual(flattenKeys(en).sort(), flattenKeys(hi).sort());
});

test('Prisma schema and .env.local.example include all critical models and zero exposed AI secrets', () => {
  const schema = fs.readFileSync(path.join(rootDir, 'prisma/schema.prisma'), 'utf8');
  const requiredModels = [
    'model User', 'model Session', 'model Account', 'model Category',
    'model Tag', 'model Article', 'model ArticleMetric', 'model ArticleViewEvent',
    'model Like', 'model Bookmark', 'model Comment', 'model AiSummaryCache',
    'model AiUsageLog', 'model NotificationPreference', 'model EmailDispatchLog',
    'model CorrectionReport', 'model DailyFact',
  ];
  for (const m of requiredModels) {
    assert.ok(schema.includes(m), `Missing Prisma model: ${m}`);
  }

  const envExample = fs.readFileSync(path.join(rootDir, '.env.local.example'), 'utf8');
  assert.ok(!envExample.includes('NEXT_PUBLIC_GEMINI_API_KEY'));
  assert.ok(!envExample.includes('NEXT_PUBLIC_GROQ_API_KEY'));
  assert.ok(envExample.includes('GEMINI_API_KEY='));
  assert.ok(envExample.includes('DATABASE_URL='));
  assert.ok(envExample.includes('BETTER_AUTH_SECRET='));
});
