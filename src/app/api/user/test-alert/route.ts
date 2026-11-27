import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { sendTelegramAlert } from '@/lib/telegram';
import {
  getAuthenticatedUser,
  unauthorizedResponse,
  safeErrorResponse,
  sanitizeExternalUrl,
} from '@/lib/security';

export async function POST() {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return unauthorizedResponse();
    }

    const freshJob = await prisma.job.findFirst({
      orderBy: { postedAt: 'desc' },
    });

    if (!freshJob) {
      return NextResponse.json({ error: 'No jobs available to test' }, { status: 404 });
    }

    const isPro = user.planTier !== 'free';

    if (user.telegramChatId) {
      const result = await sendTelegramAlert(user.telegramChatId, {
        jobTitle: freshJob.title,
        company: freshJob.company,
        location: freshJob.location,
        workSetup: freshJob.workSetup,
        salaryDisplay: freshJob.salaryDisplay,
        score: 95,
        pitchAngle:
          'Verified instant test match dispatched directly to your Telegram handle.',
        postedMinutesAgo: 4,
        applyUrl: sanitizeExternalUrl(freshJob.applyUrl, 'https://gethuntly.com')!,
        jobId: freshJob.id,
        dailyAlertsSent: user.dailyAlertsSent,
        maxDailyAlerts: isPro ? 999 : 10,
      });

      return NextResponse.json({
        success: true,
        dispatched: true,
        chatId: user.telegramChatId,
        telegramResult: result,
      });
    }

    return NextResponse.json({
      success: true,
      dispatched: false,
      message:
        'Telegram is not linked yet. Click Connect Telegram to pair @HuntlyJobsBot first.',
    });
  } catch (error) {
    return safeErrorResponse(error, 'api/user/test-alert');
  }
}
