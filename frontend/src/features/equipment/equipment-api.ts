import 'server-only';
import { authorizedFetch } from '@/features/auth/authorized-fetch';
import { ApiError } from '@/shared/api/problem';
import type {
  CreateEquipmentRequest,
  Equipment,
  EquipmentSummary,
  EquipmentType,
  OwnershipStatus,
  Page,
  StatusChangeRequest,
  UpdateEquipmentRequest,
} from './types';

const EQUIPMENT_PATH = '/api/v1/equipment';
const BRANDS_PATH = '/api/v1/brands/suggestions';
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type EquipmentQuery = {
  q?: string;
  type?: EquipmentType;
  status?: OwnershipStatus;
  page: number;
  size: number;
};

export function isEquipmentId(id: string): boolean {
  return UUID_PATTERN.test(id);
}

function equipmentPath(id: string): string {
  if (!isEquipmentId(id)) {
    throw new ApiError('EQUIPMENT_NOT_FOUND', 404);
  }
  return `${EQUIPMENT_PATH}/${id}`;
}

export function listEquipment(query: EquipmentQuery): Promise<Page<EquipmentSummary>> {
  const params = new URLSearchParams({
    page: String(query.page),
    size: String(query.size),
    sort: 'createdAt,desc',
  });
  if (query.q) params.set('q', query.q);
  if (query.type) params.set('type', query.type);
  if (query.status) params.set('status', query.status);
  return authorizedFetch<Page<EquipmentSummary>>(`${EQUIPMENT_PATH}?${params.toString()}`);
}

export async function getEquipment(id: string): Promise<Equipment> {
  return authorizedFetch<Equipment>(equipmentPath(id));
}

export function createEquipment(request: CreateEquipmentRequest): Promise<Equipment> {
  return authorizedFetch<Equipment>(EQUIPMENT_PATH, { method: 'POST', body: request });
}

export async function updateEquipment(
  id: string,
  request: UpdateEquipmentRequest,
): Promise<Equipment> {
  return authorizedFetch<Equipment>(equipmentPath(id), { method: 'PUT', body: request });
}

export async function changeEquipmentStatus(
  id: string,
  request: StatusChangeRequest,
): Promise<Equipment> {
  return authorizedFetch<Equipment>(`${equipmentPath(id)}/status`, {
    method: 'PATCH',
    body: request,
  });
}

export async function deleteEquipment(id: string): Promise<void> {
  return authorizedFetch<void>(equipmentPath(id), { method: 'DELETE' });
}

export function suggestBrands(q: string): Promise<string[]> {
  const params = new URLSearchParams({ q });
  return authorizedFetch<string[]>(`${BRANDS_PATH}?${params.toString()}`);
}
