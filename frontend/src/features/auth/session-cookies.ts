import 'server-only';
import { cookies } from 'next/headers';
import type { TokenResponse } from './types';

/** Same lifetime as the backend refresh token (ADR-1, JWT_REFRESH_TTL = 14 days). */
export const REFRESH_MAX_AGE_SECONDS = 14 * 24 * 60 * 60;

const ACCESS_EXPIRY_MARGIN_SECONDS = 30;

type CookieOptions = {
  httpOnly: true;
  secure: boolean;
  sameSite: 'lax';
  path: '/';
  maxAge: number;
};

type CookieWriter = { set(name: string, value: string, options: CookieOptions): unknown };
type CookieReader = { get(name: string): { value: string } | undefined };
type RequestCookieWriter = { set(name: string, value: string): unknown };

function isSecure(): boolean {
  return process.env.SESSION_COOKIE_SECURE !== 'false';
}

export function sessionCookieNames(): { access: string; refresh: string } {
  const prefix = isSecure() ? '__Host-' : '';
  return { access: `${prefix}bl_access`, refresh: `${prefix}bl_refresh` };
}

function options(maxAge: number): CookieOptions {
  return { httpOnly: true, secure: isSecure(), sameSite: 'lax', path: '/', maxAge };
}

export function writeSession(store: CookieWriter, tokens: TokenResponse): void {
  const names = sessionCookieNames();
  const accessMaxAge = Math.max(tokens.expiresIn - ACCESS_EXPIRY_MARGIN_SECONDS, 1);
  store.set(names.access, tokens.accessToken, options(accessMaxAge));
  store.set(names.refresh, tokens.refreshToken, options(REFRESH_MAX_AGE_SECONDS));
}

export function clearSession(store: CookieWriter): void {
  const names = sessionCookieNames();
  store.set(names.access, '', options(0));
  store.set(names.refresh, '', options(0));
}

export function forwardSession(store: RequestCookieWriter, tokens: TokenResponse): void {
  const names = sessionCookieNames();
  store.set(names.access, tokens.accessToken);
  store.set(names.refresh, tokens.refreshToken);
}

export function readAccessToken(store: CookieReader): string | undefined {
  return store.get(sessionCookieNames().access)?.value || undefined;
}

export function readRefreshToken(store: CookieReader): string | undefined {
  return store.get(sessionCookieNames().refresh)?.value || undefined;
}

export async function getAccessToken(): Promise<string | undefined> {
  return readAccessToken(await cookies());
}
