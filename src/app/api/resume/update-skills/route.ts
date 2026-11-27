import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import {
  getAuthenticatedUser,
  unauthorizedResponse,
  safeErrorResponse,
  sanitizePlainText,
} from '@/lib/security';

const updateSkillsSchema = z
  .object({
    skills: z.array(z.string().trim().min(1).max(60)).max(50).optional(),
    years_exp: z.coerce.number().int().min(0).max(60).optional(),
    roles: z.array(z.string().trim().min(1).max(80)).max(20).optional(),
    dealbreakers: z.array(z.string().trim().min(1).max(80)).max(20).optional(),
  })
  .strict();

export async function GET() {
  try {
    const user = await getAuthenticatedUser(true);
    if (!user) {
      return unauthorizedResponse();
    }

    const resumeProfile = (user as any).resumeProfile;
    if (!resumeProfile) {
      return NextResponse.json({ success: true, profile: null });
    }

    return NextResponse.json({
      success: true,
      profile: resumeProfile,
    });
  } catch (error) {
    return safeErrorResponse(error, 'api/resume/update-skills GET');
  }
}

export async function PUT(request: Request) {
  try {
    const user = await getAuthenticatedUser(true);
    if (!user) {
      return unauthorizedResponse();
    }

    const resumeProfile = (user as any).resumeProfile;
    if (!resumeProfile) {
      return NextResponse.json({ error: 'Resume profile not found' }, { status: 404 });
    }

    const rawBody = await request.json();
    const parsed = updateSkillsSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid skills payload' }, { status: 400 });
    }

    const { skills, years_exp, roles, dealbreakers } = parsed.data;

    const currentCompressed = (resumeProfile.compressedJson as any) || {};
    const updatedCompressed = {
      ...currentCompressed,
      ...(skills ? { skills: skills.map((s) => sanitizePlainText(s, 60)) } : {}),
      ...(years_exp !== undefined ? { years_exp } : {}),
      ...(roles ? { roles: roles.map((r) => sanitizePlainText(r, 80)) } : {}),
      ...(dealbreakers
        ? { dealbreakers: dealbreakers.map((d) => sanitizePlainText(d, 80)) }
        : {}),
    };

    const updated = await prisma.resumeProfile.update({
      where: { userId: user.id },
      data: {
        compressedJson: updatedCompressed,
      },
    });

    return NextResponse.json({ success: true, profile: updated });
  } catch (error) {
    return safeErrorResponse(error, 'api/resume/update-skills PUT');
  }
}
