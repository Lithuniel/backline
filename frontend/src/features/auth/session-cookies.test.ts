import { NextRequest, NextResponse } from 'next/server';
import { describe, expect, test, vi } from 'vitest';
import {
  clearSession,
  forwardSession,
  readAccessToken,
  readRefreshToken,
  REFRESH_MAX_AGE_SECONDS,
  sessionCookieNames,
  writeDemoSession,
  writeSession,
} from '@/features/auth/session-cookies';
import type { TokenResponse } from '@/features/auth/types';

const tokens: TokenResponse = {
  tokenType: 'Bearer',
  accessToken: 'access-value',
  expiresIn: 900,
  refreshToken: 'refresh-value',
};

function setCookies(response: NextResponse): string[] {
  return response.headers.getSetCookie();
}

describe('session cookies', () => {
  test('It uses __Host- names when cookies are Secure', () => {
    expect(sessionCookieNames()).toEqual({
      access: '__Host-bl_access',
      refresh: '__Host-bl_refresh',
    });
  });

  test('It drops the __Host- prefix when Secure is disabled', () => {
    vi.stubEnv('SESSION_COOKIE_SECURE', 'false');

    expect(sessionCookieNames()).toEqual({ access: 'bl_access', refresh: 'bl_refresh' });
  });

  test('It writes both cookies httpOnly, Secure, SameSite=Lax and path /', () => {
    const response = NextResponse.next();

    writeSession(response.cookies, tokens);

    const [access, refresh] = setCookies(response);
    expect(access).toContain('__Host-bl_access=access-value');
    expect(refresh).toContain('__Host-bl_refresh=refresh-value');
    for (const cookie of [access, refresh]) {
      expect(cookie).toContain('HttpOnly');
      expect(cookie).toContain('Secure');
      expect(cookie).toMatch(/SameSite=lax/i);
      expect(cookie).toContain('Path=/');
      expect(cookie).not.toContain('Domain=');
    }
  });

  test('It expires the access cookie 30 seconds before the token', () => {
    const response = NextResponse.next();

    writeSession(response.cookies, tokens);

    expect(setCookies(response)[0]).toContain('Max-Age=870');
  });

  test('It keeps the refresh cookie for 14 days', () => {
    const response = NextResponse.next();

    writeSession(response.cookies, tokens);

    expect(REFRESH_MAX_AGE_SECONDS).toBe(14 * 24 * 60 * 60);
    expect(setCookies(response)[1]).toContain(`Max-Age=${REFRESH_MAX_AGE_SECONDS}`);
  });

  test('It never gives the access cookie a non-positive lifetime', () => {
    const response = NextResponse.next();

    writeSession(response.cookies, { ...tokens, expiresIn: 10 });

    expect(setCookies(response)[0]).toContain('Max-Age=1');
  });

  test('It omits Secure when SESSION_COOKIE_SECURE is false', () => {
    vi.stubEnv('SESSION_COOKIE_SECURE', 'false');
    const response = NextResponse.next();

    writeSession(response.cookies, tokens);

    expect(setCookies(response)[0]).toContain('bl_access=access-value');
    expect(setCookies(response)[0]).not.toContain('Secure');
  });

  test('It clears both cookies with Max-Age=0 and the same attributes', () => {
    const response = NextResponse.next();

    clearSession(response.cookies);

    const cleared = setCookies(response);
    expect(cleared).toHaveLength(2);
    for (const cookie of cleared) {
      expect(cookie).toContain('Max-Age=0');
      expect(cookie).toContain('Secure');
      expect(cookie).toContain('Path=/');
    }
  });

  test('It reads the tokens from the request cookies', () => {
    const request = new NextRequest('http://localhost:3000/', {
      headers: { cookie: '__Host-bl_access=a1; __Host-bl_refresh=r1' },
    });

    expect(readAccessToken(request.cookies)).toBe('a1');
    expect(readRefreshToken(request.cookies)).toBe('r1');
  });

  test('It returns undefined for missing or empty cookies', () => {
    const request = new NextRequest('http://localhost:3000/', {
      headers: { cookie: '__Host-bl_access=' },
    });

    expect(readAccessToken(request.cookies)).toBeUndefined();
    expect(readRefreshToken(request.cookies)).toBeUndefined();
  });

  test('It forwards the new tokens to the current request', () => {
    const request = new NextRequest('http://localhost:3000/', {
      headers: { cookie: '__Host-bl_refresh=old' },
    });

    forwardSession(request.cookies, tokens);

    expect(readAccessToken(request.cookies)).toBe('access-value');
    expect(readRefreshToken(request.cookies)).toBe('refresh-value');
    expect(request.headers.get('cookie')).toContain('__Host-bl_access=access-value');
  });

  test('It keeps the demo without a refresh cookie, even over an old session', () => {
    const response = NextResponse.next();

    writeDemoSession(response.cookies, {
      tokenType: 'Bearer',
      accessToken: 'demo-value',
      expiresIn: 7200,
    });

    const [access, refresh] = setCookies(response);
    expect(access).toContain('__Host-bl_access=demo-value');
    expect(access).toContain('Max-Age=7170');
    expect(access).toContain('HttpOnly');
    expect(refresh).toContain('__Host-bl_refresh=;');
    expect(refresh).toContain('Max-Age=0');
  });
});
