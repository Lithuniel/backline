import 'server-only';
import { notFound, redirect } from 'next/navigation';
import { cache } from 'react';
import { listPhotos } from '@/features/photos/photos-api';
import type { Photo } from '@/features/photos/types';
import { ApiError } from '@/shared/api/problem';
import { SESSION_EXPIRED_PATH } from '@/shared/navigation/paths';
import { getEquipment, listEquipment } from './equipment-api';
import { type ListFilters, toEquipmentQuery } from './list-filters';
import type { Equipment, EquipmentSummary, Page } from './types';

function handleLoadError(error: unknown): never {
  if (error instanceof ApiError) {
    if (error.code === 'UNAUTHENTICATED') {
      redirect(SESSION_EXPIRED_PATH);
    }
    if (error.code === 'EQUIPMENT_NOT_FOUND') {
      notFound();
    }
  }
  throw error;
}

export const loadEquipment = cache(async (id: string): Promise<Equipment> => {
  try {
    return await getEquipment(id);
  } catch (error) {
    return handleLoadError(error);
  }
});

export async function loadEquipmentPage(filters: ListFilters): Promise<Page<EquipmentSummary>> {
  try {
    return await listEquipment(toEquipmentQuery(filters));
  } catch (error) {
    return handleLoadError(error);
  }
}

export async function loadEquipmentPhotos(id: string): Promise<Photo[]> {
  try {
    return await listPhotos(id);
  } catch (error) {
    return handleLoadError(error);
  }
}
