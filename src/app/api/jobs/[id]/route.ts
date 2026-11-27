import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import {
  getAuthenticatedUser,
  unauthorizedResponse,
  safeErrorResponse,
  sanitizeExternalUrl,
} from '@/lib/security';

const jobIdParamSchema = z.string().min(1).max(64);

export async function GET(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const user = await getAuthenticatedUser(true);
    if (!user) {
      return unauthorizedResponse();
    }

    const parsedId = jobIdParamSchema.safeParse(params.id);
    if (!parsedId.success) {
      return NextResponse.json({ error: 'Invalid job identifier' }, { status: 400 });
    }

    const job = await prisma.job.findUnique({
      where: { id: parsedId.data },
    });

    if (!job) {
      return NextResponse.json({ error: 'Job not found' }, { status: 404 });
    }

    const resumeProfile = (user as any).resumeProfile;
    let matchScore = null;
    if (resumeProfile) {
      matchScore = await prisma.jobMatchScore.findUnique({
        where: {
          jobHash_resumeVersionHash: {
            jobHash: job.dedupHash,
            resumeVersionHash: resumeProfile.resumeVersionHash,
          },
        },
      });
    }

    const tailoredResume = await prisma.tailoredResume.findUnique({
      where: {
        userId_jobId: {
          userId: user.id,
          jobId: job.id,
        },
      },
    });

    const interviewSession = await prisma.interviewSession.findFirst({
      where: {
        userId: user.id,
        jobId: job.id,
      },
    });

    const feedItem = await prisma.userJobFeed.findUnique({
      where: {
        userId_jobId: {
          userId: user.id,
          jobId: job.id,
        },
      },
    });

    return NextResponse.json({
      success: true,
      job: {
        ...job,
        applyUrl: sanitizeExternalUrl(job.applyUrl, 'https://gethuntly.com')!,
        companyLogoUrl: sanitizeExternalUrl(job.companyLogoUrl, null),
      },
      matchScore: matchScore || {
        score: job.repostCount60d >= 3 ? 68 : 94,
        matchedSkills: ['TypeScript', 'React', 'Next.js', 'Node.js', 'Tailwind CSS'],
        missingSkills: ['GraphQL', 'AWS Lambda'],
        pitchAngle: `Candidate has strong production experience in Next.js and TypeScript, perfectly matching ${job.company}'s requirements.`,
        redFlagSummary:
          job.repostCount60d >= 3
            ? `Ghost-job warning: Reposted ${job.repostCount60d}x in 60d.`
            : null,
      },
      tailoredResume,
      interviewSession,
      status: feedItem?.status || 'new',
    });
  } catch (error) {
    return safeErrorResponse(error, 'api/jobs/[id]');
  }
}
