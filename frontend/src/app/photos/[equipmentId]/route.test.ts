// @vitest-environment node
import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { POST } from '@/app/photos/[equipmentId]/route';
import { getAccessToken } from '@/features/auth/session-cookies';
import { MAX_UPLOAD_BYTES } from '@/features/photos/photo-routes';
import { backendUpload } from '@/shared/api/backend';
import { ApiError, networkError } from '@/shared/api/problem';

vi.mock('@/features/auth/session-cookies', () => ({ getAccessToken: vi.fn() }));
vi.mock('@/shared/api/backend', () => ({ backendUpload: vi.fn() }));

const tokenMock = vi.mocked(getAccessToken);
const uploadMock = vi.mocked(backendUpload);

const EQUIPMENT = '3f2b1c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d';
const PHOTO = { id: '9a8b7c6d-5e4f-4a3b-9c1d-0e9f8a7b6c5d', originalFilename: 'strat.jpg' };

function photoForm(): FormData {
  const form = new FormData();
  form.append('file', new File(['jpeg-bytes'], 'strat.jpg', { type: 'image/jpeg' }));
  return form;
}

async function call(
  body: BodyInit | null = photoForm(),
  options: { equipmentId?: string; length?: string | null } = {},
) {
  const encoded = new Request('http://localhost', { method: 'POST', body });
  const bytes = await encoded.arrayBuffer();
  const headers = new Headers({
    'Content-Type': encoded.headers.get('Content-Type') ?? 'application/octet-stream',
  });
  const length = options.length === undefined ? String(bytes.byteLength) : options.length;
  if (length !== null) {
    headers.set('Content-Length', length);
  }
  const equipmentId = options.equipmentId ?? EQUIPMENT;
  const request = new NextRequest(`http://localhost:3000/photos/${equipmentId}`, {
    method: 'POST',
    headers,
    body: bytes,
  });
  return POST(request, { params: Promise.resolve({ equipmentId }) });
}

beforeEach(() => {
  tokenMock.mockReset();
  uploadMock.mockReset();
  tokenMock.mockResolvedValue('abc.def.ghi');
  uploadMock.mockResolvedValue(PHOTO);
});

describe('POST /photos/[equipmentId]', () => {
  test('It uploads the photo with the token of the session and answers 201', async () => {
    const response = await call();

    expect(response.status).toBe(201);
    expect(await response.json()).toEqual(PHOTO);
    expect(response.headers.get('Cache-Control')).toBe('no-store');
    const [path, form, token] = uploadMock.mock.lastCall ?? [];
    expect(path).toBe(`/api/v1/equipment/${EQUIPMENT}/photos`);
    expect(token).toBe('abc.def.ghi');
    const file = (form as FormData).get('file') as File;
    expect(file.name).toBe('strat.jpg');
    expect(file.type).toBe('image/jpeg');
    expect(await file.text()).toBe('jpeg-bytes');
  });

  test('It forwards only the file field', async () => {
    const form = photoForm();
    form.append('userId', 'someone-else');

    await call(form);

    expect([...(uploadMock.mock.lastCall?.[1] as FormData).keys()]).toEqual(['file']);
  });

  test('It answers 401 without reading the body when there is no session', async () => {
    tokenMock.mockResolvedValue(undefined);

    const response = await call();

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ code: 'UNAUTHENTICATED' });
    expect(uploadMock).not.toHaveBeenCalled();
  });

  test.each(['../auth/refresh', 'not-a-uuid'])(
    'It answers 404 for the equipment id %s',
    async (equipmentId) => {
      const response = await call(photoForm(), { equipmentId });

      expect(response.status).toBe(404);
      expect(await response.json()).toEqual({ code: 'EQUIPMENT_NOT_FOUND' });
      expect(uploadMock).not.toHaveBeenCalled();
    },
  );

  test('It answers 413 when the declared size is over the limit', async () => {
    const response = await call(photoForm(), { length: String(MAX_UPLOAD_BYTES + 1) });

    expect(response.status).toBe(413);
    expect(await response.json()).toEqual({ code: 'FILE_TOO_LARGE' });
    expect(uploadMock).not.toHaveBeenCalled();
  });

  test.each([null, 'abc', '-1', '1.5'])('It answers 411 when the length is %s', async (length) => {
    const response = await call(photoForm(), { length });

    expect(response.status).toBe(411);
    expect(await response.json()).toEqual({ code: 'LENGTH_REQUIRED' });
    expect(uploadMock).not.toHaveBeenCalled();
  });

  test('It answers 400 when there is no file', async () => {
    const form = new FormData();
    form.append('file', 'just text');

    const response = await call(form);

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ code: 'VALIDATION_ERROR' });
    expect(uploadMock).not.toHaveBeenCalled();
  });

  test('It answers 400 when the body is not multipart', async () => {
    const response = await call(JSON.stringify({ file: 'x' }));

    expect(response.status).toBe(400);
    expect(uploadMock).not.toHaveBeenCalled();
  });

  test.each([
    ['PHOTO_LIMIT_REACHED', 409],
    ['SERVER_BUSY', 503],
    ['UNSUPPORTED_IMAGE', 415],
    ['IMAGE_TOO_LARGE', 413],
    ['EQUIPMENT_NOT_FOUND', 404],
  ])('It passes on the backend error %s', async (code, status) => {
    uploadMock.mockRejectedValue(new ApiError(code, status));

    const response = await call();

    expect(response.status).toBe(status);
    expect(await response.json()).toEqual({ code });
  });

  test('It answers 502 when the backend cannot be reached', async () => {
    uploadMock.mockRejectedValue(networkError());

    expect((await call()).status).toBe(502);
  });
});
