import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { checkRateLimit, getClientIp, rateLimitExceededResponse } from '@/lib/rateLimit';
import { safeErrorResponse } from '@/lib/security';

const previewQuerySchema = z.object({
  role: z.string().trim().max(80).default(''),
  setup: z
    .enum(['', 'all', 'any', 'remote_global', 'remote_regional', 'hybrid', 'onsite'])
    .default(''),
});

export async function GET(request: Request) {
  try {
    // Sliding-window rate limit: max 30 requests / minute per IP
    const ip = getClientIp(request);
    const rl = checkRateLimit(`preview:${ip}`, 30, 60_000);
    if (!rl.allowed) {
      return rateLimitExceededResponse(rl);
    }

    const { searchParams } = new URL(request.url);
    const parsed = previewQuerySchema.safeParse({
      role: searchParams.get('role') || '',
      setup: searchParams.get('setup') || '',
    });

    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid query parameters' }, { status: 400 });
    }

    const { role: roleQuery, setup: setupQuery } = parsed.data;

    const whereClause: any = {};
    if (roleQuery) {
      whereClause.OR = [
        { title: { contains: roleQuery } },
        { cleanDescription: { contains: roleQuery } },
      ];
    }

    if (setupQuery && setupQuery !== 'any' && setupQuery !== 'all') {
      whereClause.workSetup = setupQuery;
    }

    const jobs = await prisma.job.findMany({
      where: whereClause,
      take: 6,
      orderBy: { postedAt: 'desc' },
      select: {
        id: true,
        title: true,
        company: true,
        companyLogoUrl: true,
        location: true,
        workSetup: true,
        salaryDisplay: true,
        salaryMinUsd: true,
        sourceName: true,
        sourceType: true,
        repostCount60d: true,
        postedAt: true,
      },
    });

    const enrichedJobs = jobs.map((job, idx) => {
      let previewScore = 92 - idx * 3;
      if (job.repostCount60d >= 3) {
        previewScore = 68;
      }
      return {
        ...job,
        previewScore,
        matchedSkills: ['TypeScript', 'React', 'Next.js', 'Node.js'].slice(0, 3 + (idx % 2)),
      };
    });

    return NextResponse.json({
      success: true,
      jobs: enrichedJobs,
      totalAvailable: await prisma.job.count(),
    });
  } catch (error) {
    return safeErrorResponse(error, 'api/public/preview-jobs');
  }
}
