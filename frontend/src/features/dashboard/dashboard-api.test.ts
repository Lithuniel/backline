// @vitest-environment node
import { beforeEach, expect, test, vi } from 'vitest';
import { authorizedFetch } from '@/features/auth/authorized-fetch';
import { loadDashboard } from '@/features/dashboard/dashboard-api';
import { ApiError } from '@/shared/api/problem';

vi.mock('next/navigation', () => ({
  redirect: vi.fn((path: string) => {
    throw new Error(`NEXT_REDIRECT ${path}`);
  }),
}));
vi.mock('@/features/auth/authorized-fetch', () => ({ authorizedFetch: vi.fn() }));

beforeEach(() => {
  vi.mocked(authorizedFetch).mockReset();
});

test('It asks for the dashboard in the chosen currency', async () => {
  vi.mocked(authorizedFetch).mockResolvedValue({ currency: 'USD' });

  await expect(loadDashboard('USD')).resolves.toEqual({ currency: 'USD' });
  expect(authorizedFetch).toHaveBeenCalledWith('/api/v1/dashboard?currency=USD');
});

test('It sends a rejected session to the expiry route', async () => {
  vi.mocked(authorizedFetch).mockRejectedValue(new ApiError('UNAUTHENTICATED', 401));

  await expect(loadDashboard('EUR')).rejects.toThrow('NEXT_REDIRECT /session-expired');
});

test('It lets other errors reach the error page', async () => {
  const error = new ApiError('INTERNAL_ERROR', 500);
  vi.mocked(authorizedFetch).mockRejectedValue(error);

  await expect(loadDashboard('EUR')).rejects.toBe(error);
});
