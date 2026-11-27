import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import {
  generateInterviewQuestions,
  gradeInterviewAnswer,
  InterviewQuestionItem,
} from '@/lib/gemini';
import {
  getAuthenticatedUser,
  unauthorizedResponse,
  safeErrorResponse,
  sanitizePlainText,
  sanitizeExternalUrl,
  atomicIncrementUserQuota,
} from '@/lib/security';
import { checkRateLimit, rateLimitExceededResponse } from '@/lib/rateLimit';

const getCoachQuerySchema = z.object({
  jobId: z.string().min(1).max(64),
});

const gradeAnswerSchema = z
  .object({
    jobId: z.string().min(1).max(64),
    questionId: z.string().min(1).max(32),
    userAnswer: z.string().trim().min(2).max(5000),
  })
  .strict();

export async function GET(request: Request) {
  try {
    const user = await getAuthenticatedUser(true);
    if (!user) {
      return unauthorizedResponse();
    }

    const rl = checkRateLimit(`ai-coach:${user.id}`, 10, 60_000);
    if (!rl.allowed) {
      return rateLimitExceededResponse(rl);
    }

    const { searchParams } = new URL(request.url);
    const parsedQuery = getCoachQuerySchema.safeParse({
      jobId: searchParams.get('jobId'),
    });

    if (!parsedQuery.success) {
      return NextResponse.json({ error: 'Valid jobId is required' }, { status: 400 });
    }

    const { jobId } = parsedQuery.data;
    const job = await prisma.job.findUnique({ where: { id: jobId } });
    if (!job) {
      return NextResponse.json({ error: 'Job not found' }, { status: 404 });
    }

    let sessionRecord = await prisma.interviewSession.findFirst({
      where: { userId: user.id, jobId: job.id },
    });

    if (!sessionRecord) {
      if (user.planTier === 'sprint_pass') {
        const allowed = await atomicIncrementUserQuota(user.id, 'sprintSessionsUsed', 3);
        if (!allowed) {
          return NextResponse.json(
            {
              error:
                'Sprint Pass includes up to 3 interview coaching sessions. Upgrade to Pro Monthly for unlimited sessions.',
            },
            { status: 403 }
          );
        }
      }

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

      sessionRecord = await prisma.interviewSession.create({
        data: {
          userId: user.id,
          jobId: job.id,
          questionsJson: questions as any,
        },
      });
    }

    const questions = sessionRecord.questionsJson as unknown as InterviewQuestionItem[];
    const isPro = user.planTier !== 'free';
    const questionsAvailable = isPro ? questions : questions.slice(0, 3);

    return NextResponse.json({
      success: true,
      job: {
        ...job,
        applyUrl: sanitizeExternalUrl(job.applyUrl, 'https://gethuntly.com')!,
      },
      sessionId: sessionRecord.id,
      questions: questionsAvailable,
      totalQuestions: questions.length,
      isPro,
      overallScore: sessionRecord.overallScore,
    });
  } catch (error) {
    return safeErrorResponse(error, 'api/ai/interview-coach GET');
  }
}

export async function POST(request: Request) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return unauthorizedResponse();
    }

    // Sliding-window rate limit: max 10 requests / minute per authenticated user
    const rl = checkRateLimit(`ai-coach:${user.id}`, 10, 60_000);
    if (!rl.allowed) {
      return rateLimitExceededResponse(rl);
    }

    const rawBody = await request.json();
    const parsed = gradeAnswerSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Invalid answer submission payload' },
        { status: 400 }
      );
    }

    const { jobId, questionId, userAnswer } = parsed.data;
    const cleanAnswer = sanitizePlainText(userAnswer, 5000);

    // Composite ownership check: userId MUST own the interviewSession
    const sessionRecord = await prisma.interviewSession.findFirst({
      where: { userId: user.id, jobId },
    });

    if (!sessionRecord) {
      return NextResponse.json({ error: 'Interview session not found' }, { status: 404 });
    }

    const questions = sessionRecord.questionsJson as unknown as InterviewQuestionItem[];
    const targetQ = questions.find((q) => q.id === questionId);

    if (!targetQ) {
      return NextResponse.json({ error: 'Question not found in session' }, { status: 404 });
    }

    const grade = await gradeInterviewAnswer(
      targetQ.question,
      targetQ.gapContext,
      targetQ.idealFramework,
      cleanAnswer
    );

    const clampedStarScore = Math.min(10, Math.max(0, Math.round(grade.starScore)));

    targetQ.userAnswer = cleanAnswer;
    targetQ.starScore = clampedStarScore;
    targetQ.aiFeedback = grade.aiFeedback;
    targetQ.improvedAnswer = grade.improvedAnswer;

    const answered = questions.filter((q) => q.starScore !== undefined);
    const totalScore = answered.reduce((acc, q) => acc + (q.starScore || 0), 0);
    const overallScore = answered.length > 0 ? Math.round(totalScore / answered.length) : 0;

    await prisma.interviewSession.update({
      where: { id: sessionRecord.id },
      data: {
        questionsJson: questions as any,
        overallScore,
        completedAt: answered.length >= 3 ? new Date() : null,
      },
    });

    return NextResponse.json({
      success: true,
      grade: {
        ...grade,
        starScore: clampedStarScore,
      },
      overallScore,
      updatedQuestions: questions,
    });
  } catch (error) {
    return safeErrorResponse(error, 'api/ai/interview-coach POST');
  }
}
