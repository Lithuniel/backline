// @vitest-environment node
import { revalidatePath } from 'next/cache';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { endRejectedSession } from '@/features/auth/session-end';
import {
  changeCaptionAction,
  deletePhotoAction,
  reorderPhotosAction,
} from '@/features/photos/actions';
import { changeCaption, deletePhoto, reorderPhotos } from '@/features/photos/photos-api';
import { ApiError } from '@/shared/api/problem';

vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }));
vi.mock('@/features/auth/session-end', () => ({
  endRejectedSession: vi.fn(() => {
    throw new Error('NEXT_REDIRECT /login');
  }),
}));
vi.mock('@/features/photos/photos-api', () => ({
  changeCaption: vi.fn(),
  deletePhoto: vi.fn(),
  reorderPhotos: vi.fn(),
}));

const EQUIPMENT = '3f2b1c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d';
const PHOTO = '9a8b7c6d-5e4f-4a3b-9c1d-0e9f8a7b6c5d';
const OTHER = '1b2c3d4e-5f6a-4b7c-8d9e-0f1a2b3c4d5e';

beforeEach(() => {
  vi.mocked(changeCaption)
    .mockReset()
    .mockResolvedValue({} as never);
  vi.mocked(deletePhoto).mockReset().mockResolvedValue(undefined);
  vi.mocked(reorderPhotos).mockReset().mockResolvedValue([]);
  vi.mocked(revalidatePath).mockReset();
});

describe('changeCaptionAction', () => {
  test('It saves the trimmed caption and refreshes the detail', async () => {
    const result = await changeCaptionAction(EQUIPMENT, PHOTO, '  Golpe en el clavijero  ');

    expect(result).toEqual({ ok: true });
    expect(changeCaption).toHaveBeenCalledWith(EQUIPMENT, PHOTO, 'Golpe en el clavijero');
    expect(revalidatePath).toHaveBeenCalledWith(`/equipment/${EQUIPMENT}`);
    expect(revalidatePath).not.toHaveBeenCalledWith('/equipment');
  });

  test('It clears the caption when it is blank', async () => {
    await changeCaptionAction(EQUIPMENT, PHOTO, '   ');

    expect(changeCaption).toHaveBeenCalledWith(EQUIPMENT, PHOTO, null);
  });

  test('It rejects a caption over 255 characters without calling the backend', async () => {
    const result = await changeCaptionAction(EQUIPMENT, PHOTO, 'a'.repeat(256));

    expect(result).toEqual({ ok: false, message: 'Máximo 255 caracteres.' });
    expect(changeCaption).not.toHaveBeenCalled();
  });

  test('It rejects a value that is not text', async () => {
    const result = await changeCaptionAction(EQUIPMENT, PHOTO, 42 as unknown as string);

    expect(result.ok).toBe(false);
    expect(changeCaption).not.toHaveBeenCalled();
  });

  test('It answers with the message of the backend error', async () => {
    vi.mocked(changeCaption).mockRejectedValue(new ApiError('PHOTO_NOT_FOUND', 404));

    const result = await changeCaptionAction(EQUIPMENT, PHOTO, 'x');

    expect(result).toEqual({ ok: false, message: 'Esta foto no existe o no es tuya.' });
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  test('It ends the session when the backend rejects the token', async () => {
    vi.mocked(changeCaption).mockRejectedValue(new ApiError('UNAUTHENTICATED', 401));

    await expect(changeCaptionAction(EQUIPMENT, PHOTO, 'x')).rejects.toThrow(
      'NEXT_REDIRECT /login',
    );
    expect(endRejectedSession).toHaveBeenCalled();
  });

  test('It lets unexpected errors through', async () => {
    vi.mocked(changeCaption).mockRejectedValue(new Error('boom'));

    await expect(changeCaptionAction(EQUIPMENT, PHOTO, 'x')).rejects.toThrow('boom');
  });
});

describe('reorderPhotosAction', () => {
  test('It saves the order and refreshes the detail and the list', async () => {
    const result = await reorderPhotosAction(EQUIPMENT, [OTHER, PHOTO]);

    expect(result).toEqual({ ok: true });
    expect(reorderPhotos).toHaveBeenCalledWith(EQUIPMENT, [OTHER, PHOTO]);
    expect(revalidatePath).toHaveBeenCalledWith(`/equipment/${EQUIPMENT}`);
    expect(revalidatePath).toHaveBeenCalledWith('/equipment');
  });

  test.each([[null], ['abc'], [[PHOTO, 3]], [Array.from({ length: 16 }, () => PHOTO)]])(
    'It rejects the order %j without calling the backend',
    async (photoIds) => {
      const result = await reorderPhotosAction(EQUIPMENT, photoIds as unknown as string[]);

      expect(result).toEqual({
        ok: false,
        message: 'Las fotos han cambiado en otra sesión. Recarga la página.',
      });
      expect(reorderPhotos).not.toHaveBeenCalled();
    },
  );

  test('It answers with the message of a stale order', async () => {
    vi.mocked(reorderPhotos).mockRejectedValue(new ApiError('INVALID_PHOTO_ORDER', 400));

    const result = await reorderPhotosAction(EQUIPMENT, [PHOTO]);

    expect(result).toEqual({
      ok: false,
      message: 'Las fotos han cambiado en otra sesión. Recarga la página.',
    });
  });
});

describe('deletePhotoAction', () => {
  test('It deletes the photo and refreshes the detail and the list', async () => {
    const result = await deletePhotoAction(EQUIPMENT, PHOTO);

    expect(result).toEqual({ ok: true });
    expect(deletePhoto).toHaveBeenCalledWith(EQUIPMENT, PHOTO);
    expect(revalidatePath).toHaveBeenCalledWith(`/equipment/${EQUIPMENT}`);
    expect(revalidatePath).toHaveBeenCalledWith('/equipment');
  });

  test('It treats a photo that is already gone as deleted', async () => {
    vi.mocked(deletePhoto).mockRejectedValue(new ApiError('PHOTO_NOT_FOUND', 404));

    expect(await deletePhotoAction(EQUIPMENT, PHOTO)).toEqual({ ok: true });
    expect(revalidatePath).toHaveBeenCalled();
  });

  test('It answers with the message of another backend error', async () => {
    vi.mocked(deletePhoto).mockRejectedValue(new ApiError('EQUIPMENT_NOT_FOUND', 404));

    expect(await deletePhotoAction(EQUIPMENT, PHOTO)).toEqual({
      ok: false,
      message: 'Este equipo no existe o no es tuyo.',
    });
  });
});
