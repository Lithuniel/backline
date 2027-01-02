import { EQUIPMENT_LIST_PATH } from '@/shared/navigation/paths';
import type { EquipmentQuery } from './equipment-api';
import {
  EQUIPMENT_TYPES,
  type EquipmentType,
  OWNERSHIP_STATUSES,
  type OwnershipStatus,
} from './types';

export const PAGE_SIZE = 20;
const MAX_TEXT_LENGTH = 100;
const MAX_PAGE = 10_001;

export type SearchParams = Record<string, string | string[] | undefined>;

export type ListFilters = {
  q?: string;
  type?: EquipmentType;
  status?: OwnershipStatus;
  page: number;
};

function single(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function oneOf<T extends string>(values: readonly T[], value: string | undefined): T | undefined {
  return values.find((candidate) => candidate === value);
}

function pageOf(value: string | undefined): number {
  if (!value || !/^\d{1,5}$/.test(value)) {
    return 1;
  }
  const page = Number(value);
  return page >= 1 && page <= MAX_PAGE ? page : 1;
}

export function parseListFilters(params: SearchParams): ListFilters {
  const q = single(params.q)?.trim().slice(0, MAX_TEXT_LENGTH);
  return {
    q: q || undefined,
    type: oneOf(EQUIPMENT_TYPES, single(params.type)),
    status: oneOf(OWNERSHIP_STATUSES, single(params.status)),
    page: pageOf(single(params.page)),
  };
}

export function toEquipmentQuery(filters: ListFilters): EquipmentQuery {
  return {
    q: filters.q,
    type: filters.type,
    status: filters.status,
    page: filters.page - 1,
    size: PAGE_SIZE,
  };
}

export function hasFilters(filters: ListFilters): boolean {
  return Boolean(filters.q || filters.type || filters.status);
}

export function listHref(filters: ListFilters, page = filters.page): string {
  const params = new URLSearchParams();
  if (filters.q) params.set('q', filters.q);
  if (filters.type) params.set('type', filters.type);
  if (filters.status) params.set('status', filters.status);
  if (page > 1) params.set('page', String(page));
  const query = params.toString();
  return query ? `${EQUIPMENT_LIST_PATH}?${query}` : EQUIPMENT_LIST_PATH;
}
