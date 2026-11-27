import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { isLocalDevEnvironment } from '@/lib/env';
import { checkRateLimit, getClientIp, rateLimitExceededResponse } from '@/lib/rateLimit';
import { safeErrorResponse } from '@/lib/security';

const devLoginSchema = z
  .object({
    email: z.string().email().max(160),
  })
  .strict();

export async function POST(request: Request) {
  try {
    // 1. Rate Limit: max 15 req/min per IP
    const ip = getClientIp(request);
    const rl = checkRateLimit(`auth-dev:${ip}`, 15, 60_000);
    if (!rl.allowed) {
      return rateLimitExceededResponse(rl);
    }

    // 2. Strictly enforce NODE_ENV === "development" AND localhost / .test origin
    if (!isLocalDevEnvironment()) {
      return NextResponse.json(
        { error: 'Forbidden: Dev login bypass is disabled in production.' },
        { status: 403 }
      );
    }

    const rawBody = await request.json();
    const parsed = devLoginSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Invalid email parameter' },
        { status: 400 }
      );
    }

    const email = parsed.data.email.trim().toLowerCase();
    let user = await prisma.user.findUnique({ where: { email } });

    if (!user) {
      user = await prisma.user.create({
        data: {
          email,
          name: email.split('@')[0].slice(0, 64),
          planTier: 'free',
          preferredCurrency: 'USD',
          referralCode: crypto.randomBytes(24).toString('hex'),
          telegramLinkToken: crypto.randomBytes(24).toString('hex'),
          telegramLinkTokenExpiresAt: new Date(Date.now() + 15 * 60 * 1000),
        },
      });
    }

    return NextResponse.json({
      success: true,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        planTier: user.planTier,
      },
    });
  } catch (error) {
    return safeErrorResponse(error, 'api/auth/dev-login');
  }
}

export async function GET() {
  if (!isLocalDevEnvironment()) {
    return NextResponse.json(
      { error: 'Forbidden: Dev login bypass is disabled in production.' },
      { status: 403 }
    );
  }
  return NextResponse.json({ status: 'Local dev login available' });
}
