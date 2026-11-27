import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import {
  getAuthenticatedUser,
  unauthorizedResponse,
  safeErrorResponse,
  sanitizeExternalUrl,
} from '@/lib/security';
import { isLocalPhJob } from '@/lib/utils';

const jobsQuerySchema = z.object({
  filter: z.enum(['all', 'match80', 'direct_ats', 'reposts', 'locked']).default('all'),
  region: z.enum(['all', 'local', 'international']).default('all'),
  q: z.string().max(120).default(''),
  scoutId: z.string().uuid().optional().nullable(),
});

export async function GET(request: Request) {
  try {
    const user = await getAuthenticatedUser(true);
    if (!user) {
      return unauthorizedResponse();
    }

    const { searchParams } = new URL(request.url);
    const parsedQuery = jobsQuerySchema.safeParse({
      filter: searchParams.get('filter') || 'all',
      region: searchParams.get('region') || 'all',
      q: searchParams.get('q') || '',
      scoutId: searchParams.get('scoutId') || undefined,
    });

    if (!parsedQuery.success) {
      return NextResponse.json({ error: 'Invalid query parameters' }, { status: 400 });
    }

    const { filter, region, q: search, scoutId } = parsedQuery.data;

    // Composite ownership check if scoutId is specified
    if (scoutId) {
      const ownedScout = await prisma.alertRule.findFirst({
        where: { id: scoutId, userId: user.id },
      });
      if (!ownedScout) {
        return NextResponse.json({ error: 'Scout not found' }, { status: 404 });
      }
    }

    const feedItems = await prisma.userJobFeed.findMany({
      where: {
        userId: user.id,
        ...(scoutId ? { alertRuleId: scoutId } : {}),
      },
      include: {
        job: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    const allJobs = await prisma.job.findMany({
      take: 100,
      orderBy: { postedAt: 'desc' },
    });

    const resumeHash = (user as any).resumeProfile?.resumeVersionHash || '';
    const matchScores = await prisma.jobMatchScore.findMany({
      where: {
        resumeVersionHash: resumeHash,
      },
    });

    const scoreMap = new Map();
    matchScores.forEach((ms) => {
      scoreMap.set(ms.jobHash, ms);
    });

    const feedMap = new Map();
    feedItems.forEach((fi) => {
      feedMap.set(fi.jobId, fi);
    });

    let combined = allJobs.map((job) => {
      const feed = feedMap.get(job.id);
      const match = scoreMap.get(job.dedupHash);

      const status = feed?.status || 'new';
      const score = match?.score || (job.repostCount60d >= 3 ? 68 : 88);
      const isLocal = isLocalPhJob(job);

      return {
        ...job,
        isLocal,
        applyUrl: sanitizeExternalUrl(job.applyUrl, 'https://gethuntly.com')!,
        companyLogoUrl: sanitizeExternalUrl(job.companyLogoUrl, null),
        status,
        isLockedOverflow: status === 'locked_overflow',
        score,
        matchedSkills: match?.matchedSkills || ['TypeScript', 'React'],
        missingSkills: match?.missingSkills || ['GraphQL'],
        pitchAngle: match?.pitchAngle || 'High compatibility with their web stack.',
        redFlagSummary:
          match?.redFlagSummary ||
          (job.repostCount60d >= 3 ? `Reposted ${job.repostCount60d}x in 60d` : null),
        feedId: feed?.id,
        appliedAt: feed?.appliedAt,
      };
    });

    if (region === 'local') {
      combined = combined.filter((j) => j.isLocal);
    } else if (region === 'international') {
      combined = combined.filter((j) => !j.isLocal);
    }

    if (search) {
      const lower = search.toLowerCase();
      combined = combined.filter(
        (j) =>
          j.title.toLowerCase().includes(lower) ||
          j.company.toLowerCase().includes(lower)
      );
    }

    if (filter === 'match80') {
      combined = combined.filter((j) => j.score >= 80);
    } else if (filter === 'direct_ats') {
      combined = combined.filter((j) => j.sourceType === 'direct_ats');
    } else if (filter === 'reposts') {
      combined = combined.filter((j) => j.repostCount60d >= 3);
    } else if (filter === 'locked') {
      combined = combined.filter((j) => j.isLockedOverflow);
    }

    return NextResponse.json({
      success: true,
      jobs: combined,
      userQuota: {
        dailyAlertsSent: user.dailyAlertsSent,
        maxDailyAlerts: user.planTier === 'free' ? 10 : 999,
        planTier: user.planTier,
        referralCount: user.referralCount,
        referralCode: user.referralCode,
      },
    });
  } catch (error) {
    return safeErrorResponse(error, 'api/jobs');
  }
}
