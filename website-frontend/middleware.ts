// middleware.ts
import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // 1. Array of exact paths you want to bypass
  const excludedPaths = ['/', '/contact', '/test'];

  // 2. If the current path is in the excluded list, skip middleware
  if (excludedPaths.includes(pathname)) {
    return NextResponse.next();
  }

  // Read the cookie
  const token = request.cookies.get('auth_token')?.value

  // Clone the request headers and add the Authorization header
  const requestHeaders = new Headers(request.headers)
  if (token) {
    requestHeaders.set('Authorization', `Bearer ${token}`)
  }

  const response = await fetch('http://localhost:8080/validate', {
    method: 'GET',
    headers: requestHeaders,
    cache: 'no-store',
  })

  console.log(response.status);
  if(!response.ok){
    throw new Error("Error:"+response.status);
  }

  // Redirect to /validate
  return NextResponse.next();
}

export const config = {
  // Keep your original matcher for static files
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|gif|svg|webp|ico|css|js|woff2?)$).*)',
  ],
}