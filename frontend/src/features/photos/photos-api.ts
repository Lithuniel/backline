import 'server-only';
import { getAccessToken } from '@/features/auth/session-cookies';
import { type BackendRequest, backendFetch } from '@/shared/api/backend';
import { ApiError } from '@/shared/api/problem';
import { isUuid, photoBackendPath, photosBackendPath } from './photo-routes';
import type { Photo } from './types';

async function authorized<T>(
  path: string,
  request: Omit<BackendRequest, 'token'> = {},
): Promise<T> {
  const token = await getAccessToken();
  if (!token) {
    throw new ApiError('UNAUTHENTICATED', 401);
  }
  return backendFetch<T>(path, { ...request, token });
}

export async function listPhotos(equipmentId: string): Promise<Photo[]> {
  return authorized<Photo[]>(photosBackendPath(equipmentId));
}

export async function changeCaption(
  equipmentId: string,
  photoId: string,
  caption: string | null,
): Promise<Photo> {
  return authorized<Photo>(photoBackendPath(equipmentId, photoId), {
    method: 'PATCH',
    body: { caption },
  });
}

export async function reorderPhotos(equipmentId: string, photoIds: string[]): Promise<Photo[]> {
  const path = `${photosBackendPath(equipmentId)}/order`;
  if (!photoIds.every(isUuid)) {
    throw new ApiError('INVALID_PHOTO_ORDER', 400);
  }
  return authorized<Photo[]>(path, { method: 'PUT', body: { photoIds } });
}

export async function deletePhoto(equipmentId: string, photoId: string): Promise<void> {
  return authorized<void>(photoBackendPath(equipmentId, photoId), { method: 'DELETE' });
}
