import { type NextRequest, NextResponse } from 'next/server';
import {
  clearSession,
  forwardSession,
  readAccessToken,
  readRefreshToken,
  writeSession,
} from '@/features/auth/session-cookies';
import { refreshSession } from '@/features/auth/session-refresh';
import type { TokenResponse } from '@/features/auth/types';
import {
  CONFIRM_ACCOUNT_PATH,
  FORGOT_PASSWORD_PATH,
  PRIVACY_PATH,
  RESET_PASSWORD_PATH,
} from '@/shared/navigation/paths';
import { safeNextPath } from '@/shared/navigation/safe-path';
import {
  contentSecurityPolicy,
  createNonce,
  CSP_HEADER,
} from '@/shared/security/content-security-policy';

const LOGIN_PATH = '/login';
const AUTH_PAGES = new Set([LOGIN_PATH, '/register']);
const PUBLIC_PAGES = new Set([
  ...AUTH_PAGES,
  PRIVACY_PATH,
  FORGOT_PASSWORD_PATH,
  RESET_PASSWORD_PATH,
  CONFIRM_ACCOUNT_PATH,
]);
const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);
const PHOTO_ROUTES_PREFIX = '/photos/';

function isCrossOriginWrite(request: NextRequest): boolean {
  if (SAFE_METHODS.has(request.method)) {
    return false;
  }
  const origin = request.headers.get('origin');
  if (!origin) {
    return true;
  }
  const forwardedHost = request.headers.get('x-forwarded-host')?.split(',')[0]?.trim();
  const host = forwardedHost || request.headers.get('host');
  try {
    return new URL(origin).host !== host;
  } catch {
    return true;
  }
}

function redirectTo(request: NextRequest, path: string): NextResponse {
  return NextResponse.redirect(new URL(path, request.url));
}

export async function proxy(request: NextRequest): Promise<NextResponse> {
  const policy = contentSecurityPolicy(createNonce(), process.env.NODE_ENV === 'development');
  request.headers.set(CSP_HEADER, policy);
  const response = await route(request);
  response.headers.set(CSP_HEADER, policy);
  return response;
}

async function route(request: NextRequest): Promise<NextResponse> {
  if (isCrossOriginWrite(request)) {
    return new NextResponse(null, { status: 403 });
  }

  let authenticated = readAccessToken(request.cookies) !== undefined;
  let renewed: TokenResponse | undefined;
  let rejected = false;

  const refreshToken = readRefreshToken(request.cookies);
  if (!authenticated && refreshToken) {
    const result = await refreshSession(refreshToken);
    if (result.ok) {
      renewed = result.tokens;
      authenticated = true;
      forwardSession(request.cookies, renewed);
    } else {
      rejected = result.reason === 'invalid';
    }
  }

  const { pathname, search, searchParams } = request.nextUrl;
  const onAuthPage = AUTH_PAGES.has(pathname);

  let response: NextResponse;
  if (!authenticated && pathname.startsWith(PHOTO_ROUTES_PREFIX)) {
    response = NextResponse.json({ code: 'UNAUTHENTICATED' }, { status: 401 });
  } else if (!authenticated && !PUBLIC_PAGES.has(pathname)) {
    const login = new URL(LOGIN_PATH, request.url);
    login.searchParams.set('next', `${pathname}${search}`);
    response = NextResponse.redirect(login);
  } else if (authenticated && onAuthPage) {
    response = redirectTo(request, safeNextPath(searchParams.get('next')));
  } else {
    response = NextResponse.next({ request: { headers: request.headers } });
  }

  if (renewed) {
    writeSession(response.cookies, renewed);
  }
  if (rejected) {
    clearSession(response.cookies);
  }
  return response;
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|webp|ico)$).*)'],
};
