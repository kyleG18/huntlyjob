import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import {
  getAuthenticatedUser,
  unauthorizedResponse,
  safeErrorResponse,
  sanitizePlainText,
} from '@/lib/security';

const createScoutSchema = z
  .object({
    title: z.string().trim().min(1).max(120),
    includeKeywords: z.array(z.string().trim().min(1).max(60)).min(1).max(20),
    excludeKeywords: z.array(z.string().trim().min(1).max(60)).max(20).optional().default([]),
    workSetup: z
      .enum(['remote_global', 'remote_regional', 'hybrid', 'onsite', 'any'])
      .optional()
      .default('remote_global'),
    minSalaryUsd: z.coerce.number().int().min(0).max(1_000_000).nullable().optional(),
    directAtsOnly: z.boolean().optional().default(false),
    channels: z
      .object({
        telegram: z.boolean().default(true),
        email: z.boolean().default(true),
        push: z.boolean().default(false),
      })
      .strict()
      .optional()
      .default({ telegram: true, email: true, push: false }),
  })
  .strict();

const updateScoutSchema = z
  .object({
    id: z.string().uuid(),
    isActive: z.boolean().optional(),
    title: z.string().trim().min(1).max(120).optional(),
    includeKeywords: z.array(z.string().trim().min(1).max(60)).min(1).max(20).optional(),
    excludeKeywords: z.array(z.string().trim().min(1).max(60)).max(20).optional(),
    workSetup: z
      .enum(['remote_global', 'remote_regional', 'hybrid', 'onsite', 'any'])
      .optional(),
    minSalaryUsd: z.coerce.number().int().min(0).max(1_000_000).nullable().optional(),
    directAtsOnly: z.boolean().optional(),
    channels: z
      .object({
        telegram: z.boolean(),
        email: z.boolean(),
        push: z.boolean(),
      })
      .strict()
      .optional(),
  })
  .strict();

const deleteScoutQuerySchema = z.object({
  id: z.string().uuid(),
});

export async function GET() {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return unauthorizedResponse();
    }

    const scouts = await prisma.alertRule.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: 'desc' },
      include: {
        _count: {
          select: { userJobFeeds: true },
        },
      },
    });

    return NextResponse.json({
      success: true,
      scouts,
      planTier: user.planTier,
      maxScouts: user.planTier === 'free' ? 2 : 999,
    });
  } catch (error) {
    return safeErrorResponse(error, 'api/scouts GET');
  }
}

export async function POST(request: Request) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return unauthorizedResponse();
    }

    const existingCount = await prisma.alertRule.count({
      where: { userId: user.id },
    });

    if (user.planTier === 'free' && existingCount >= 2) {
      return NextResponse.json(
        {
          error:
            'Free plan is limited to 2 active scouts. Please upgrade to Pro for unlimited scouts.',
        },
        { status: 403 }
      );
    }

    const rawBody = await request.json();
    const parsed = createScoutSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid scout payload' }, { status: 400 });
    }

    const data = parsed.data;
    const newScout = await prisma.alertRule.create({
      data: {
        userId: user.id,
        title: sanitizePlainText(data.title, 120),
        includeKeywords: data.includeKeywords.map((k) => sanitizePlainText(k, 60)),
        excludeKeywords:
          user.planTier === 'free'
            ? []
            : data.excludeKeywords.map((k) => sanitizePlainText(k, 60)),
        workSetup: data.workSetup,
        minSalaryUsd: data.minSalaryUsd ?? null,
        directAtsOnly: user.planTier === 'free' ? false : data.directAtsOnly,
        channels: data.channels,
        isActive: true,
      },
    });

    return NextResponse.json({ success: true, scout: newScout });
  } catch (error) {
    return safeErrorResponse(error, 'api/scouts POST');
  }
}

export async function PUT(request: Request) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return unauthorizedResponse();
    }

    const rawBody = await request.json();
    const parsed = updateScoutSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid update payload' }, { status: 400 });
    }

    const { id, isActive, title, includeKeywords, excludeKeywords, workSetup, minSalaryUsd, directAtsOnly, channels } =
      parsed.data;

    // Composite ownership verification
    const existing = await prisma.alertRule.findFirst({
      where: { id, userId: user.id },
    });

    if (!existing) {
      return NextResponse.json({ error: 'Scout not found' }, { status: 404 });
    }

    const updated = await prisma.alertRule.update({
      where: { id: existing.id },
      data: {
        ...(typeof isActive === 'boolean' ? { isActive } : {}),
        ...(title ? { title: sanitizePlainText(title, 120) } : {}),
        ...(includeKeywords
          ? { includeKeywords: includeKeywords.map((k) => sanitizePlainText(k, 60)) }
          : {}),
        ...(excludeKeywords && user.planTier !== 'free'
          ? { excludeKeywords: excludeKeywords.map((k) => sanitizePlainText(k, 60)) }
          : {}),
        ...(workSetup ? { workSetup } : {}),
        ...(minSalaryUsd !== undefined ? { minSalaryUsd } : {}),
        ...(typeof directAtsOnly === 'boolean' && user.planTier !== 'free'
          ? { directAtsOnly }
          : {}),
        ...(channels ? { channels } : {}),
      },
    });

    return NextResponse.json({ success: true, scout: updated });
  } catch (error) {
    return safeErrorResponse(error, 'api/scouts PUT');
  }
}

export async function PATCH(request: Request) {
  return PUT(request);
}

export async function DELETE(request: Request) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return unauthorizedResponse();
    }

    const { searchParams } = new URL(request.url);
    const parsed = deleteScoutQuerySchema.safeParse({ id: searchParams.get('id') });
    if (!parsed.success) {
      return NextResponse.json({ error: 'Valid scout ID is required' }, { status: 400 });
    }

    const deleted = await prisma.alertRule.deleteMany({
      where: { id: parsed.data.id, userId: user.id },
    });

    if (deleted.count === 0) {
      return NextResponse.json({ error: 'Scout not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    return safeErrorResponse(error, 'api/scouts DELETE');
  }
}
