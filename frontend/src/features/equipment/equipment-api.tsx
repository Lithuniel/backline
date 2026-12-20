import 'server-only';
import { getAccessToken } from '@/features/auth/session-cookies';
import { type BackendRequest, backendFetch } from '@/shared/api/backend';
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
  /** Zero-based, as in the backend. */
  page: number;
  size: number;
};

export function isEquipmentId(id: string): boolean {
  return UUID_PATTERN.test(id);
}

function equipmentPath(id: string): string {
  // The id comes from the URL: anything that is not a UUID could change the backend path ("../auth").
  if (!isEquipmentId(id)) {
    throw new ApiError('EQUIPMENT_NOT_FOUND', 404);
  }
  return `${EQUIPMENT_PATH}/${id}`;
}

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

export function listEquipment(query: EquipmentQuery): Promise<Page<EquipmentSummary>> {
  const params = new URLSearchParams({
    page: String(query.page),
    size: String(query.size),
    sort: 'createdAt,desc',
  });
  if (query.q) params.set('q', query.q);
  if (query.type) params.set('type', query.type);
  if (query.status) params.set('status', query.status);
  return authorized<Page<EquipmentSummary>>(`${EQUIPMENT_PATH}?${params.toString()}`);
}

export async function getEquipment(id: string): Promise<Equipment> {
  return authorized<Equipment>(equipmentPath(id));
}

export function createEquipment(request: CreateEquipmentRequest): Promise<Equipment> {
  return authorized<Equipment>(EQUIPMENT_PATH, { method: 'POST', body: request });
}

export async function updateEquipment(
  id: string,
  request: UpdateEquipmentRequest,
): Promise<Equipment> {
  return authorized<Equipment>(equipmentPath(id), { method: 'PUT', body: request });
}

export async function changeEquipmentStatus(
  id: string,
  request: StatusChangeRequest,
): Promise<Equipment> {
  return authorized<Equipment>(`${equipmentPath(id)}/status`, { method: 'PATCH', body: request });
}

export async function deleteEquipment(id: string): Promise<void> {
  return authorized<void>(equipmentPath(id), { method: 'DELETE' });
}

export function suggestBrands(q: string): Promise<string[]> {
  const params = new URLSearchParams({ q });
  return authorized<string[]>(`${BRANDS_PATH}?${params.toString()}`);
}
