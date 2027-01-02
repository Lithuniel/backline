'use server';

import { revalidatePath } from 'next/cache';
import { endRejectedSession } from '@/features/auth/session-end';
import { ApiError } from '@/shared/api/problem';
import { messageFor } from '@/shared/messages/errors';
import { texts } from '@/shared/messages/texts';
import { EQUIPMENT_LIST_PATH } from '@/shared/navigation/paths';
import { changeCaption, deletePhoto, reorderPhotos } from './photos-api';
import { MAX_CAPTION_LENGTH, MAX_PHOTOS } from './types';

export type PhotoActionResult = { ok: true } | { ok: false; message: string };

async function failure(error: unknown): Promise<PhotoActionResult> {
  if (!(error instanceof ApiError)) {
    throw error;
  }
  if (error.code === 'UNAUTHENTICATED') {
    return endRejectedSession();
  }
  return { ok: false, message: messageFor(error.code) };
}

function refresh(equipmentId: string, list: boolean): void {
  revalidatePath(`/equipment/${equipmentId}`);
  if (list) {
    revalidatePath(EQUIPMENT_LIST_PATH);
  }
}

export async function changeCaptionAction(
  equipmentId: string,
  photoId: string,
  caption: string,
): Promise<PhotoActionResult> {
  if (typeof caption !== 'string') {
    return { ok: false, message: messageFor('VALIDATION_ERROR') };
  }
  const trimmed = caption.trim();
  if (trimmed.length > MAX_CAPTION_LENGTH) {
    return { ok: false, message: texts.photos.captionTooLong(MAX_CAPTION_LENGTH) };
  }
  try {
    await changeCaption(equipmentId, photoId, trimmed === '' ? null : trimmed);
  } catch (error) {
    return failure(error);
  }
  refresh(equipmentId, false);
  return { ok: true };
}

function isPhotoOrder(value: unknown): value is string[] {
  return (
    Array.isArray(value) &&
    value.length <= MAX_PHOTOS &&
    value.every((id) => typeof id === 'string')
  );
}

export async function reorderPhotosAction(
  equipmentId: string,
  photoIds: string[],
): Promise<PhotoActionResult> {
  if (!isPhotoOrder(photoIds)) {
    return { ok: false, message: messageFor('INVALID_PHOTO_ORDER') };
  }
  try {
    await reorderPhotos(equipmentId, photoIds);
  } catch (error) {
    return failure(error);
  }
  refresh(equipmentId, true);
  return { ok: true };
}

export async function deletePhotoAction(
  equipmentId: string,
  photoId: string,
): Promise<PhotoActionResult> {
  try {
    await deletePhoto(equipmentId, photoId);
  } catch (error) {
    if (!(error instanceof ApiError && error.code === 'PHOTO_NOT_FOUND')) {
      return failure(error);
    }
  }
  refresh(equipmentId, true);
  return { ok: true };
}
