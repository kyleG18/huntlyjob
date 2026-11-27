import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import {
  getAuthenticatedUser,
  unauthorizedResponse,
  safeErrorResponse,
} from '@/lib/security';

const onboardingSchema = z
  .object({
    step: z.number().int().min(0).max(4).optional(),
    complete: z.boolean().optional(),
  })
  .strict();

export async function GET() {
  try {
    const user = await getAuthenticatedUser();
    if (!user) return unauthorizedResponse();

    const [scoutCount, resume] = await Promise.all([
      prisma.alertRule.count({ where: { userId: user.id } }),
      prisma.resumeProfile.findUnique({ where: { userId: user.id }, select: { id: true } }),
    ]);

    return NextResponse.json({
      success: true,
      onboardingStep: user.onboardingStep,
      completed: Boolean(user.onboardingCompletedAt),
      hasScout: scoutCount > 0,
      hasResume: Boolean(resume),
      planTier: user.planTier,
      telegramLinked: Boolean(user.telegramChatId),
    });
  } catch (error) {
    return safeErrorResponse(error, 'api/user/onboarding GET');
  }
}

export async function POST(request: Request) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) return unauthorizedResponse();

    const body = await request.json().catch(() => null);
    const parsed = onboardingSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid onboarding payload' }, { status: 400 });
    }

    const data: { onboardingStep?: number; onboardingCompletedAt?: Date } = {};
    if (typeof parsed.data.step === 'number') data.onboardingStep = parsed.data.step;
    if (parsed.data.complete) data.onboardingCompletedAt = new Date();

    await prisma.user.update({ where: { id: user.id }, data });

    return NextResponse.json({ success: true });
  } catch (error) {
    return safeErrorResponse(error, 'api/user/onboarding POST');
  }
}
