import { NextResponse } from 'next/server';

interface RateLimitBucket {
  timestamps: number[];
}

const store = new Map<string, RateLimitBucket>();
let lastCleanup = Date.now();

function cleanupExpiredBuckets(now: number, maxWindowMs = 120_000) {
  if (now - lastCleanup < 60_000) return;
  lastCleanup = now;

  store.forEach((bucket, key) => {
    const valid = bucket.timestamps.filter((t) => now - t < maxWindowMs);
    if (valid.length === 0) {
      store.delete(key);
    } else {
      bucket.timestamps = valid;
    }
  });
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetInMs: number;
  limit: number;
}

/**
 * Sliding-window rate limiter.
 * @param key Unique identifier (e.g., `preview:${ip}` or `ai:${userId}`)
 * @param limit Max requests allowed within windowMs
 * @param windowMs Window duration in milliseconds (default 60_000 = 1 minute)
 */
export function checkRateLimit(
  key: string,
  limit: number,
  windowMs = 60_000
): RateLimitResult {
  const now = Date.now();
  cleanupExpiredBuckets(now, windowMs * 2);

  let bucket = store.get(key);
  if (!bucket) {
    bucket = { timestamps: [] };
    store.set(key, bucket);
  }

  // Slide window: retain only timestamps within [now - windowMs, now]
  bucket.timestamps = bucket.timestamps.filter((t) => now - t < windowMs);

  if (bucket.timestamps.length >= limit) {
    const oldest = bucket.timestamps[0] || now;
    const resetInMs = Math.max(1000, windowMs - (now - oldest));
    return {
      allowed: false,
      remaining: 0,
      resetInMs,
      limit,
    };
  }

  bucket.timestamps.push(now);
  return {
    allowed: true,
    remaining: Math.max(0, limit - bucket.timestamps.length),
    resetInMs: windowMs,
    limit,
  };
}

/**
 * Extracts client IP address safely from request headers.
 */
export function getClientIp(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim();
    if (first) return first.slice(0, 64);
  }
  const realIp = request.headers.get('x-real-ip');
  if (realIp) return realIp.trim().slice(0, 64);
  return '127.0.0.1';
}

/**
 * Returns a standardized 429 Too Many Requests response with Retry-After header.
 */
export function rateLimitExceededResponse(result: RateLimitResult) {
  const retryAfterSec = Math.ceil(result.resetInMs / 1000);
  return NextResponse.json(
    {
      error: 'Too many requests. Please wait a moment and try again.',
      retryAfterSeconds: retryAfterSec,
    },
    {
      status: 429,
      headers: {
        'Retry-After': String(retryAfterSec),
        'X-RateLimit-Limit': String(result.limit),
        'X-RateLimit-Remaining': '0',
      },
    }
  );
}
