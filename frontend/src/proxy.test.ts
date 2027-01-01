// @vitest-environment node
import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { refreshSession } from '@/features/auth/session-refresh';
import type { TokenResponse } from '@/features/auth/types';
import { proxy } from '@/proxy';

vi.mock('@/features/auth/session-refresh', () => ({ refreshSession: vi.fn() }));

const refreshMock = vi.mocked(refreshSession);

const tokens: TokenResponse = {
  tokenType: 'Bearer',
  accessToken: 'new-access',
  expiresIn: 900,
  refreshToken: 'new-refresh',
};

const ACCESS = '__Host-bl_access=old-access';
const REFRESH = '__Host-bl_refresh=old-refresh';

function request(path: string, init: { cookie?: string; method?: string; origin?: string } = {}) {
  const headers = new Headers({ host: 'localhost:3000' });
  if (init.cookie) headers.set('cookie', init.cookie);
  if (init.origin) headers.set('origin', init.origin);
  return new NextRequest(`http://localhost:3000${path}`, { method: init.method ?? 'GET', headers });
}

function location(response: Response): string | null {
  const value = response.headers.get('location');
  return value ? new URL(value).pathname + new URL(value).search : null;
}

function continues(response: Response): boolean {
  return response.headers.get('x-middleware-next') === '1';
}

beforeEach(() => {
  refreshMock.mockReset();
});

describe('proxy · access', () => {
  test('It sends a visitor without session to login, remembering the page', async () => {
    const response = await proxy(request('/cuenta?tab=1'));

    expect(response.status).toBe(307);
    expect(location(response)).toBe('/login?next=%2Fcuenta%3Ftab%3D1');
  });

  test.each(['/photos/e1/p1', '/photos/e1'])(
    'It answers 401 without session on %s instead of redirecting',
    async (path) => {
      const response = await proxy(request(path));

      expect(response.status).toBe(401);
      expect(location(response)).toBeNull();
      expect(await response.json()).toEqual({ code: 'UNAUTHENTICATED' });
    },
  );

  test('It lets a user with session open a photo', async () => {
    expect(continues(await proxy(request('/photos/e1/p1', { cookie: ACCESS })))).toBe(true);
  });

  test('It does not treat a page that only starts like photos as a photo route', async () => {
    const response = await proxy(request('/photosx'));

    expect(response.status).toBe(307);
  });

  test.each(['/login', '/register', '/privacy', '/forgot-password', '/reset-password'])(
    'It lets a visitor without session open %s',
    async (path) => {
      expect(continues(await proxy(request(path)))).toBe(true);
    },
  );

  test('It lets a user with session through', async () => {
    const response = await proxy(request('/cuenta', { cookie: `${ACCESS}; ${REFRESH}` }));

    expect(continues(response)).toBe(true);
    expect(refreshMock).not.toHaveBeenCalled();
  });

  test('It lets a user with session read the privacy notice', async () => {
    expect(continues(await proxy(request('/privacy', { cookie: ACCESS })))).toBe(true);
  });

  test.each(['/forgot-password', '/reset-password'])(
    'It lets a user with session open %s',
    async (path) => {
      expect(continues(await proxy(request(path, { cookie: ACCESS })))).toBe(true);
    },
  );

  test('It sends a user with session away from login to the requested page', async () => {
    const response = await proxy(request('/login?next=%2Fcuenta', { cookie: ACCESS }));

    expect(location(response)).toBe('/cuenta');
  });

  test('It never sends a user with session outside the site', async () => {
    const response = await proxy(
      request('/login?next=https%3A%2F%2Fevil.example', { cookie: ACCESS }),
    );

    expect(location(response)).toBe('/');
  });
});

