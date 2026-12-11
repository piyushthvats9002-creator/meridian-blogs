import crypto from 'node:crypto';

/**
 * Transparent, anti-manipulation trending score algorithm.
 *
 * Formula:
 *   engagement = 1.0 * uniqueViews + 3.0 * likes + 4.0 * bookmarks + 2.5 * comments + 2.0 * engagedReads
 *   score = engagement / (hoursSincePublish + 2) ^ gravity
 *
 * Daily trending uses stronger recency decay (gravity = 1.45).
 * Weekly trending uses gentler decay (gravity = 1.15).
 */

export const TRENDING_WEIGHTS = Object.freeze({
  uniqueView: 1.0,
  like: 3.0,
  bookmark: 4.0,
  comment: 2.5,
  engagedRead: 2.0,
});

/**
 * Computes transparent daily and weekly trending scores.
 *
 * @param {{
 *   uniqueViews: number,
 *   likesCount: number,
 *   bookmarksCount: number,
 *   commentsCount: number,
 *   engagedReads: number,
 *   publishedAt: Date | string,
 *   now?: Date
 * }} input
 * @returns {{ dailyScore: number, weeklyScore: number, engagementTotal: number }}
 */
export function computeTrendingScores(input) {
  const now = input.now instanceof Date ? input.now : new Date();
  const published = input.publishedAt instanceof Date ? input.publishedAt : new Date(input.publishedAt);
  const hoursElapsed = Math.max(0, (now.getTime() - published.getTime()) / (1000 * 60 * 60));

  const engagementTotal =
    (input.uniqueViews || 0) * TRENDING_WEIGHTS.uniqueView +
    (input.likesCount || 0) * TRENDING_WEIGHTS.like +
    (input.bookmarksCount || 0) * TRENDING_WEIGHTS.bookmark +
    (input.commentsCount || 0) * TRENDING_WEIGHTS.comment +
    (input.engagedReads || 0) * TRENDING_WEIGHTS.engagedRead;

  const dailyScore = Number((engagementTotal / Math.pow(hoursElapsed + 2, 1.45)).toFixed(4));
  const weeklyScore = Number((engagementTotal / Math.pow(hoursElapsed + 2, 1.15)).toFixed(4));

  return { dailyScore, weeklyScore, engagementTotal };
}

/**
 * Generates a privacy-preserving daily visitor hash (HMAC-SHA256) so raw IP addresses
 * are never stored while preventing repeated page refreshes from inflating views.
 *
 * @param {string} ip
 * @param {string} userAgent
 * @param {string} [bucketDate] YYYY-MM-DD UTC
 * @returns {{ visitorHash: string, bucketDate: string }}
 */
export function createDailyVisitorHash(ip, userAgent, bucketDate) {
  const dateKey = bucketDate || new Date().toISOString().slice(0, 10);
  const secret = process.env.VIEW_HASH_SECRET || 'meridian-local-dev-hash-salt';
  const payload = `${dateKey}|${ip || 'unknown'}|${(userAgent || 'unknown').slice(0, 120)}`;
  const visitorHash = crypto.createHmac('sha256', secret).update(payload).digest('hex').slice(0, 32);
  return { visitorHash, bucketDate: dateKey };
}
