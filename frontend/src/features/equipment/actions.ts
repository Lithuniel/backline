'use server';

import { redirect } from 'next/navigation';
import { endRejectedSession } from '@/features/auth/session-end';
import { fieldErrorsOf } from '@/features/auth/schemas';
import { ApiError } from '@/shared/api/problem';
import { messageFor } from '@/shared/messages/errors';
import { texts } from '@/shared/messages/texts';
import { EQUIPMENT_LIST_PATH } from '@/shared/navigation/paths';
import {
  changeEquipmentStatus,
  createEquipment,
  deleteEquipment,
  getEquipment,
  suggestBrands,
  updateEquipment,
} from './equipment-api';
import { todayInSpain } from './formats';
import {
  EQUIPMENT_FORM_FIELDS,
  type EquipmentFormField,
  equipmentFormSchema,
  formFieldOf,
  toCreateRequest,
  toUpdateRequest,
} from './schemas';
import { type Equipment, MANUAL_STATUSES, type ManualStatus } from './types';

export type EquipmentFormValues = Partial<Record<EquipmentFormField, string>>;

export type EquipmentFormState = {
  message?: string;
  fieldErrors?: Partial<Record<string, string>>;
  values?: EquipmentFormValues;
  version?: number;
  conflict?: boolean;
};

function valuesOf(formData: FormData): EquipmentFormValues {
  const values: EquipmentFormValues = {};
  for (const field of EQUIPMENT_FORM_FIELDS) {
    const value = formData.get(field);
    if (typeof value === 'string') {
      values[field] = value;
    }
  }
  return values;
}

function parseForm(formData: FormData) {
  return equipmentFormSchema(todayInSpain()).safeParse(valuesOf(formData));
}

async function failure(error: unknown, values: EquipmentFormValues): Promise<EquipmentFormState> {
  if (!(error instanceof ApiError)) {
    throw error;
  }
  if (error.code === 'UNAUTHENTICATED') {
    return endRejectedSession();
  }
  const fieldErrors: Partial<Record<string, string>> = {};
  for (const backendField of Object.keys(error.fieldErrors)) {
    const field = formFieldOf(backendField);
    if (field) {
      fieldErrors[field] = texts.validation.invalid;
    }
  }
  return { message: messageFor(error.code), fieldErrors, values };
}

function detailPath(equipment: Equipment, saved: boolean): string {
  const params = new URLSearchParams();
  if (saved) params.set('saved', '1');
  for (const warning of equipment.warnings) params.append('warning', warning);
  const query = params.toString();
  return query ? `/equipment/${equipment.id}?${query}` : `/equipment/${equipment.id}`;
}

function versionOf(formData: FormData): number | undefined {
  const value = formData.get('version');
  return typeof value === 'string' && /^\d{1,15}$/.test(value) ? Number(value) : undefined;
}

export async function createEquipmentAction(
  _previous: EquipmentFormState,
  formData: FormData,
): Promise<EquipmentFormState> {
  const values = valuesOf(formData);
  const parsed = parseForm(formData);
  if (!parsed.success) {
    return { fieldErrors: fieldErrorsOf(parsed.error), values };
  }

  let created: Equipment;
  try {
    created = await createEquipment(toCreateRequest(parsed.data));
  } catch (error) {
    return failure(error, values);
  }
  redirect(detailPath(created, false));
}

export async function updateEquipmentAction(
  id: string,
  previous: EquipmentFormState,
  formData: FormData,
): Promise<EquipmentFormState> {
  const values = valuesOf(formData);
  const version = versionOf(formData);
  const parsed = parseForm(formData);
  if (!parsed.success || version === undefined) {
    const fieldErrors = parsed.success ? {} : fieldErrorsOf(parsed.error);
    return { ...previous, message: undefined, fieldErrors, values };
  }

  let updated: Equipment;
  try {
    updated = await updateEquipment(id, toUpdateRequest(parsed.data, version));
  } catch (error) {
    if (error instanceof ApiError && error.code === 'VERSION_CONFLICT') {
      return conflict(id, values);
    }
    return failure(error, values);
  }
  redirect(detailPath(updated, true));
}

async function conflict(id: string, values: EquipmentFormValues): Promise<EquipmentFormState> {
  try {
    const latest = await getEquipment(id);
    return { conflict: true, message: texts.equipment.conflict, values, version: latest.version };
  } catch (error) {
    return failure(error, values);
  }
}

function isManualStatus(status: unknown): status is ManualStatus {
  return (MANUAL_STATUSES as readonly unknown[]).includes(status);
}

export async function changeStatusAction(
  id: string,
  version: number,
  formData: FormData,
): Promise<void> {
  const status = formData.get('status');
  if (!isManualStatus(status) || !Number.isSafeInteger(version) || version < 0) {
    redirect(`/equipment/${encodeURIComponent(id)}?error=INVALID_STATUS_TRANSITION`);
  }
  let path = `/equipment/${encodeURIComponent(id)}?saved=1`;
  try {
    await changeEquipmentStatus(id, { status, version });
  } catch (error) {
    if (!(error instanceof ApiError)) {
      throw error;
    }
    if (error.code === 'UNAUTHENTICATED') {
      return endRejectedSession();
    }
    path = `/equipment/${encodeURIComponent(id)}?error=${encodeURIComponent(error.code)}`;
  }
  redirect(path);
}

export async function deleteEquipmentAction(id: string): Promise<void> {
  try {
    await deleteEquipment(id);
  } catch (error) {
    if (!(error instanceof ApiError)) {
      throw error;
    }
    if (error.code === 'UNAUTHENTICATED') {
      return endRejectedSession();
    }
    if (error.code !== 'EQUIPMENT_NOT_FOUND') {
      throw error;
    }
  }
  redirect(EQUIPMENT_LIST_PATH);
}

const MAX_SUGGESTION_QUERY = 100;

export async function suggestBrandsAction(query: string): Promise<string[]> {
  const q = typeof query === 'string' ? query.trim() : '';
  if (!q || q.length > MAX_SUGGESTION_QUERY) {
    return [];
  }
  try {
    return await suggestBrands(q);
  } catch {
    return [];
  }
}
