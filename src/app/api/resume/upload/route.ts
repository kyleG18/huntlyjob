import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { sha256 } from '@/lib/utils';
import { compressResume } from '@/lib/gemini';
import {
  getAuthenticatedUser,
  unauthorizedResponse,
  safeErrorResponse,
  sanitizePlainText,
} from '@/lib/security';
import {
  verifyAndExtractResumeFile,
  MAX_EXTRACTED_RESUME_CHARS,
  MAX_RESUME_FILE_BYTES,
} from '@/lib/fileValidation';

const pastedResumeSchema = z
  .object({
    rawText: z.string().trim().min(50).max(MAX_EXTRACTED_RESUME_CHARS),
    filename: z.string().trim().min(1).max(120).optional().default('Pasted_Resume.txt'),
  })
  .strict();

export async function POST(request: Request) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return unauthorizedResponse();
    }

    const contentType = request.headers.get('content-type') || '';
    let rawText = '';
    let filename = 'uploaded_resume.txt';

    if (contentType.includes('multipart/form-data')) {
      const formData = await request.formData();
      const file = formData.get('file');

      if (!file || !(file instanceof File)) {
        return NextResponse.json({ error: 'No file uploaded' }, { status: 400 });
      }

      if (file.size > MAX_RESUME_FILE_BYTES) {
        return NextResponse.json(
          { error: 'File exceeds the 5 MB maximum size limit.' },
          { status: 400 }
        );
      }

      const buffer = Buffer.from(await file.arrayBuffer());
      const verification = await verifyAndExtractResumeFile(buffer, file.name);

      if (!verification.valid || !verification.extractedText) {
        return NextResponse.json(
          { error: verification.error || 'Invalid or unsupported resume file.' },
          { status: 400 }
        );
      }

      rawText = verification.extractedText;
      filename = verification.safeFilename || 'resume.pdf';
    } else {
      const rawBody = await request.json();
      const parsed = pastedResumeSchema.safeParse(rawBody);
      if (!parsed.success) {
        return NextResponse.json(
          { error: 'Invalid resume text payload (50 to 25,000 characters required).' },
          { status: 400 }
        );
      }
      rawText = sanitizePlainText(parsed.data.rawText, MAX_EXTRACTED_RESUME_CHARS);
      filename = parsed.data.filename.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 120);
    }

    if (!rawText || rawText.trim().length < 50) {
      return NextResponse.json(
        {
          error:
            'Resume text is too short or could not be extracted. Please upload a valid PDF, DOCX, or TXT file.',
        },
        { status: 400 }
      );
    }

    const cappedText = rawText.slice(0, MAX_EXTRACTED_RESUME_CHARS);
    const compressedJson = await compressResume(cappedText);
    const versionHash = sha256(cappedText);

    const profile = await prisma.resumeProfile.upsert({
      where: { userId: user.id },
      update: {
        rawFilename: filename,
        rawResumeText: cappedText,
        resumeVersionHash: versionHash,
        compressedJson: compressedJson as any,
      },
      create: {
        userId: user.id,
        rawFilename: filename,
        rawResumeText: cappedText,
        resumeVersionHash: versionHash,
        compressedJson: compressedJson as any,
      },
    });

    return NextResponse.json({
      success: true,
      profile,
    });
  } catch (error) {
    return safeErrorResponse(error, 'api/resume/upload');
  }
}
