import { Ratelimit } from '@upstash/ratelimit';
import { Redis } from '@upstash/redis';

/**
 * Serverless rate limiter backed by Upstash Redis when configured,
 * with a clean in-memory sliding-window fallback for local development.
 */

const memoryStore = new Map();
let upstashRedis = null;
const limiters = new Map();

function getRedis() {
  if (upstashRedis) return upstashRedis;
  const url = process.env.UPSTASH_REDIS_REST_URL?.trim();
  const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
  if (url && token) {
    upstashRedis = new Redis({ url, token });
  }
  return upstashRedis;
}

/**
 * Checks rate limit for a given bucket & identifier.
 *
 * @param {{
 *   bucket: string,
 *   identifier: string,
 *   limit: number,
 *   windowSeconds: number
 * }} params
 * @returns {Promise<{ allowed: boolean, remaining: number, resetAt: number, backend: 'upstash' | 'memory' }>}
 */
export async function checkRateLimit({ bucket, identifier, limit = 15, windowSeconds = 600 }) {
  const redis = getRedis();
  const key = `${bucket}:${identifier}`;

  if (redis) {
    try {
      const cacheKey = `${bucket}:${limit}:${windowSeconds}`;
      let limiter = limiters.get(cacheKey);
      if (!limiter) {
        limiter = new Ratelimit({
          redis,
          limiter: Ratelimit.slidingWindow(limit, `${windowSeconds} s`),
          prefix: `meridian:rl:${bucket}`,
        });
        limiters.set(cacheKey, limiter);
      }
      const res = await limiter.limit(identifier);
      return {
        allowed: res.success,
        remaining: res.remaining,
        resetAt: res.reset,
        backend: 'upstash',
      };
    } catch {
      // Fall through cleanly to local in-memory limiter if Upstash quota is temporarily exhausted.
    }
  }

  const now = Date.now();
  const windowMs = windowSeconds * 1000;
  const timestamps = (memoryStore.get(key) || []).filter((ts) => now - ts < windowMs);

  if (timestamps.length >= limit) {
    const oldest = timestamps[0] || now;
    memoryStore.set(key, timestamps);
    return {
      allowed: false,
      remaining: 0,
      resetAt: oldest + windowMs,
      backend: 'memory',
    };
  }

  timestamps.push(now);
  memoryStore.set(key, timestamps);

  // Prevent unbounded memory growth in long-running Node processes.
  if (memoryStore.size > 5000) {
    const firstKey = memoryStore.keys().next().value;
    if (firstKey) memoryStore.delete(firstKey);
  }

  return {
    allowed: true,
    remaining: Math.max(0, limit - timestamps.length),
    resetAt: now + windowMs,
    backend: 'memory',
  };
}

/**
 * Extracts client IP safely from Next.js request headers.
 * @param {Request} request
 * @returns {string}
 */
export function getClientIp(request) {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) return forwarded.split(',')[0].trim();
  return request.headers.get('x-real-ip') || '127.0.0.1';
}
