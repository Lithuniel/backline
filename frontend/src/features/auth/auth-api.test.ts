import { beforeEach, describe, expect, test, vi } from 'vitest';
import {
  confirmRegistration,
  forgotPassword,
  login,
  logout,
  refresh,
  register,
  resetPassword,
  startDemo,
} from '@/features/auth/auth-api';
import type { TokenResponse } from '@/features/auth/types';
import { backendFetch } from '@/shared/api/backend';

vi.mock('@/shared/api/backend', () => ({ backendFetch: vi.fn() }));
vi.mock('@/shared/api/client-ip', () => ({ clientIp: async () => '203.0.113.7' }));

const backendFetchMock = vi.mocked(backendFetch);

const tokens: TokenResponse = {
  tokenType: 'Bearer',
  accessToken: 'access',
  expiresIn: 900,
  refreshToken: 'refresh',
};

beforeEach(() => {
  backendFetchMock.mockReset();
});

describe('auth api', () => {
  test('It registers with a POST to /register', async () => {
    backendFetchMock.mockResolvedValue(undefined);

    const request = { email: 'ana@example.com' };
    await expect(register(request)).resolves.toBeUndefined();

    expect(backendFetchMock).toHaveBeenCalledWith('/api/v1/auth/register', {
      method: 'POST',
      body: request,
      clientIp: '203.0.113.7',
    });
  });

  test('It confirms the registration with the token in the body, never in the URL', async () => {
    backendFetchMock.mockResolvedValue(tokens);

    const request = { token: 'link-token', password: 'secret-123', displayName: 'Ana' };
    await expect(confirmRegistration(request)).resolves.toEqual(tokens);

    expect(backendFetchMock).toHaveBeenCalledWith('/api/v1/auth/register/confirm', {
      method: 'POST',
      body: request,
      clientIp: '203.0.113.7',
    });
  });

  test('It logs in with a POST to /login', async () => {
    backendFetchMock.mockResolvedValue(tokens);

    await expect(login({ email: 'ana@example.com', password: 'secret-123' })).resolves.toEqual(
      tokens,
    );

    expect(backendFetchMock).toHaveBeenCalledWith('/api/v1/auth/login', {
      method: 'POST',
      body: { email: 'ana@example.com', password: 'secret-123' },
      clientIp: '203.0.113.7',
    });
  });

  test('It refreshes with the token in the body, never in the URL', async () => {
    backendFetchMock.mockResolvedValue(tokens);

    await refresh('refresh-value');

    expect(backendFetchMock).toHaveBeenCalledWith('/api/v1/auth/refresh', {
      method: 'POST',
      body: { refreshToken: 'refresh-value' },
    });
  });

  test('It logs out with the refresh token in the body', async () => {
    backendFetchMock.mockResolvedValue(undefined);

    await logout('refresh-value');

    expect(backendFetchMock).toHaveBeenCalledWith('/api/v1/auth/logout', {
      method: 'POST',
      body: { refreshToken: 'refresh-value' },
    });
  });

  test('It asks for a reset link with the email in the body', async () => {
    backendFetchMock.mockResolvedValue(undefined);

    await forgotPassword({ email: 'ana@example.com' });

    expect(backendFetchMock).toHaveBeenCalledWith('/api/v1/auth/password/forgot', {
      method: 'POST',
      body: { email: 'ana@example.com' },
      clientIp: '203.0.113.7',
    });
  });

  test('It resets the password with the token in the body, never in the URL', async () => {
    backendFetchMock.mockResolvedValue(undefined);

    await resetPassword({ token: 'link-token', newPassword: 'secret-123' });

    expect(backendFetchMock).toHaveBeenCalledWith('/api/v1/auth/password/reset', {
      method: 'POST',
      body: { token: 'link-token', newPassword: 'secret-123' },
      clientIp: '203.0.113.7',
    });
  });

  test('It starts the demo with an empty POST to /demo', async () => {
    const session = { tokenType: 'Bearer', accessToken: 'demo', expiresIn: 7200 };
    backendFetchMock.mockResolvedValue(session);

    await expect(startDemo()).resolves.toEqual(session);

    expect(backendFetchMock).toHaveBeenCalledWith('/api/v1/auth/demo', {
      method: 'POST',
      clientIp: '203.0.113.7',
    });
  });
});
