import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { getToken } from 'next-auth/jwt';

// Protected dashboard routes that strictly require authentication
const PROTECTED_ROUTES = ['/scouts', '/tracker', '/resume', '/settings', '/onboarding'];

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const token = await getToken({
    req: request,
    secret: process.env.NEXTAUTH_SECRET || 'huntly-local-jwt-super-secret-key-32chars',
  });

  const onboardingDone = Boolean((token as any)?.onboardingCompletedAt);

  // Landing page is for guests only: send logged-in users to their workspace.
  if (pathname === '/') {
    if (token) {
      const target = onboardingDone ? '/radar' : '/onboarding';
      return NextResponse.redirect(new URL(target, request.url));
    }
    return NextResponse.next();
  }

  const isProtected = PROTECTED_ROUTES.some((route) => pathname.startsWith(route));

  if (isProtected && !token) {
    const signInUrl = new URL('/', request.url);
    signInUrl.searchParams.set('auth', 'signin');
    signInUrl.searchParams.set('callbackUrl', pathname);
    return NextResponse.redirect(signInUrl);
  }

  // Already finished setup: the wizard is not re-enterable.
  if (pathname.startsWith('/onboarding') && token && onboardingDone) {
    return NextResponse.redirect(new URL('/radar', request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/', '/scouts/:path*', '/tracker/:path*', '/resume/:path*', '/settings/:path*', '/onboarding/:path*'],
};
