import mammoth from 'mammoth';
import { sanitizePlainText } from './security';

export const MAX_RESUME_FILE_BYTES = 5 * 1024 * 1024; // 5 MB
export const MAX_EXTRACTED_RESUME_CHARS = 25_000; // 25,000 characters

export interface VerifiedResumeFileResult {
  valid: boolean;
  error?: string;
  detectedType?: 'pdf' | 'docx' | 'txt';
  extractedText?: string;
  safeFilename?: string;
}

/**
 * Checks if buffer starts with PDF magic bytes: %PDF- (0x25 0x50 0x44 0x46 0x2D)
 */
export function hasPdfMagicBytes(buffer: Buffer): boolean {
  if (buffer.length < 5) return false;
  return (
    buffer[0] === 0x25 && // %
    buffer[1] === 0x50 && // P
    buffer[2] === 0x44 && // D
    buffer[3] === 0x46 && // F
    buffer[4] === 0x2d    // -
  );
}

/**
 * Checks if buffer starts with PK\x03\x04 ZIP signature AND contains Word XML structure (word/document.xml)
 */
export function hasDocxMagicBytes(buffer: Buffer): boolean {
  if (buffer.length < 30) return false;
  const isPkZip =
    buffer[0] === 0x50 && // P
    buffer[1] === 0x4b && // K
    buffer[2] === 0x03 &&
    buffer[3] === 0x04;

  if (!isPkZip) return false;

  // Verify OpenXML Word document structure inside the ZIP container
  const hasWordDocumentXml = buffer.includes(Buffer.from('word/document.xml', 'ascii'));
  const hasContentTypesXml = buffer.includes(Buffer.from('[Content_Types].xml', 'ascii'));

  return hasWordDocumentXml && hasContentTypesXml;
}

/**
 * Validates that a buffer is genuine UTF-8 plain text without binary headers, null bytes, or HTML/script payloads.
 */
export function isValidPlainTextBuffer(buffer: Buffer): boolean {
  if (buffer.length === 0) return false;

  // Reject known binary signatures disguised as text
  const forbiddenPrefixes: number[][] = [
    [0x25, 0x50, 0x44, 0x46], // %PDF
    [0x50, 0x4b, 0x03, 0x04], // PK zip
    [0x89, 0x50, 0x4e, 0x47], // PNG
    [0xff, 0xd8, 0xff],       // JPEG
    [0x47, 0x49, 0x46, 0x38], // GIF8
    [0x4d, 0x5a],             // MZ (Windows PE/EXE)
    [0x7f, 0x45, 0x4c, 0x46], // ELF binary
  ];

  for (const prefix of forbiddenPrefixes) {
    if (
      buffer.length >= prefix.length &&
      prefix.every((byte, idx) => buffer[idx] === byte)
    ) {
      return false;
    }
  }

  // Reject any null bytes or control characters (except \t, \n, \r)
  const checkLength = Math.min(buffer.length, 65536);
  for (let i = 0; i < checkLength; i++) {
    const byte = buffer[i];
    if (byte === 0x00) return false;
    if (byte < 0x09 || (byte > 0x0d && byte < 0x20)) {
      return false;
    }
  }

  try {
    const decoder = new TextDecoder('utf-8', { fatal: true });
    decoder.decode(buffer);
    return true;
  } catch {
    return false;
  }
}

/**
 * Performs strict magic-byte verification and text extraction on an uploaded resume file.
 */
