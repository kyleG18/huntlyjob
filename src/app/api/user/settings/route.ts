import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { isLocalDevEnvironment } from '@/lib/env';
import {
  getAuthenticatedUser,
  unauthorizedResponse,
  safeErrorResponse,
  generateCryptoToken,
} from '@/lib/security';

const updateSettingsSchema = z
  .object({
    quietHoursStart: z
      .string()
      .regex(/^\d{2}:\d{2}$/)
      .nullable()
      .optional(),
    quietHoursEnd: z
      .string()
      .regex(/^\d{2}:\d{2}$/)
      .nullable()
      .optional(),
    timezone: z.string().trim().min(2).max(64).optional(),
    alertsPaused: z.boolean().optional(),
    preferredCurrency: z.enum(['USD', 'PHP']).optional(),
    regenerateTelegramToken: z.boolean().optional(),
    simulateReferral: z.boolean().optional(),
  })
  .strict();

export async function GET() {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return unauthorizedResponse();
    }

    const counts = await prisma.user.findUnique({
      where: { id: user.id },
      select: {
        _count: {
          select: { alertRules: true, userJobFeeds: true },
        },
      },
    });

    const isTokenMissingOrExpired =
      !user.telegramLinkToken ||
      (user.telegramLinkTokenExpiresAt &&
        user.telegramLinkTokenExpiresAt.getTime() < Date.now());

    let activeToken = user.telegramLinkToken;
    if (!user.telegramChatId && isTokenMissingOrExpired) {
      activeToken = generateCryptoToken(24);
      await prisma.user.update({
        where: { id: user.id },
        data: {
          telegramLinkToken: activeToken,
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
        planExpiresAt: user.planExpiresAt,
        preferredCurrency: user.preferredCurrency,
        telegramChatId: user.telegramChatId,
        telegramUsername: user.telegramUsername,
        telegramLinkToken: activeToken,
        alertsPaused: user.alertsPaused,
        quietHoursStart: user.quietHoursStart,
        quietHoursEnd: user.quietHoursEnd,
        timezone: user.timezone,
        dailyAlertsSent: user.dailyAlertsSent,
        referralCode: user.referralCode,
        referralCount: user.referralCount,
        _count: counts?._count,
      },
      botUsername:
        process.env.TELEGRAM_BOT_USERNAME ||
        process.env.TELEGRAM_BOT_NAME ||
        'HuntlyJobsBot',
    });
  } catch (error) {
    return safeErrorResponse(error, 'api/user/settings GET');
  }
}

export async function PUT(request: Request) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return unauthorizedResponse();
    }

    const rawBody = await request.json();
    const parsed = updateSettingsSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid settings payload' }, { status: 400 });
    }

    const {
      quietHoursStart,
      quietHoursEnd,
      timezone,
      alertsPaused,
      preferredCurrency,
      regenerateTelegramToken,
      simulateReferral,
    } = parsed.data;

    const dataToUpdate: any = {};
    if (quietHoursStart !== undefined) dataToUpdate.quietHoursStart = quietHoursStart;
    if (quietHoursEnd !== undefined) dataToUpdate.quietHoursEnd = quietHoursEnd;
    if (timezone) dataToUpdate.timezone = timezone;
    if (typeof alertsPaused === 'boolean') dataToUpdate.alertsPaused = alertsPaused;
    if (preferredCurrency) dataToUpdate.preferredCurrency = preferredCurrency;

    if (regenerateTelegramToken) {
      dataToUpdate.telegramLinkToken = generateCryptoToken(24);
      dataToUpdate.telegramLinkTokenExpiresAt = new Date(Date.now() + 15 * 60 * 1000);
    }

    // Referral simulation is strictly restricted to local development
    if (simulateReferral) {
      if (!isLocalDevEnvironment()) {
        return NextResponse.json(
          { error: 'Referral simulation is disabled in production.' },
          { status: 403 }
        );
      }
      dataToUpdate.referralCount = user.referralCount + 1;
      if (user.referralCount + 1 >= 2 && user.planTier === 'free') {
        dataToUpdate.planTier = 'sprint_pass';
        dataToUpdate.planExpiresAt = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000);
      }
    }

    const updated = await prisma.user.update({
      where: { id: user.id },
      data: dataToUpdate,
    });

    return NextResponse.json({ success: true, user: updated });
  } catch (error) {
    return safeErrorResponse(error, 'api/user/settings PUT');
  }
}
