import crypto from 'crypto';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/prisma';
import { sendVerificationEmail } from '@/lib/email';
import { safeErrorResponse, sanitizePlainText } from '@/lib/security';

const registerSchema = z
  .object({
    name: z.string().trim().min(1).max(80).optional(),
    email: z.string().trim().toLowerCase().email().max(160),
    password: z.string().min(8, 'Password must be at least 8 characters').max(128),
  })
  .strict();

// Simple in-memory limiter (per server process): 10 registrations / 15 min per IP.
const attempts = new Map<string, { count: number; resetAt: number }>();
const WINDOW_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS = 10;

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const entry = attempts.get(ip);
  if (!entry || entry.resetAt < now) {
    attempts.set(ip, { count: 1, resetAt: now + WINDOW_MS });
    return false;
  }
  entry.count += 1;
  return entry.count > MAX_ATTEMPTS;
}

export async function POST(request: Request) {
  try {
    const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local';
    if (isRateLimited(ip)) {
      return NextResponse.json(
        { error: 'Too many attempts. Please try again later.' },
        { status: 429 }
      );
    }

    const body = await request.json().catch(() => null);
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      const message = parsed.error.issues[0]?.message || 'Invalid registration details';
      return NextResponse.json({ error: message }, { status: 400 });
    }

    const { email, password } = parsed.data;
    const name = sanitizePlainText(parsed.data.name || email.split('@')[0], 80);

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json(
        {
          error: existing.passwordHash
            ? 'An account with this email already exists. Please log in.'
            : 'This email is registered with Google. Please use "Continue with Google".',
        },
        { status: 409 }
      );
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const rawVerifyToken = crypto.randomBytes(32).toString('hex');
    const emailVerifyTokenHash = crypto.createHash('sha256').update(rawVerifyToken).digest('hex');

    await prisma.user.create({
      data: {
        email,
        name,
        passwordHash,
        emailVerifyTokenHash,
        emailVerifyExpiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
        planTier: 'free',
        preferredCurrency: 'USD',
        referralCode: crypto.randomBytes(24).toString('hex'),
        telegramLinkToken: crypto.randomBytes(24).toString('hex'),
        telegramLinkTokenExpiresAt: new Date(Date.now() + 15 * 60 * 1000),
      },
    });

    const emailResult = await sendVerificationEmail(email, name, rawVerifyToken);

    return NextResponse.json({
      success: true,
      devVerifyUrl: emailResult.devPreviewUrl,
    });
  } catch (error) {
    return safeErrorResponse(error, 'api/auth/register');
  }
}
