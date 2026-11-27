import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { generateInterviewQuestions } from '@/lib/gemini';
import {
  getAuthenticatedUser,
  unauthorizedResponse,
  safeErrorResponse,
} from '@/lib/security';

const updateFeedStatusSchema = z
  .object({
    jobId: z.string().min(1).max(64),
    status: z.enum(['new', 'saved', 'applied', 'interview', 'offer', 'dismissed']),
  })
  .strict();

export async function POST(request: Request) {
  try {
    const user = await getAuthenticatedUser(true);
    if (!user) {
      return unauthorizedResponse();
    }

    const rawBody = await request.json();
    const parsed = updateFeedStatusSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid status update payload' }, { status: 400 });
    }

    const { jobId, status } = parsed.data;

    // Check Free limit of 15 active cards in Kanban
    if (user.planTier === 'free' && ['saved', 'applied', 'interview', 'offer'].includes(status)) {
      const existingCard = await prisma.userJobFeed.findUnique({
        where: { userId_jobId: { userId: user.id, jobId } },
      });

      const isAlreadyActive =
        existingCard && ['saved', 'applied', 'interview', 'offer'].includes(existingCard.status);

      if (!isAlreadyActive) {
        const activeCount = await prisma.userJobFeed.count({
          where: {
            userId: user.id,
            status: { in: ['saved', 'applied', 'interview', 'offer'] },
          },
        });

        if (activeCount >= 15) {
          return NextResponse.json(
            {
              error:
                'Free Kanban limit reached (15 cards). Upgrade to Pro for unlimited application tracking.',
            },
            { status: 403 }
          );
        }
      }
    }

    const job = await prisma.job.findUnique({ where: { id: jobId } });
    if (!job) {
      return NextResponse.json({ error: 'Job not found' }, { status: 404 });
    }

    const feed = await prisma.userJobFeed.upsert({
      where: {
        userId_jobId: {
          userId: user.id,
          jobId: job.id,
        },
      },
      update: {
        status,
        ...(status === 'applied' ? { appliedAt: new Date() } : {}),
      },
      create: {
        userId: user.id,
        jobId: job.id,
        status,
        appliedAt: status === 'applied' ? new Date() : null,
      },
    });

    let interviewSession = null;
    let autoTriggerCoach = false;

    if (status === 'interview') {
      autoTriggerCoach = true;
      interviewSession = await prisma.interviewSession.findFirst({
        where: { userId: user.id, jobId: job.id },
      });

      if (!interviewSession) {
        const matchScore = await prisma.jobMatchScore.findFirst({
          where: { jobHash: job.dedupHash },
        });
        const missingSkills = (matchScore?.missingSkills as string[]) || [
          'GraphQL',
          'Architecture',
        ];

        const resumeProfile = (user as any).resumeProfile;
        const questions = await generateInterviewQuestions(
          job.title,
          job.company,
          job.cleanDescription,
          resumeProfile?.compressedJson || {},
          missingSkills
        );

        interviewSession = await prisma.interviewSession.create({
          data: {
            userId: user.id,
            jobId: job.id,
            questionsJson: questions as any,
          },
        });
      }
    }

    return NextResponse.json({
      success: true,
      feed,
      autoTriggerCoach,
      interviewSession,
    });
  } catch (error) {
    return safeErrorResponse(error, 'api/feed/status');
  }
}
