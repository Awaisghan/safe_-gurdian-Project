import { NextRequest, NextResponse } from 'next/server';
import { decrypt } from '@/lib/session';

// Routes that require a valid session
const PROTECTED = ['/dashboard'];
// Routes that logged-in users should not revisit
const AUTH_ROUTES = ['/login', '/create-account'];

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get('sg_session')?.value;
  const session = await decrypt(token);

  const isProtected = PROTECTED.some((p) => pathname.startsWith(p));
  const isAuthRoute = AUTH_ROUTES.some((p) => pathname.startsWith(p));

  if (isProtected && !session) {
    // Not logged in → go to login
    return NextResponse.redirect(new URL('/login', request.url));
  }

  if (isAuthRoute && session) {
    // Already logged in → go to dashboard
    return NextResponse.redirect(new URL('/dashboard', request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/dashboard/:path*', '/login', '/create-account'],
};
