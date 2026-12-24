import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { backendFetch } from '@/shared/api/backend';
import { ApiError, NETWORK_ERROR, UNKNOWN_ERROR } from '@/shared/api/problem';

const fetchMock = vi.fn<typeof fetch>();

function lastRequest(): { url: URL; init: RequestInit } {
  const [url, init] = fetchMock.mock.lastCall ?? [];
  return { url: url as URL, init: init ?? {} };
}

beforeEach(() => {
  vi.stubGlobal('fetch', fetchMock);
  vi.stubEnv('BACKEND_URL', 'http://backend.test:8080');
});

afterEach(() => {
  fetchMock.mockReset();
});

describe('backendFetch', () => {
  test('It calls the backend URL and parses the JSON answer', async () => {
    fetchMock.mockResolvedValue(Response.json({ id: '1' }));

    const result = await backendFetch<{ id: string }>('/api/v1/things');

    expect(result).toEqual({ id: '1' });
    const { url, init } = lastRequest();
    expect(url.href).toBe('http://backend.test:8080/api/v1/things');
    expect(init.method).toBe('GET');
    expect(init.cache).toBe('no-store');
    expect(init.redirect).toBe('error');
  });

  test('It sends a JSON body', async () => {
    fetchMock.mockResolvedValue(Response.json({}));

    await backendFetch('/api/v1/things', { method: 'POST', body: { name: 'Strat' } });

    const { init } = lastRequest();
    const headers = new Headers(init.headers);
    expect(init.method).toBe('POST');
    expect(init.body).toBe('{"name":"Strat"}');
    expect(headers.get('Content-Type')).toBe('application/json');
  });

  test('It adds the bearer token when there is one', async () => {
    fetchMock.mockResolvedValue(Response.json({}));

    await backendFetch('/api/v1/things', { token: 'abc.def.ghi' });

    expect(new Headers(lastRequest().init.headers).get('Authorization')).toBe('Bearer abc.def.ghi');
  });

  test('It sends no Authorization header without a token', async () => {
    fetchMock.mockResolvedValue(Response.json({}));

    await backendFetch('/api/v1/things');

    expect(new Headers(lastRequest().init.headers).has('Authorization')).toBe(false);
  });

  test('It returns undefined for 204 No Content', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }));

    await expect(backendFetch('/api/v1/things', { method: 'DELETE' })).resolves.toBeUndefined();
  });

  test('It throws an ApiError with the backend code', async () => {
    fetchMock.mockResolvedValue(Response.json({ code: 'INVALID_CREDENTIALS' }, { status: 401 }));

    await expect(backendFetch('/api/v1/auth/login', { method: 'POST' })).rejects.toMatchObject({
      code: 'INVALID_CREDENTIALS',
      status: 401,
    });
  });

  test('It throws UNKNOWN_ERROR when a successful answer is not JSON', async () => {
    fetchMock.mockResolvedValue(new Response('<html>Gateway</html>', { status: 200 }));

    await expect(backendFetch('/api/v1/things')).rejects.toMatchObject({
      code: UNKNOWN_ERROR,
      status: 200,
    });
  });

  test('It throws NETWORK_ERROR when the backend cannot be reached', async () => {
    fetchMock.mockRejectedValue(new TypeError('fetch failed'));

    const error = await backendFetch('/api/v1/things').catch((e: unknown) => e);

    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).code).toBe(NETWORK_ERROR);
  });

  test('It throws NETWORK_ERROR on timeout', async () => {
    fetchMock.mockRejectedValue(new DOMException('The operation timed out.', 'TimeoutError'));

    await expect(backendFetch('/api/v1/things')).rejects.toMatchObject({ code: NETWORK_ERROR });
  });

  test('It passes an abort signal to limit the wait', async () => {
    fetchMock.mockResolvedValue(Response.json({}));

    await backendFetch('/api/v1/things');

    expect(lastRequest().init.signal).toBeInstanceOf(AbortSignal);
  });

  test.each(['//evil.example/api/v1', 'https://evil.example/api/v1', 'api/v1/things', '/other'])(
    'It rejects the path %s',
    async (path) => {
      await expect(backendFetch(path)).rejects.toThrow('Backend path must start with /api/');
      expect(fetchMock).not.toHaveBeenCalled();
    },
  );

  test('It requires BACKEND_URL in production', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('BACKEND_URL', undefined);

    await expect(backendFetch('/api/v1/things')).rejects.toThrow('BACKEND_URL is not set');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  test('It uses localhost:8080 when BACKEND_URL is not set', async () => {
    vi.stubEnv('BACKEND_URL', undefined);
    fetchMock.mockResolvedValue(Response.json({}));

    await backendFetch('/api/v1/things');

    expect(lastRequest().url.href).toBe('http://localhost:8080/api/v1/things');
  });
});
