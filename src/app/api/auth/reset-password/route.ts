import crypto from 'crypto';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/prisma';
import { checkRateLimit, getClientIp, rateLimitExceededResponse } from '@/lib/rateLimit';
import { safeErrorResponse } from '@/lib/security';

const resetSchema = z
  .object({
    token: z.string().trim().min(16).max(256),
    password: z.string().min(8, 'Password must be at least 8 characters').max(128),
  })
  .strict();

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    const rl = checkRateLimit(`reset-password:${ip}`, 10, 15 * 60_000);
    if (!rl.allowed) return rateLimitExceededResponse(rl);

    const body = await request.json().catch(() => null);
    const parsed = resetSchema.safeParse(body);
    if (!parsed.success) {
      const msg = parsed.error.issues[0]?.message || 'Invalid reset request.';
      return NextResponse.json({ error: msg }, { status: 400 });
    }

    const tokenHash = crypto.createHash('sha256').update(parsed.data.token).digest('hex');
    const user = await prisma.user.findUnique({
      where: { passwordResetTokenHash: tokenHash },
    });

    if (
      !user ||
      !user.passwordResetExpiresAt ||
      user.passwordResetExpiresAt.getTime() < Date.now()
    ) {
      return NextResponse.json(
        { error: 'This reset link is invalid or has expired. Please request a new one.' },
        { status: 400 }
      );
    }

    const passwordHash = await bcrypt.hash(parsed.data.password, 12);

    await prisma.user.update({
      where: { id: user.id },
      data: {
        passwordHash,
        passwordResetTokenHash: null,
        passwordResetExpiresAt: null,
        emailVerifiedAt: user.emailVerifiedAt ?? new Date(),
      },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    return safeErrorResponse(error, 'api/auth/reset-password POST');
  }
}
