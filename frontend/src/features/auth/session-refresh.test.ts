// @vitest-environment node
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { refresh } from '@/features/auth/auth-api';
import { refreshSession } from '@/features/auth/session-refresh';
import type { TokenResponse } from '@/features/auth/types';
import { ApiError, networkError } from '@/shared/api/problem';

vi.mock('@/features/auth/auth-api', () => ({ refresh: vi.fn() }));

const refreshMock = vi.mocked(refresh);

const tokens: TokenResponse = {
  tokenType: 'Bearer',
  accessToken: 'new-access',
  expiresIn: 900,
  refreshToken: 'new-refresh',
};

let counter = 0;
function uniqueToken(): string {
  counter += 1;
  return `refresh-${counter}`;
}

beforeEach(() => {
  refreshMock.mockReset();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('refreshSession', () => {
  test('It returns the new tokens', async () => {
    refreshMock.mockResolvedValue(tokens);

    await expect(refreshSession(uniqueToken())).resolves.toEqual({ ok: true, tokens });
  });

  test('It calls the backend once for two simultaneous renewals', async () => {
    let resolve: (value: TokenResponse) => void = () => {};
    refreshMock.mockReturnValue(new Promise((r) => (resolve = r)));
    const token = uniqueToken();

    const first = refreshSession(token);
    const second = refreshSession(token);
    resolve(tokens);

    await expect(first).resolves.toEqual({ ok: true, tokens });
    await expect(second).resolves.toEqual({ ok: true, tokens });
    expect(refreshMock).toHaveBeenCalledTimes(1);
  });

  test('It reuses the result for a late request with the same token', async () => {
    vi.useFakeTimers();
    refreshMock.mockResolvedValue(tokens);
    const token = uniqueToken();

    await refreshSession(token);
    vi.advanceTimersByTime(5_000);
    await refreshSession(token);

    expect(refreshMock).toHaveBeenCalledTimes(1);
  });

  test('It calls the backend again once the reuse window is over', async () => {
    vi.useFakeTimers();
    refreshMock.mockResolvedValue(tokens);
    const token = uniqueToken();

    await refreshSession(token);
    vi.advanceTimersByTime(10_001);
    await refreshSession(token);

    expect(refreshMock).toHaveBeenCalledTimes(2);
  });

  test('It does not share renewals between different tokens', async () => {
    refreshMock.mockResolvedValue(tokens);

    await refreshSession(uniqueToken());
    await refreshSession(uniqueToken());

    expect(refreshMock).toHaveBeenCalledTimes(2);
  });

  test('It reports an invalid session when the backend rejects the token', async () => {
    refreshMock.mockRejectedValue(new ApiError('INVALID_REFRESH_TOKEN', 401));

    await expect(refreshSession(uniqueToken())).resolves.toEqual({ ok: false, reason: 'invalid' });
  });

  test('It reports an unavailable backend on network errors', async () => {
    refreshMock.mockRejectedValue(networkError());

    await expect(refreshSession(uniqueToken())).resolves.toEqual({
      ok: false,
      reason: 'unavailable',
    });
  });

  test('It reports an unavailable backend on server errors', async () => {
    refreshMock.mockRejectedValue(new ApiError('INTERNAL_ERROR', 500));

    await expect(refreshSession(uniqueToken())).resolves.toEqual({
      ok: false,
      reason: 'unavailable',
    });
  });

  test('It does not keep a failed renewal for later requests', async () => {
    const token = uniqueToken();
    refreshMock.mockRejectedValueOnce(networkError()).mockResolvedValueOnce(tokens);

    await refreshSession(token);
    await expect(refreshSession(token)).resolves.toEqual({ ok: true, tokens });
  });
});
