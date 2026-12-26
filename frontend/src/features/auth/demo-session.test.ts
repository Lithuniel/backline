import { cookies } from 'next/headers';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { isDemoEnabled, isReadOnlySession, isReadOnlyToken } from '@/features/auth/demo-session';

vi.mock('next/headers', () => ({ cookies: vi.fn() }));

function tokenWith(claims: unknown): string {
  return `header.${Buffer.from(JSON.stringify(claims)).toString('base64url')}.signature`;
}

function givenAccessCookie(value: string | undefined) {
  const store = { get: () => (value === undefined ? undefined : { value }) };
  vi.mocked(cookies).mockResolvedValue(store as unknown as Awaited<ReturnType<typeof cookies>>);
}

beforeEach(() => {
  vi.mocked(cookies).mockReset();
});

describe('demo session', () => {
  test('It recognises only a token marked as read-only', () => {
    expect(isReadOnlyToken(tokenWith({ sub: '1', read_only: true }))).toBe(true);
    expect(isReadOnlyToken(tokenWith({ sub: '1' }))).toBe(false);
    expect(isReadOnlyToken(tokenWith({ sub: '1', read_only: 'true' }))).toBe(false);
  });

  test.each(['', 'opaque', 'a.b.c', tokenWith(null), tokenWith('read_only')])(
    'It treats the unreadable token "%s" as a normal one',
    (token) => {
      expect(isReadOnlyToken(token)).toBe(false);
    },
  );

  test('It reads the session from the access cookie', async () => {
    givenAccessCookie(tokenWith({ read_only: true }));
    await expect(isReadOnlySession()).resolves.toBe(true);

    givenAccessCookie(undefined);
    await expect(isReadOnlySession()).resolves.toBe(false);
  });

  test('It enables the demo only when DEMO_ENABLED is true', () => {
    vi.stubEnv('DEMO_ENABLED', undefined);
    expect(isDemoEnabled()).toBe(false);
    vi.stubEnv('DEMO_ENABLED', 'false');
    expect(isDemoEnabled()).toBe(false);
    vi.stubEnv('DEMO_ENABLED', 'true');
    expect(isDemoEnabled()).toBe(true);
  });
});
