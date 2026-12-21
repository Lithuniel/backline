// @vitest-environment node
import { cookies } from 'next/headers';
import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { GET } from '@/app/session-expired/route';
import { listEquipment } from '@/features/equipment/equipment-api';
import { ApiError, networkError } from '@/shared/api/problem';

vi.mock('next/headers', () => ({ cookies: vi.fn() }));
vi.mock('@/features/equipment/equipment-api', () => ({ listEquipment: vi.fn() }));

const setCookie = vi.fn();
const request = new NextRequest('http://localhost:3000/session-expired');

beforeEach(() => {
  setCookie.mockReset();
  vi.mocked(listEquipment).mockReset();
  vi.mocked(cookies).mockResolvedValue({ set: setCookie } as unknown as Awaited<
    ReturnType<typeof cookies>
  >);
});

describe('GET /session-expired', () => {
  test('It clears the session and goes to login when the backend rejects the token', async () => {
    vi.mocked(listEquipment).mockRejectedValue(new ApiError('UNAUTHENTICATED', 401));

    const response = await GET(request);

    expect(response.headers.get('location')).toBe('http://localhost:3000/login');
    expect(setCookie).toHaveBeenCalledTimes(2);
  });

  test('It keeps a valid session: nobody can log you out with a link', async () => {
    vi.mocked(listEquipment).mockResolvedValue({
      content: [],
      page: 0,
      size: 1,
      totalElements: 0,
      totalPages: 0,
    });

    const response = await GET(request);

    expect(response.headers.get('location')).toBe('http://localhost:3000/');
    expect(setCookie).not.toHaveBeenCalled();
  });

  test('It keeps the session when the backend cannot be reached', async () => {
    vi.mocked(listEquipment).mockRejectedValue(networkError());

    const response = await GET(request);

    expect(response.headers.get('location')).toBe('http://localhost:3000/');
    expect(setCookie).not.toHaveBeenCalled();
  });
});
