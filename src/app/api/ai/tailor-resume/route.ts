import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { tailorResume } from '@/lib/gemini';
import {
  getAuthenticatedUser,
  unauthorizedResponse,
  safeErrorResponse,
  atomicIncrementUserQuota,
} from '@/lib/security';
import { checkRateLimit, rateLimitExceededResponse } from '@/lib/rateLimit';

const tailorResumeSchema = z
  .object({
    jobId: z.string().min(1).max(64),
  })
  .strict();

export async function POST(request: Request) {
  try {
    const user = await getAuthenticatedUser(true);
    if (!user) {
      return unauthorizedResponse();
    }

    // Sliding-window rate limit: max 10 requests / minute per authenticated user
    const rl = checkRateLimit(`ai-tailor:${user.id}`, 10, 60_000);
    if (!rl.allowed) {
      return rateLimitExceededResponse(rl);
    }

    const resumeProfile = (user as any).resumeProfile;
    if (!resumeProfile) {
      return NextResponse.json(
        { error: 'Please upload your resume in the /resume tab before tailoring.' },
        { status: 400 }
      );
    }

    const rawBody = await request.json();
    const parsed = tailorResumeSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid jobId parameter' }, { status: 400 });
    }

    const { jobId } = parsed.data;

    const job = await prisma.job.findUnique({ where: { id: jobId } });
    if (!job) {
      return NextResponse.json({ error: 'Job not found' }, { status: 404 });
    }

    // Check existing cached TailoredResume scoped to user.id
    const existing = await prisma.tailoredResume.findUnique({
      where: {
        userId_jobId: {
          userId: user.id,
          jobId: job.id,
        },
      },
    });

    if (existing) {
      return NextResponse.json({
        success: true,
        tailoredResume: existing,
        isCached: true,
      });
    }

    // Race-condition-proof atomic quota check for Free tier (1 free per month)
    if (user.planTier === 'free') {
      const acquired = await atomicIncrementUserQuota(
        user.id,
        'monthlyTailoredResumesUsed',
        1
      );
      if (!acquired) {
        return NextResponse.json(
          {
            error:
              'You have used your 1 free tailored resume this month. Upgrade to 7-Day Sprint Pass ($7 / ₱199) or Pro for unlimited tailored resumes.',
            upgradeRequired: true,
          },
          { status: 403 }
        );
      }
    } else {
      await prisma.user.update({
        where: { id: user.id },
        data: { monthlyTailoredResumesUsed: { increment: 1 } },
      });
    }

    const matchScore = await prisma.jobMatchScore.findFirst({
      where: { jobHash: job.dedupHash },
    });
    const missingSkills = (matchScore?.missingSkills as string[]) || [
      'GraphQL',
      'AWS Lambda',
    ];

    const tailored = await tailorResume(
      resumeProfile.rawResumeText,
      job.title,
      job.company,
      job.cleanDescription,
      missingSkills
    );

    const created = await prisma.tailoredResume.create({
      data: {
        userId: user.id,
        jobId: job.id,
        tailoredSummary: tailored.tailoredSummary,
        rewrittenBullets: tailored.rewrittenBullets as any,
        baselineScore: Math.min(100, Math.max(0, tailored.baselineScore || 84)),
        projectedScore: Math.min(100, Math.max(0, tailored.projectedScore || 96)),
      },
    });

    return NextResponse.json({
      success: true,
      tailoredResume: created,
      isCached: false,
    });
  } catch (error) {
    return safeErrorResponse(error, 'api/ai/tailor-resume');
  }
}
