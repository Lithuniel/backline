// @vitest-environment node
import { beforeEach, expect, test, vi } from 'vitest';
import { authorizedFetch } from '@/features/auth/authorized-fetch';
import { getAccessToken } from '@/features/auth/session-cookies';
import { backendFetch } from '@/shared/api/backend';

vi.mock('@/features/auth/session-cookies', () => ({ getAccessToken: vi.fn() }));
vi.mock('@/shared/api/backend', () => ({ backendFetch: vi.fn() }));

beforeEach(() => {
  vi.mocked(backendFetch).mockReset();
});

test('It calls the backend with the access token of the session', async () => {
  vi.mocked(getAccessToken).mockResolvedValue('access-value');
  vi.mocked(backendFetch).mockResolvedValue('ok');

  await expect(authorizedFetch('/api/v1/x', { method: 'DELETE' })).resolves.toBe('ok');
  expect(backendFetch).toHaveBeenCalledWith('/api/v1/x', {
    method: 'DELETE',
    token: 'access-value',
  });
});

test('It does not call the backend without a session', async () => {
  vi.mocked(getAccessToken).mockResolvedValue(undefined);

  await expect(authorizedFetch('/api/v1/x')).rejects.toMatchObject({ code: 'UNAUTHENTICATED' });
  expect(backendFetch).not.toHaveBeenCalled();
});
