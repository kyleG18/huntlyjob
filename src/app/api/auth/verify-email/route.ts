import crypto from 'crypto';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { sendVerificationEmail } from '@/lib/email';
import { checkRateLimit, getClientIp, rateLimitExceededResponse } from '@/lib/rateLimit';
import { getAuthenticatedUser, unauthorizedResponse, safeErrorResponse } from '@/lib/security';

const verifySchema = z
  .object({
    token: z.string().trim().min(16).max(256),
  })
  .strict();

function hashToken(raw: string): string {
  return crypto.createHash('sha256').update(raw).digest('hex');
}

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    const rl = checkRateLimit(`verify-email:${ip}`, 20, 15 * 60_000);
    if (!rl.allowed) return rateLimitExceededResponse(rl);

    const body = await request.json().catch(() => null);
    const parsed = verifySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid verification link.' }, { status: 400 });
    }

    const tokenHash = hashToken(parsed.data.token);
    const user = await prisma.user.findUnique({
      where: { emailVerifyTokenHash: tokenHash },
    });

    if (
      !user ||
      !user.emailVerifyExpiresAt ||
      user.emailVerifyExpiresAt.getTime() < Date.now()
    ) {
      return NextResponse.json(
        { error: 'This verification link is invalid or has expired. Please request a new one.' },
        { status: 400 }
      );
    }

    await prisma.user.update({
      where: { id: user.id },
      data: {
        emailVerifiedAt: new Date(),
        emailVerifyTokenHash: null,
        emailVerifyExpiresAt: null,
      },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    return safeErrorResponse(error, 'api/auth/verify-email POST');
  }
}

export async function PUT(request: Request) {
  try {
    const ip = getClientIp(request);
    const rl = checkRateLimit(`resend-verify:${ip}`, 5, 15 * 60_000);
    if (!rl.allowed) return rateLimitExceededResponse(rl);

    const user = await getAuthenticatedUser();
    if (!user) return unauthorizedResponse();

    if (user.emailVerifiedAt) {
      return NextResponse.json({ success: true, alreadyVerified: true });
    }

    const rawToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = hashToken(rawToken);

    await prisma.user.update({
      where: { id: user.id },
      data: {
        emailVerifyTokenHash: tokenHash,
        emailVerifyExpiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
      },
    });

    const result = await sendVerificationEmail(user.email, user.name || '', rawToken);

    return NextResponse.json({
      success: true,
      simulated: result.simulated,
      devPreviewUrl: result.devPreviewUrl,
    });
  } catch (error) {
    return safeErrorResponse(error, 'api/auth/verify-email PUT');
  }
}
