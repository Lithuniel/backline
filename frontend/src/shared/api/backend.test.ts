import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { backendFetch, backendStream, backendUpload } from '@/shared/api/backend';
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

  test('It tells the backend the client address only when given', async () => {
    fetchMock.mockImplementation(async () => Response.json({}));

    await backendFetch('/api/v1/things', { clientIp: '203.0.113.7' });
    expect(new Headers(lastRequest().init.headers).get('X-Client-IP')).toBe('203.0.113.7');

    await backendFetch('/api/v1/things');
    expect(new Headers(lastRequest().init.headers).has('X-Client-IP')).toBe(false);
  });

  test.each([202, 204])('It returns undefined for %i, which has no body', async (status) => {
    fetchMock.mockResolvedValue(new Response(null, { status }));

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

describe('backendUpload', () => {
  function photoForm(): FormData {
    const form = new FormData();
    form.append('file', new Blob(['jpeg'], { type: 'image/jpeg' }), 'photo.jpg');
    return form;
  }

  test('It posts the form with the token and parses the JSON answer', async () => {
    fetchMock.mockResolvedValue(Response.json({ id: 'p1' }, { status: 201 }));
    const form = photoForm();

    const result = await backendUpload<{ id: string }>(
      '/api/v1/equipment/e1/photos',
      form,
      'abc.def.ghi',
    );

    expect(result).toEqual({ id: 'p1' });
    const { url, init } = lastRequest();
    const headers = new Headers(init.headers);
    expect(url.href).toBe('http://backend.test:8080/api/v1/equipment/e1/photos');
    expect(init.method).toBe('POST');
    expect(init.body).toBe(form);
    expect(init.redirect).toBe('error');
    expect(init.signal).toBeInstanceOf(AbortSignal);
    expect(headers.get('Authorization')).toBe('Bearer abc.def.ghi');
  });

  test('It lets fetch set the multipart content type', async () => {
    fetchMock.mockResolvedValue(Response.json({}, { status: 201 }));

    await backendUpload('/api/v1/equipment/e1/photos', photoForm(), 'abc.def.ghi');

    expect(new Headers(lastRequest().init.headers).has('Content-Type')).toBe(false);
  });

  test('It throws an ApiError with the backend code', async () => {
    fetchMock.mockResolvedValue(Response.json({ code: 'SERVER_BUSY' }, { status: 503 }));

    await expect(
      backendUpload('/api/v1/equipment/e1/photos', photoForm(), 'abc.def.ghi'),
    ).rejects.toMatchObject({ code: 'SERVER_BUSY', status: 503 });
  });

  test('It throws NETWORK_ERROR when the backend cannot be reached', async () => {
    fetchMock.mockRejectedValue(new TypeError('fetch failed'));

    await expect(
      backendUpload('/api/v1/equipment/e1/photos', photoForm(), 'abc.def.ghi'),
    ).rejects.toMatchObject({ code: NETWORK_ERROR });
  });

  test('It rejects a path outside /api/', async () => {
    await expect(
      backendUpload('//evil.example/api/v1', photoForm(), 'abc.def.ghi'),
    ).rejects.toThrow('Backend path must start with /api/');
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe('backendStream', () => {
  test('It returns the backend response without reading the body', async () => {
    const answer = new Response('jpeg-bytes', { headers: { 'Content-Type': 'image/jpeg' } });
    fetchMock.mockResolvedValue(answer);

    const result = await backendStream('/api/v1/equipment/e1/photos/p1/file', 'abc.def.ghi');

    expect(result).toBe(answer);
    expect(result.bodyUsed).toBe(false);
    const { url, init } = lastRequest();
    expect(url.href).toBe('http://backend.test:8080/api/v1/equipment/e1/photos/p1/file');
    expect(init.method).toBe('GET');
    expect(init.cache).toBe('no-store');
    expect(init.redirect).toBe('error');
    expect(init.signal).toBeInstanceOf(AbortSignal);
    expect(new Headers(init.headers).get('Authorization')).toBe('Bearer abc.def.ghi');
  });

  test('It throws an ApiError when the photo is not found', async () => {
    fetchMock.mockResolvedValue(Response.json({ code: 'PHOTO_NOT_FOUND' }, { status: 404 }));

    await expect(
      backendStream('/api/v1/equipment/e1/photos/p1/file', 'abc.def.ghi'),
    ).rejects.toMatchObject({ code: 'PHOTO_NOT_FOUND', status: 404 });
  });

  test('It throws NETWORK_ERROR when the backend cannot be reached', async () => {
    fetchMock.mockRejectedValue(new TypeError('fetch failed'));

    await expect(
      backendStream('/api/v1/equipment/e1/photos/p1/file', 'abc.def.ghi'),
    ).rejects.toMatchObject({ code: NETWORK_ERROR });
  });

  test('It rejects a path outside /api/', async () => {
    await expect(backendStream('https://evil.example/api/v1', 'abc.def.ghi')).rejects.toThrow(
      'Backend path must start with /api/',
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
