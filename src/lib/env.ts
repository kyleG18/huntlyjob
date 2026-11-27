import { z } from 'zod';

const productionEnvSchema = z.object({
  DATABASE_URL: z.string().min(10, 'DATABASE_URL is required in production'),
  NEXTAUTH_SECRET: z
    .string()
    .min(32, 'NEXTAUTH_SECRET must be at least 32 characters in production')
    .refine(
      (val) => !val.includes('replace_with_') && val !== 'huntly-local-jwt-super-secret-key-32chars',
      'NEXTAUTH_SECRET must not use placeholder or dev default in production'
    ),
  GEMINI_API_KEY: z
    .string()
    .min(10, 'GEMINI_API_KEY is required in production')
    .refine((val) => !val.includes('YOUR_GEMINI_API_KEY'), 'GEMINI_API_KEY cannot be a placeholder'),
  TELEGRAM_BOT_TOKEN: z
    .string()
    .min(10, 'TELEGRAM_BOT_TOKEN is required in production')
    .refine(
      (val) => !val.includes('mock') && !val.includes('YOUR_TELEGRAM_BOT_TOKEN'),
      'TELEGRAM_BOT_TOKEN cannot be a mock/placeholder in production'
    ),
  CRON_SECRET: z
    .string()
    .min(16, 'CRON_SECRET is required in production')
    .refine((val) => !val.includes('replace_with_'), 'CRON_SECRET cannot be a placeholder in production'),
});

let envValidated = false;

/**
 * Validates critical environment variables at startup.
 * Throws a clear error in NODE_ENV === "production" if required secrets are missing.
 */
export function validateStartupEnv(): void {
  if (envValidated) return;

  // Skip strict production secret throwing during Next.js static build phase
  const isNextBuildPhase = process.env.NEXT_PHASE === 'phase-production-build';

  if (process.env.NODE_ENV === 'production' && !isNextBuildPhase) {
    const parsed = productionEnvSchema.safeParse(process.env);
    if (!parsed.success) {
      const issues = parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ');
      throw new Error(`[Huntly Security] Production environment validation failed: ${issues}`);
    }
  }

  envValidated = true;
}

/**
 * Strictly checks that the server is running in local development mode
 * AND that NEXT_PUBLIC_APP_URL / NEXTAUTH_URL points to localhost, 127.0.0.1, or a Laragon .test vhost.
 */
export function isLocalDevEnvironment(): boolean {
  if (process.env.NODE_ENV !== 'development') {
    return false;
  }

  const rawUrl = process.env.NEXT_PUBLIC_APP_URL || process.env.NEXTAUTH_URL || 'http://localhost:5000';
  try {
    const parsed = new URL(rawUrl);
    const host = parsed.hostname.toLowerCase();
    return (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host.endsWith('.test') ||
      host.endsWith('.local')
    );
  } catch {
    return false;
  }
}
