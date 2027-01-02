import 'server-only';
import { authorizedFetch } from '@/features/auth/authorized-fetch';
import { ApiError } from '@/shared/api/problem';
import { isUuid, photoBackendPath, photosBackendPath } from './photo-routes';
import type { Photo } from './types';

export async function listPhotos(equipmentId: string): Promise<Photo[]> {
  return authorizedFetch<Photo[]>(photosBackendPath(equipmentId));
}

export async function changeCaption(
  equipmentId: string,
  photoId: string,
  caption: string | null,
): Promise<Photo> {
  return authorizedFetch<Photo>(photoBackendPath(equipmentId, photoId), {
    method: 'PATCH',
    body: { caption },
  });
}

export async function reorderPhotos(equipmentId: string, photoIds: string[]): Promise<Photo[]> {
  const path = `${photosBackendPath(equipmentId)}/order`;
  if (!photoIds.every(isUuid)) {
    throw new ApiError('INVALID_PHOTO_ORDER', 400);
  }
  return authorizedFetch<Photo[]>(path, { method: 'PUT', body: { photoIds } });
}

export async function deletePhoto(equipmentId: string, photoId: string): Promise<void> {
  return authorizedFetch<void>(photoBackendPath(equipmentId, photoId), { method: 'DELETE' });
}
