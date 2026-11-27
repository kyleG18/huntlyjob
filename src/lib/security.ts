import crypto from 'crypto';
import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from './auth';
import { prisma } from './prisma';
import { validateStartupEnv } from './env';

/**
 * High-entropy cryptographic token generator using crypto.randomBytes(24).toString("hex").
 * Never uses Math.random().
 */
export function generateCryptoToken(byteLength = 24): string {
  return crypto.randomBytes(byteLength).toString('hex');
}

/**
 * Timing-safe string comparison using crypto.timingSafeEqual.
 * Prevents timing side-channel attacks on webhook secrets and bearer tokens.
 */
export function timingSafeCompare(
  a: string | null | undefined,
  b: string | null | undefined
): boolean {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length === 0 || b.length === 0) {
    return false;
  }

  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');

  // Always compare fixed-length SHA-256 digests first so timing is constant even on length mismatch
  const digestA = crypto.createHash('sha256').update(bufA).digest();
  const digestB = crypto.createHash('sha256').update(bufB).digest();
  const digestsEqual = crypto.timingSafeEqual(digestA, digestB);

  if (bufA.length !== bufB.length) {
    return false;
  }

  return crypto.timingSafeEqual(bufA, bufB) && digestsEqual;
}

/**
 * Validates and sanitizes external URLs (Job.applyUrl, companyLogoUrl).
 * Allows ONLY https:// or http:// protocols; blocks javascript:, data:, file:, vbscript:.
 */
export function sanitizeExternalUrl(
  rawUrl: string | null | undefined,
  fallback: string | null = null
): string | null {
  if (!rawUrl || typeof rawUrl !== 'string') {
    return fallback;
  }

  const trimmed = rawUrl.trim();
  if (!trimmed) return fallback;

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return fallback;
    }
    // Prevent embedded credentials in URLs
    if (parsed.username || parsed.password) {
      return fallback;
    }
    return parsed.toString();
  } catch {
    return fallback;
  }
}

/**
 * Strips all HTML tags, script/style/iframe blocks, and event handlers from untrusted text.
 */
export function sanitizePlainText(
  raw: string | null | undefined,
  maxLength = 10000
): string {
  if (!raw || typeof raw !== 'string') return '';

  return raw
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, '')
    .replace(/<iframe\b[^<]*(?:(?!<\/iframe>)<[^<]*)*<\/iframe>/gi, '')
    .replace(/<object\b[^<]*(?:(?!<\/object>)<[^<]*)*<\/object>/gi, '')
    .replace(/<embed\b[^>]*>/gi, '')
    .replace(/\bon\w+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/javascript\s*:/gi, '')
    .replace(/data\s*:\s*text\/html/gi, '')
    .replace(/<[^>]+>/g, '')
    .trim()
    .slice(0, maxLength);
}

/**
 * Resolves the authenticated User strictly from the server-side NextAuth session.
 * Never trusts userId from query params, headers, or JSON request bodies (Zero IDOR).
 */
export async function getAuthenticatedUser(includeResume = false) {
  validateStartupEnv();
  const session = await getServerSession(authOptions);

  const sessionUserId = (session?.user as any)?.id as string | undefined;
  const sessionEmail = session?.user?.email;

  if (!sessionUserId && !sessionEmail) {
    return null;
  }

  const user = await prisma.user.findUnique({
    where: sessionUserId ? { id: sessionUserId } : { email: sessionEmail! },
    include: includeResume ? { resumeProfile: true } : undefined,
  });

  return user;
}

/**
 * Standardized 401 Unauthorized JSON response.
 */
export function unauthorizedResponse(message = 'Authentication required') {
  return NextResponse.json({ error: message }, { status: 401 });
}

/**
 * Safe API error wrapper: logs full details server-side while returning a sanitized
 * generic error payload to the client (never leaks Prisma errors, SQL strings, or stack traces).
 */
export function safeErrorResponse(
  error: unknown,
  context: string,
  status = 500,
  publicMessage = 'Unable to process request'
) {
  console.error(`[Huntly Security Log - ${context}]:`, error);
  return NextResponse.json({ error: publicMessage }, { status });
}

export type QuotaCounterField =
  | 'dailyAlertsSent'
  | 'dailyAiScoresUsed'
  | 'monthlyTailoredResumesUsed'
  | 'sprintSessionsUsed';

/**
 * Race-condition-proof atomic MySQL quota increment:
 * Executes: UPDATE User SET <field> = <field> + 1 WHERE id = ? AND <field> < limit
 * Returns true if incremented within limit, false if quota is exhausted.
 */
export async function atomicIncrementUserQuota(
  userId: string,
  field: QuotaCounterField,
  limit: number
): Promise<boolean> {
  const result = await prisma.user.updateMany({
    where: {
      id: userId,
      [field]: { lt: limit },
    },
    data: {
      [field]: { increment: 1 },
    },
  });

  return result.count === 1;
}
