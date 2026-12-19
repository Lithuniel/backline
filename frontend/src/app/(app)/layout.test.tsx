// @vitest-environment node
import { redirect } from 'next/navigation';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import AppLayout from '@/app/(app)/layout';
import { getAccessToken } from '@/features/auth/session-cookies';

vi.mock('next/navigation', () => ({
  redirect: vi.fn((path: string) => {
    throw new Error(`NEXT_REDIRECT ${path}`);
  }),
}));
vi.mock('@/features/auth/session-cookies', () => ({ getAccessToken: vi.fn() }));

beforeEach(() => {
  vi.mocked(getAccessToken).mockReset();
});

describe('AppLayout', () => {
  test('It sends a request without access token to login', async () => {
    vi.mocked(getAccessToken).mockResolvedValue(undefined);

    await expect(AppLayout({ children: null })).rejects.toThrow('NEXT_REDIRECT /login');
    expect(redirect).toHaveBeenCalledWith('/login');
  });

  test('It renders the private area with an access token', async () => {
    vi.mocked(getAccessToken).mockResolvedValue('access-value');

    await expect(AppLayout({ children: null })).resolves.toBeTruthy();
    expect(redirect).not.toHaveBeenCalled();
  });
});
