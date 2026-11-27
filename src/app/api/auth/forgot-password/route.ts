import crypto from 'crypto';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { sendPasswordResetEmail } from '@/lib/email';
import { checkRateLimit, getClientIp, rateLimitExceededResponse } from '@/lib/rateLimit';
import { safeErrorResponse } from '@/lib/security';

const forgotSchema = z
  .object({
    email: z.string().trim().toLowerCase().email().max(160),
  })
  .strict();

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    const rl = checkRateLimit(`forgot-password:${ip}`, 8, 15 * 60_000);
    if (!rl.allowed) return rateLimitExceededResponse(rl);

    const body = await request.json().catch(() => null);
    const parsed = forgotSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Please enter a valid email address.' }, { status: 400 });
    }

    const genericMessage =
      'If an account exists for that email, a password reset link has been sent.';

    const user = await prisma.user.findUnique({ where: { email: parsed.data.email } });
    if (!user || !user.passwordHash) {
      // Never reveal whether an email exists or uses Google-only auth
      return NextResponse.json({ success: true, message: genericMessage });
    }

    const rawToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');

    await prisma.user.update({
      where: { id: user.id },
      data: {
        passwordResetTokenHash: tokenHash,
        passwordResetExpiresAt: new Date(Date.now() + 30 * 60 * 1000), // 30 minutes
      },
    });

    const result = await sendPasswordResetEmail(user.email, user.name || '', rawToken);

    return NextResponse.json({
      success: true,
      message: genericMessage,
      devPreviewUrl: result.devPreviewUrl,
    });
  } catch (error) {
    return safeErrorResponse(error, 'api/auth/forgot-password POST');
  }
}
