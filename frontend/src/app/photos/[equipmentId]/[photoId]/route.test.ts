// @vitest-environment node
import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { GET } from '@/app/photos/[equipmentId]/[photoId]/route';
import { getAccessToken } from '@/features/auth/session-cookies';
import { backendStream } from '@/shared/api/backend';
import { ApiError, networkError } from '@/shared/api/problem';

vi.mock('@/features/auth/session-cookies', () => ({ getAccessToken: vi.fn() }));
vi.mock('@/shared/api/backend', () => ({ backendStream: vi.fn() }));

const tokenMock = vi.mocked(getAccessToken);
const streamMock = vi.mocked(backendStream);

const EQUIPMENT = '3f2b1c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d';
const PHOTO = '9a8b7c6d-5e4f-4a3b-9c1d-0e9f8a7b6c5d';

function call(query = '', equipmentId = EQUIPMENT, photoId = PHOTO) {
  const request = new NextRequest(`http://localhost:3000/photos/${equipmentId}/${photoId}${query}`);
  return GET(request, { params: Promise.resolve({ equipmentId, photoId }) });
}

function image(headers: Record<string, string> = {}): Response {
  return new Response('jpeg-bytes', {
    headers: { 'Content-Type': 'image/jpeg', 'Content-Length': '10', ...headers },
  });
}

beforeEach(() => {
  tokenMock.mockReset();
  streamMock.mockReset();
  tokenMock.mockResolvedValue('abc.def.ghi');
});

describe('GET /photos/[equipmentId]/[photoId]', () => {
  test('It streams the full size image with the token of the session', async () => {
    streamMock.mockResolvedValue(image());

    const response = await call();

    expect(response.status).toBe(200);
    expect(await response.text()).toBe('jpeg-bytes');
    expect(streamMock).toHaveBeenCalledWith(
      `/api/v1/equipment/${EQUIPMENT}/photos/${PHOTO}/file?size=full`,
      'abc.def.ghi',
    );
  });

  test('It asks the backend for the thumbnail', async () => {
    streamMock.mockResolvedValue(image());

    await call('?size=thumb');

    expect(streamMock.mock.lastCall?.[0]).toContain('?size=thumb');
  });

  test('It sends only safe headers and keeps the image private', async () => {
    streamMock.mockResolvedValue(
      image({ 'Set-Cookie': 'x=1', 'X-Internal': 'secret', 'Content-Disposition': 'inline' }),
    );

    const response = await call();

    expect(response.headers.get('Content-Type')).toBe('image/jpeg');
    expect(response.headers.get('Content-Length')).toBe('10');
    expect(response.headers.get('X-Content-Type-Options')).toBe('nosniff');
    expect(response.headers.get('Cache-Control')).toBe('private, max-age=300');
    expect(response.headers.get('Set-Cookie')).toBeNull();
    expect(response.headers.get('X-Internal')).toBeNull();
    expect(response.headers.get('Content-Disposition')).toBeNull();
  });

  test('It keeps a PNG as PNG', async () => {
    streamMock.mockResolvedValue(image({ 'Content-Type': 'image/png' }));

    expect((await call()).headers.get('Content-Type')).toBe('image/png');
  });

  test('It never serves a type that is not an image as such', async () => {
    streamMock.mockResolvedValue(image({ 'Content-Type': 'text/html' }));

    expect((await call()).headers.get('Content-Type')).toBe('application/octet-stream');
  });

  test('It answers 401 without calling the backend when there is no session', async () => {
    tokenMock.mockResolvedValue(undefined);

    const response = await call();

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ code: 'UNAUTHENTICATED' });
    expect(streamMock).not.toHaveBeenCalled();
  });

  test.each([
    ['../auth', PHOTO, 'EQUIPMENT_NOT_FOUND'],
    [EQUIPMENT, 'not-a-uuid', 'PHOTO_NOT_FOUND'],
  ])(
    'It answers 404 for ids %s / %s without calling the backend',
    async (equipmentId, photoId, code) => {
      const response = await call('', equipmentId, photoId);

      expect(response.status).toBe(404);
      expect(await response.json()).toEqual({ code });
      expect(streamMock).not.toHaveBeenCalled();
    },
  );

  test('It answers 404 for a photo of another user', async () => {
    streamMock.mockRejectedValue(new ApiError('PHOTO_NOT_FOUND', 404));

    const response = await call();

    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({ code: 'PHOTO_NOT_FOUND' });
  });

  test('It answers 502 when the backend cannot be reached', async () => {
    streamMock.mockRejectedValue(networkError());

    expect((await call()).status).toBe(502);
  });
});
