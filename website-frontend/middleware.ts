import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { isTokenExpiredOrExpiringSoon } from '@/lib/jwt'
import { refreshJwtToken } from '@/lib/api/auth'
import { accessTokenMaxAge, authCookieOptions, REFRESH_TOKEN_MAX_AGE } from '@/lib/authCookie'

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // The activation and password reset links from emails must also work for users who are not logged in.
  const excludedPaths = ['/', '/contact', '/login','/register','/logout','/core-service/activateAccount',
    '/forgot-password','/reset-password'];

  if (excludedPaths.includes(pathname)) {
    return NextResponse.next();
  }

  const token = request.cookies.get('auth_token')?.value;
  const refreshToken = request.cookies.get('refresh_token')?.value;

  //Our jwt token is present and will not expire in the next 2 minutes, nothing to do
  if (token && !isTokenExpiredOrExpiringSoon(token)) {
    return NextResponse.next();
  }

  //The jwt token is missing, expired or expires soon. Without a refresh token there is no way to get a new one
  if (!refreshToken) {
    return redirectToLogin(request);
  }

  const result = await refreshJwtToken(refreshToken);
  if (!result.ok) {
    //The refresh token is invalid or revoked, the user has to log in again
    if (result.reason === 'unauthorized') {
      return redirectToLogin(request);
    }
    //The backend could not be reached, let the page load anyway so it can show its own "Is the server running?" error
    return NextResponse.next();
  }

  const { access_token, refresh_token } = result.tokens;

  //Put the new tokens into this request's cookies, so pages rendered for this request already send the new jwt token
  request.cookies.set('auth_token', access_token);
  request.cookies.set('refresh_token', refresh_token);
  const response = NextResponse.next({ request: { headers: request.headers } });

  //And send them to the browser for the next requests. The old refresh token is revoked now, so both must be saved
  response.cookies.set('auth_token', access_token, { ...authCookieOptions, maxAge: accessTokenMaxAge(access_token) });
  response.cookies.set('refresh_token', refresh_token, { ...authCookieOptions, maxAge: REFRESH_TOKEN_MAX_AGE });
  return response;
}

function redirectToLogin(request: NextRequest) {
  const response = NextResponse.redirect(new URL('/login', request.url));
  response.cookies.delete('auth_token');
  response.cookies.delete('refresh_token');
  return response;
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|gif|svg|webp|ico|css|js|woff2?)$).*)',
  ],
}
