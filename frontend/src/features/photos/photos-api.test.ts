// @vitest-environment node
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { getAccessToken } from '@/features/auth/session-cookies';
import {
  changeCaption,
  deletePhoto,
  listPhotos,
  reorderPhotos,
} from '@/features/photos/photos-api';
import { backendFetch } from '@/shared/api/backend';

vi.mock('@/features/auth/session-cookies', () => ({ getAccessToken: vi.fn() }));
vi.mock('@/shared/api/backend', () => ({ backendFetch: vi.fn() }));

const EQUIPMENT = '3f2b1c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d';
const PHOTO = '9a8b7c6d-5e4f-4a3b-9c1d-0e9f8a7b6c5d';
const OTHER = '1b2c3d4e-5f6a-4b7c-8d9e-0f1a2b3c4d5e';
const BASE = `/api/v1/equipment/${EQUIPMENT}/photos`;

beforeEach(() => {
  vi.mocked(getAccessToken).mockReset().mockResolvedValue('access-value');
  vi.mocked(backendFetch).mockReset().mockResolvedValue([]);
});

function lastCall() {
  const [path, request] = vi.mocked(backendFetch).mock.lastCall ?? [];
  return { path, request };
}

describe('photos api', () => {
  test('It lists the photos of an equipment with the token', async () => {
    await listPhotos(EQUIPMENT);

    expect(lastCall()).toEqual({ path: BASE, request: { token: 'access-value' } });
  });

  test('It changes a caption', async () => {
    await changeCaption(EQUIPMENT, PHOTO, 'Golpe en el clavijero');

    expect(lastCall()).toEqual({
      path: `${BASE}/${PHOTO}`,
      request: {
        method: 'PATCH',
        body: { caption: 'Golpe en el clavijero' },
        token: 'access-value',
      },
    });
  });

  test('It clears a caption with null', async () => {
    await changeCaption(EQUIPMENT, PHOTO, null);

    expect(lastCall().request?.body).toEqual({ caption: null });
  });

  test('It saves a new order', async () => {
    await reorderPhotos(EQUIPMENT, [OTHER, PHOTO]);

    expect(lastCall()).toEqual({
      path: `${BASE}/order`,
      request: { method: 'PUT', body: { photoIds: [OTHER, PHOTO] }, token: 'access-value' },
    });
  });

  test('It deletes a photo', async () => {
    await deletePhoto(EQUIPMENT, PHOTO);

    expect(lastCall()).toEqual({
      path: `${BASE}/${PHOTO}`,
      request: { method: 'DELETE', token: 'access-value' },
    });
  });

  test('It fails with UNAUTHENTICATED without calling the backend when there is no session', async () => {
    vi.mocked(getAccessToken).mockResolvedValue(undefined);

    await expect(listPhotos(EQUIPMENT)).rejects.toMatchObject({ code: 'UNAUTHENTICATED' });
    expect(backendFetch).not.toHaveBeenCalled();
  });

  test('It rejects ids that are not UUIDs without calling the backend', async () => {
    await expect(listPhotos('../auth')).rejects.toMatchObject({ code: 'EQUIPMENT_NOT_FOUND' });
    await expect(deletePhoto(EQUIPMENT, 'order')).rejects.toMatchObject({
      code: 'PHOTO_NOT_FOUND',
    });
    await expect(reorderPhotos(EQUIPMENT, [PHOTO, 'x'])).rejects.toMatchObject({
      code: 'INVALID_PHOTO_ORDER',
    });
    expect(backendFetch).not.toHaveBeenCalled();
  });
});