export async function verifyAndExtractResumeFile(
  buffer: Buffer,
  originalFilename: string
): Promise<VerifiedResumeFileResult> {
  if (!buffer || buffer.length === 0) {
    return { valid: false, error: 'Uploaded file is empty.' };
  }

  if (buffer.length > MAX_RESUME_FILE_BYTES) {
    return {
      valid: false,
      error: 'File exceeds the 5 MB maximum size limit.',
    };
  }

  const safeFilename =
    originalFilename
      .replace(/[^a-zA-Z0-9._-]/g, '_')
      .slice(0, 120) || 'resume.pdf';
  const lowerName = safeFilename.toLowerCase();

  const isPdfMagic = hasPdfMagicBytes(buffer);
  const isDocxMagic = hasDocxMagicBytes(buffer);

  // If file claims to be .pdf, it MUST have %PDF- magic bytes
  if (lowerName.endsWith('.pdf')) {
    if (!isPdfMagic) {
      return {
        valid: false,
        error: 'Invalid PDF file: file signature does not match %PDF- magic bytes.',
      };
    }

    try {
      const pdfParse = require('pdf-parse');
      const pdfData = await pdfParse(buffer);
      const cleanText = sanitizePlainText(pdfData.text || '', MAX_EXTRACTED_RESUME_CHARS);
      return {
        valid: true,
        detectedType: 'pdf',
        extractedText: cleanText.slice(0, MAX_EXTRACTED_RESUME_CHARS),
        safeFilename,
      };
    } catch {
      return {
        valid: false,
        error: 'Corrupted or unreadable PDF document structure.',
      };
    }
  }

  // If file claims to be .docx, it MUST have PK\x03\x04 + word/document.xml
  if (lowerName.endsWith('.docx')) {
    if (!isDocxMagic) {
      return {
        valid: false,
        error: 'Invalid DOCX file: file signature does not match OpenXML Word structure.',
      };
    }

    try {
      const result = await mammoth.extractRawText({ buffer });
      const cleanText = sanitizePlainText(result.value || '', MAX_EXTRACTED_RESUME_CHARS);
      return {
        valid: true,
        detectedType: 'docx',
        extractedText: cleanText.slice(0, MAX_EXTRACTED_RESUME_CHARS),
        safeFilename,
      };
    } catch {
      return {
        valid: false,
        error: 'Corrupted or unreadable DOCX document.',
      };
    }
  }

  // If file claims to be .txt (or if magic bytes match PDF/DOCX regardless of extension)
  if (isPdfMagic) {
    try {
      const pdfParse = require('pdf-parse');
      const pdfData = await pdfParse(buffer);
      const cleanText = sanitizePlainText(pdfData.text || '', MAX_EXTRACTED_RESUME_CHARS);
      return {
        valid: true,
        detectedType: 'pdf',
        extractedText: cleanText.slice(0, MAX_EXTRACTED_RESUME_CHARS),
        safeFilename,
      };
    } catch {
      return { valid: false, error: 'Unreadable PDF buffer.' };
    }
  }

  if (isDocxMagic) {
    try {
      const result = await mammoth.extractRawText({ buffer });
      const cleanText = sanitizePlainText(result.value || '', MAX_EXTRACTED_RESUME_CHARS);
      return {
        valid: true,
        detectedType: 'docx',
        extractedText: cleanText.slice(0, MAX_EXTRACTED_RESUME_CHARS),
        safeFilename,
      };
    } catch {
      return { valid: false, error: 'Unreadable DOCX buffer.' };
    }
  }

  if (lowerName.endsWith('.txt')) {
    if (!isValidPlainTextBuffer(buffer)) {
      return {
        valid: false,
        error: 'Invalid TXT file: binary content or invalid UTF-8 byte sequence detected.',
      };
    }

    const rawText = buffer.toString('utf-8');
    const cleanText = sanitizePlainText(rawText, MAX_EXTRACTED_RESUME_CHARS);
    return {
      valid: true,
      detectedType: 'txt',
      extractedText: cleanText.slice(0, MAX_EXTRACTED_RESUME_CHARS),
      safeFilename,
    };
  }

  return {
    valid: false,
    error: 'Unsupported file format or invalid magic bytes. Only genuine PDF (.pdf), Word (.docx), and UTF-8 (.txt) files are accepted.',
  };
}
