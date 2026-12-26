import 'server-only';
import { cookies } from 'next/headers';
import { parseTheme, type Theme } from './theme';

export const THEME_COOKIE = 'bl_theme';

const ONE_YEAR_SECONDS = 365 * 24 * 60 * 60;

type CookieOptions = {
  httpOnly: true;
  secure: boolean;
  sameSite: 'lax';
  path: '/';
  maxAge: number;
};

type CookieWriter = { set(name: string, value: string, options: CookieOptions): unknown };

export async function getTheme(): Promise<Theme | undefined> {
  return parseTheme((await cookies()).get(THEME_COOKIE)?.value);
}

export function writeTheme(store: CookieWriter, theme: Theme): void {
  store.set(THEME_COOKIE, theme, {
    httpOnly: true,
    secure: process.env.SESSION_COOKIE_SECURE !== 'false',
    sameSite: 'lax',
    path: '/',
    maxAge: ONE_YEAR_SECONDS,
  });
}