describe('proxy · renewal', () => {
  test('It renews an expired access token and sets both cookies', async () => {
    refreshMock.mockResolvedValue({ ok: true, tokens });

    const response = await proxy(request('/cuenta', { cookie: REFRESH }));

    expect(refreshMock).toHaveBeenCalledWith('old-refresh');
    expect(continues(response)).toBe(true);
    const cookies = response.headers.getSetCookie().join('\n');
    expect(cookies).toContain('__Host-bl_access=new-access');
    expect(cookies).toContain('__Host-bl_refresh=new-refresh');
    expect(cookies).toContain('HttpOnly');
  });

  test('It gives the new tokens to the page of the same request', async () => {
    refreshMock.mockResolvedValue({ ok: true, tokens });

    const response = await proxy(request('/cuenta', { cookie: REFRESH }));

    const forwarded = response.headers.get('x-middleware-request-cookie') ?? '';
    expect(forwarded).toContain('__Host-bl_access=new-access');
    expect(forwarded).toContain('__Host-bl_refresh=new-refresh');
  });

  test('It renews on the login page too and then leaves it', async () => {
    refreshMock.mockResolvedValue({ ok: true, tokens });

    const response = await proxy(request('/login', { cookie: REFRESH }));

    expect(location(response)).toBe('/');
    expect(response.headers.getSetCookie().join('\n')).toContain('__Host-bl_access=new-access');
  });

  test('It clears the session and goes to login when the refresh token is rejected', async () => {
    refreshMock.mockResolvedValue({ ok: false, reason: 'invalid' });

    const response = await proxy(request('/cuenta', { cookie: REFRESH }));

    expect(location(response)).toBe('/login?next=%2Fcuenta');
    const cookies = response.headers.getSetCookie();
    expect(cookies).toHaveLength(2);
    expect(cookies.every((cookie) => cookie.includes('Max-Age=0'))).toBe(true);
  });

  test('It keeps the cookies when the backend is unavailable', async () => {
    refreshMock.mockResolvedValue({ ok: false, reason: 'unavailable' });

    const response = await proxy(request('/cuenta', { cookie: REFRESH }));

    expect(location(response)).toBe('/login?next=%2Fcuenta');
    expect(response.headers.getSetCookie()).toEqual([]);
  });
});

describe('proxy · scripts', () => {
  test('It gives the same policy to the page and to the browser', async () => {
    const response = await proxy(request('/login'));

    const policy = response.headers.get('content-security-policy');
    expect(policy).toMatch(/'nonce-[A-Za-z0-9+/=]+'/);
    expect(response.headers.get('x-middleware-request-content-security-policy')).toBe(policy);
  });

  test('It ignores a policy sent by the browser', async () => {
    const forged = request('/login');
    forged.headers.set('content-security-policy', "script-src 'nonce-forged'");

    const response = await proxy(forged);

    expect(response.headers.get('x-middleware-request-content-security-policy')).not.toContain(
      'forged',
    );
  });

  test.each(['/cuenta', '/photos/e1/p1'])('It protects %s without session too', async (path) => {
    const response = await proxy(request(path));

    expect(response.headers.get('content-security-policy')).toContain("frame-ancestors 'none'");
  });
});

describe('proxy · origin', () => {
  test('It rejects a POST from another origin', async () => {
    const response = await proxy(
      request('/cuenta', { method: 'POST', origin: 'https://evil.example', cookie: ACCESS }),
    );

    expect(response.status).toBe(403);
  });

  test('It rejects a POST without Origin', async () => {
    const response = await proxy(request('/cuenta', { method: 'POST', cookie: ACCESS }));

    expect(response.status).toBe(403);
  });

  test('It lets a POST from its own origin through', async () => {
    const response = await proxy(
      request('/cuenta', { method: 'POST', origin: 'http://localhost:3000', cookie: ACCESS }),
    );

    expect(continues(response)).toBe(true);
  });

  test('It compares with the forwarded host behind a reverse proxy', async () => {
    const forwarded = request('/cuenta', {
      method: 'POST',
      origin: 'https://backline.example',
      cookie: ACCESS,
    });
    forwarded.headers.set('x-forwarded-host', 'backline.example');

    expect(continues(await proxy(forwarded))).toBe(true);
  });

  test('It uses the first host when the forwarded host is a list', async () => {
    const forwarded = request('/account', {
      method: 'POST',
      origin: 'https://backline.example',
      cookie: ACCESS,
    });
    forwarded.headers.set('x-forwarded-host', 'backline.example, internal:3000');

    expect(continues(await proxy(forwarded))).toBe(true);
  });

  test('It rejects a POST whose origin only matches a later forwarded host', async () => {
    const forwarded = request('/account', {
      method: 'POST',
      origin: 'http://internal:3000',
      cookie: ACCESS,
    });
    forwarded.headers.set('x-forwarded-host', 'backline.example, internal:3000');

    expect((await proxy(forwarded)).status).toBe(403);
  });

  test('It does not check the origin of a GET', async () => {
    const response = await proxy(
      request('/cuenta', { origin: 'https://evil.example', cookie: ACCESS }),
    );

    expect(continues(response)).toBe(true);
  });
});
