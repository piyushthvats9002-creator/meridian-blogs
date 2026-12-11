import { z } from 'zod';

export const articleReferenceSchema = z.object({
  title: z.string().trim().min(2).max(240),
  url: z.string().url().max(600),
  publisher: z.string().trim().max(120).optional(),
  year: z.string().trim().max(16).optional(),
});

export const glossaryItemSchema = z.object({
  term: z.string().trim().min(1).max(100),
  definition: z.string().trim().min(5).max(500),
});

export const timelineEventSchema = z.object({
  year: z.string().trim().min(1).max(40),
  title: z.string().trim().min(2).max(160),
  description: z.string().trim().min(5).max(500),
});

export const createArticleSchema = z.object({
  title: z.string().trim().min(5, 'Title must be at least 5 characters').max(200),
  subtitle: z.string().trim().max(300).optional().nullable(),
  slug: z
    .string()
    .trim()
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Slug must be lowercase alphanumeric with hyphens')
    .max(160)
    .optional(),
  excerpt: z.string().trim().min(20, 'Excerpt must be at least 20 characters').max(500),
  contentJson: z.record(z.any()),
  coverImageUrl: z.string().url().max(600).optional().nullable(),
  coverImageAlt: z.string().trim().max(240).optional().nullable(),
  coverCaption: z.string().trim().max(300).optional().nullable(),
  categoryId: z.string().min(1),
  tagIds: z.array(z.string().min(1)).max(12).default([]),
  status: z.enum(['DRAFT', 'SCHEDULED', 'PUBLISHED', 'UNPUBLISHED']).default('DRAFT'),
  scheduledFor: z.string().datetime().optional().nullable(),
  isFeatured: z.boolean().default(false),
  isEditorsPick: z.boolean().default(false),
  language: z.string().trim().min(2).max(10).default('en'),
  referencesJson: z.array(articleReferenceSchema).max(30).optional().nullable(),
  glossaryJson: z.array(glossaryItemSchema).max(40).optional().nullable(),
  timelineJson: z.array(timelineEventSchema).max(30).optional().nullable(),
  seoTitle: z.string().trim().max(120).optional().nullable(),
  seoDescription: z.string().trim().max(220).optional().nullable(),
});

export const updateArticleSchema = createArticleSchema.partial();

export const commentSchema = z.object({
  articleId: z.string().min(1),
  parentId: z.string().min(1).optional().nullable(),
  body: z.string().trim().min(2, 'Comment is too short').max(2000, 'Comment exceeds 2000 characters'),
});

export const summarizeRequestSchema = z.object({
  articleId: z.string().min(1),
  mode: z.enum(['SHORT', 'DETAILED']).default('SHORT'),
  locale: z.enum(['en', 'hi']).default('en'),
});

export const askAiRequestSchema = z.object({
  articleId: z.string().min(1),
  question: z.string().trim().min(3, 'Please ask a clearer question').max(600),
  preprocessedContext: z.string().max(16000).optional(),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string().trim().min(1).max(1500),
      })
    )
    .max(6)
    .default([]),
  locale: z.enum(['en', 'hi']).default('en'),
});

export const deepAnalysisRequestSchema = z.object({
  topic: z.string().trim().min(3, 'Enter a topic at least 3 characters long').max(220),
  focusArea: z.string().trim().max(140).optional(),
  depth: z.enum(['STANDARD', 'COMPREHENSIVE']).default('COMPREHENSIVE'),
  locale: z.enum(['en', 'hi']).default('en'),
});

export const notificationPrefSchema = z.object({
  email: z.string().email().max(180).optional(),
  frequency: z.enum(['INSTANT', 'DAILY', 'WEEKLY', 'PAUSED']).default('WEEKLY'),
  notifyNewPosts: z.boolean().default(true),
  notifySpecialTopics: z.boolean().default(true),
  notifyWeeklyTrend: z.boolean().default(true),
  notifyFeatured: z.boolean().default(true),
  followedCategories: z.array(z.string().min(1)).max(30).default([]),
});

export const correctionReportSchema = z.object({
  articleId: z.string().min(1),
  reporterEmail: z.string().email().max(180).optional().nullable(),
  excerpt: z.string().trim().max(500).optional().nullable(),
  details: z.string().trim().min(10, 'Please describe the inaccuracy clearly').max(2000),
});
