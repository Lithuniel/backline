export type PhotoSize = 'thumb' | 'full';

export function photoSrc(equipmentId: string, photoId: string, size: PhotoSize): string {
  return `/photos/${encodeURIComponent(equipmentId)}/${encodeURIComponent(photoId)}?size=${size}`;
}
