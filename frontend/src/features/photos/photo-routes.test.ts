// @vitest-environment node
import { describe, expect, test } from 'vitest';
import nextConfig from '../../../next.config';
import {
  errorResponse,
  isUuid,
  MAX_UPLOAD_BYTES,
  photoBackendPath,
  photoFileBackendPath,
  photosBackendPath,
} from '@/features/photos/photo-routes';
import { ApiError, networkError, UNKNOWN_ERROR } from '@/shared/api/problem';

const EQUIPMENT = '3f2b1c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d';
const PHOTO = '9a8b7c6d-5e4f-4a3b-9c1d-0e9f8a7b6c5d';

describe('photosBackendPath', () => {
  test('It builds the photos path of a valid equipment id', () => {
    expect(photosBackendPath(EQUIPMENT)).toBe(`/api/v1/equipment/${EQUIPMENT}/photos`);
  });

  test.each(['', 'abc', '../auth/refresh', `${EQUIPMENT}/../../auth`, `${EQUIPMENT}?x=1`])(
    'It rejects the equipment id %s',
    (id) => {
      expect(() => photosBackendPath(id)).toThrow(
        expect.objectContaining({ code: 'EQUIPMENT_NOT_FOUND', status: 404 }),
      );
    },
  );
});

describe('isUuid', () => {
  test('It accepts a UUID in any case', () => {
    expect(isUuid(PHOTO)).toBe(true);
    expect(isUuid(PHOTO.toUpperCase())).toBe(true);
  });

  test.each(['', 'order', `${PHOTO}x`, ` ${PHOTO}`])('It rejects %s', (id) => {
    expect(isUuid(id)).toBe(false);
  });
});

describe('photoBackendPath', () => {
  test('It builds the path of one photo', () => {
    expect(photoBackendPath(EQUIPMENT, PHOTO)).toBe(
      `/api/v1/equipment/${EQUIPMENT}/photos/${PHOTO}`,
    );
  });

  test('It rejects an invalid photo id', () => {
    expect(() => photoBackendPath(EQUIPMENT, '../order')).toThrow(
      expect.objectContaining({ code: 'PHOTO_NOT_FOUND', status: 404 }),
    );
  });
});

describe('photoFileBackendPath', () => {
  test('It builds the full size path by default', () => {
    expect(photoFileBackendPath(EQUIPMENT, PHOTO, null)).toBe(
      `/api/v1/equipment/${EQUIPMENT}/photos/${PHOTO}/file?size=full`,
    );
  });

  test('It builds the thumbnail path', () => {
    expect(photoFileBackendPath(EQUIPMENT, PHOTO, 'thumb')).toBe(
      `/api/v1/equipment/${EQUIPMENT}/photos/${PHOTO}/file?size=thumb`,
    );
  });

  test('It falls back to full size for an unknown size', () => {
    expect(photoFileBackendPath(EQUIPMENT, PHOTO, 'huge&x=1')).toContain('?size=full');
  });

  test.each(['', 'abc', '..%2F..%2Fauth', `${PHOTO}/x`])('It rejects the photo id %s', (id) => {
    expect(() => photoFileBackendPath(EQUIPMENT, id, null)).toThrow(
      expect.objectContaining({ code: 'PHOTO_NOT_FOUND', status: 404 }),
    );
  });

  test('It rejects an invalid equipment id before the photo id', () => {
    expect(() => photoFileBackendPath('abc', PHOTO, null)).toThrow(
      expect.objectContaining({ code: 'EQUIPMENT_NOT_FOUND' }),
    );
  });
});

describe('MAX_UPLOAD_BYTES', () => {
  test('It is 10 MB, like the backend', () => {
    expect(MAX_UPLOAD_BYTES).toBe(10 * 1024 * 1024);
  });

  test('It stays below the body size that the proxy reads in full', () => {
    expect(nextConfig.experimental?.proxyClientMaxBodySize).toBeGreaterThan(MAX_UPLOAD_BYTES);
  });
});

describe('errorResponse', () => {
  test('It answers with the status and code of an ApiError and nothing else', async () => {
    const response = errorResponse(new ApiError('PHOTO_LIMIT_REACHED', 409, { file: 'detail' }));

    expect(response.status).toBe(409);
    expect(await response.json()).toEqual({ code: 'PHOTO_LIMIT_REACHED' });
    expect(response.headers.get('Cache-Control')).toBe('no-store');
  });

  test('It answers 502 when the backend cannot be reached', async () => {
    const response = errorResponse(networkError());

    expect(response.status).toBe(502);
    expect(await response.json()).toEqual({ code: 'NETWORK_ERROR' });
  });

  test('It answers 502 for an unexpected error without its message', async () => {
    const response = errorResponse(new Error('secret detail'));

    expect(response.status).toBe(502);
    expect(await response.json()).toEqual({ code: UNKNOWN_ERROR });
  });

  test('It answers 502 when the backend status is not an error status', async () => {
    const response = errorResponse(new ApiError(UNKNOWN_ERROR, 200));

    expect(response.status).toBe(502);
  });
});
