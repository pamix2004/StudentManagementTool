import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const excludedPaths = ['/', '/contact', '/test','/login','/register','/logout'];

  if (excludedPaths.includes(pathname)) {
    return NextResponse.next();
  }

  const token = request.cookies.get('auth_token')?.value
  if (!token) {
    throw new Error('Missing auth_token cookie');
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|gif|svg|webp|ico|css|js|woff2?)$).*)',
  ],
}
