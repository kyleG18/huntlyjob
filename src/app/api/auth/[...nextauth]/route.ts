import NextAuth from 'next-auth';
import { NextResponse } from 'next/server';
import { authOptions } from '@/lib/auth';
import { isLocalDevEnvironment } from '@/lib/env';
import { checkRateLimit, getClientIp, rateLimitExceededResponse } from '@/lib/rateLimit';

const nextAuthHandler = NextAuth(authOptions);

async function wrappedAuthHandler(req: Request, ctx: any) {
  const url = new URL(req.url);

  // Enforce 403 Forbidden on dev-login callback outside local development
  if (url.pathname.includes('dev-login') && !isLocalDevEnvironment()) {
    return NextResponse.json(
      { error: 'Forbidden: Dev login is restricted to local development.' },
      { status: 403 }
    );
  }

  // Enforce sliding-window rate limit (15 req / min per IP) on POST auth actions
  if (req.method === 'POST') {
    const ip = getClientIp(req);
    const rl = checkRateLimit(`auth:${ip}`, 15, 60_000);
    if (!rl.allowed) {
      return rateLimitExceededResponse(rl);
    }
  }

  return nextAuthHandler(req as any, ctx);
}

export { wrappedAuthHandler as GET, wrappedAuthHandler as POST };
