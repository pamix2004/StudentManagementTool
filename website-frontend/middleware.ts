// middleware.ts
import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // 1. Array of exact paths you want to bypass
  const excludedPaths = ['/', '/contact', '/test','/login','/register','/logout'];

  // 2. If the current path is in the excluded list, skip middleware
  if (excludedPaths.includes(pathname)) {
    return NextResponse.next();
  }

  // Only check that the cookie exists - the token itself is validated elsewhere
  const token = request.cookies.get('auth_token')?.value
  if (!token) {
    throw new Error('Missing auth_token cookie');
  }

  return NextResponse.next();
}

export const config = {
  // Keep your original matcher for static files
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|gif|svg|webp|ico|css|js|woff2?)$).*)',
  ],
}
