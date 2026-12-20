// @vitest-environment node
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { endRejectedSession } from '@/features/auth/session-end';

vi.mock('next/headers', () => ({ cookies: vi.fn() }));
vi.mock('next/navigation', () => ({
  redirect: vi.fn((path: string) => {
    throw new Error(`NEXT_REDIRECT ${path}`);
  }),
}));

const setCookie = vi.fn();

beforeEach(() => {
  setCookie.mockReset();
  vi.mocked(redirect).mockClear();
  vi.mocked(cookies).mockResolvedValue({ set: setCookie } as unknown as Awaited<
    ReturnType<typeof cookies>
  >);
});

describe('endRejectedSession', () => {
  test('It deletes both session cookies and goes to login', async () => {
    await expect(endRejectedSession()).rejects.toThrow('NEXT_REDIRECT /login');

    const cleared = setCookie.mock.calls.map(([name, value, options]) => ({
      name,
      value,
      maxAge: options.maxAge,
    }));
    expect(cleared).toEqual([
      { name: '__Host-bl_access', value: '', maxAge: 0 },
      { name: '__Host-bl_refresh', value: '', maxAge: 0 },
    ]);
  });
});
