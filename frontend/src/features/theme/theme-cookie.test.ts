// @vitest-environment node
import { cookies } from 'next/headers';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { getTheme, THEME_COOKIE, writeTheme } from './theme-cookie';

vi.mock('next/headers', () => ({ cookies: vi.fn() }));

function requestWith(value?: string) {
  const get = vi.fn((name: string) =>
    name === THEME_COOKIE && value !== undefined ? { value } : undefined,
  );
  vi.mocked(cookies).mockResolvedValue({ get } as never);
}

beforeEach(() => {
  vi.mocked(cookies).mockReset();
});

describe('getTheme', () => {
  test('It reads the saved theme', async () => {
    requestWith('dark');
    await expect(getTheme()).resolves.toBe('dark');
  });

  test('It returns nothing without a cookie or with a tampered one', async () => {
    requestWith();
    await expect(getTheme()).resolves.toBeUndefined();
    requestWith('blue');
    await expect(getTheme()).resolves.toBeUndefined();
  });
});

describe('writeTheme', () => {
  test('It keeps the theme for a year in an httpOnly cookie', () => {
    const set = vi.fn();
    writeTheme({ set }, 'dark');
    expect(set).toHaveBeenCalledWith('bl_theme', 'dark', {
      httpOnly: true,
      secure: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 31_536_000,
    });
  });

  test('It drops Secure only when local HTTP is configured', () => {
    vi.stubEnv('SESSION_COOKIE_SECURE', 'false');
    const set = vi.fn();
    writeTheme({ set }, 'light');
    expect(set.mock.calls[0]?.[2]).toMatchObject({ secure: false });
  });
});
