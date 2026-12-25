import 'server-only';
import { NextResponse } from 'next/server';
import { ApiError, NETWORK_ERROR, UNKNOWN_ERROR } from '@/shared/api/problem';

export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

const EQUIPMENT_PATH = '/api/v1/equipment';
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SIZES = new Set(['thumb', 'full']);

export function isUuid(id: string): boolean {
  return UUID_PATTERN.test(id);
}

function requireUuid(id: string, code: string): string {
  if (!isUuid(id)) {
    throw new ApiError(code, 404);
  }
  return id;
}

export function photosBackendPath(equipmentId: string): string {
  return `${EQUIPMENT_PATH}/${requireUuid(equipmentId, 'EQUIPMENT_NOT_FOUND')}/photos`;
}

export function photoBackendPath(equipmentId: string, photoId: string): string {
  return `${photosBackendPath(equipmentId)}/${requireUuid(photoId, 'PHOTO_NOT_FOUND')}`;
}

export function photoFileBackendPath(
  equipmentId: string,
  photoId: string,
  size: string | null,
): string {
  const safeSize = size !== null && SIZES.has(size) ? size : 'full';
  return `${photoBackendPath(equipmentId, photoId)}/file?size=${safeSize}`;
}

export function errorResponse(error: unknown): NextResponse {
  let status = 502;
  let code = UNKNOWN_ERROR;
  if (error instanceof ApiError) {
    code = error.code;
    if (error.code !== NETWORK_ERROR && error.status >= 400 && error.status <= 599) {
      status = error.status;
    }
  }
  return NextResponse.json({ code }, { status, headers: { 'Cache-Control': 'no-store' } });
}
