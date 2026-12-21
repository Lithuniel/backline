// @vitest-environment node
import { notFound, redirect } from 'next/navigation';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { getEquipment, listEquipment } from '@/features/equipment/equipment-api';
import { loadEquipment, loadEquipmentPage } from '@/features/equipment/queries';
import { ApiError } from '@/shared/api/problem';

vi.mock('next/navigation', () => ({
  notFound: vi.fn(() => {
    throw new Error('NEXT_NOT_FOUND');
  }),
  redirect: vi.fn((path: string) => {
    throw new Error(`NEXT_REDIRECT ${path}`);
  }),
}));
vi.mock('@/features/equipment/equipment-api', () => ({
  getEquipment: vi.fn(),
  listEquipment: vi.fn(),
}));

const ID = '0192f5a4-7c1e-7a3b-9d2e-5f6a7b8c9d0e';

beforeEach(() => {
  vi.mocked(getEquipment).mockReset();
  vi.mocked(listEquipment).mockReset();
  vi.mocked(notFound).mockClear();
  vi.mocked(redirect).mockClear();
});

describe('loadEquipment', () => {
  test('It shows "not found" for an equipment of another user', async () => {
    vi.mocked(getEquipment).mockRejectedValue(new ApiError('EQUIPMENT_NOT_FOUND', 404));

    await expect(loadEquipment(ID)).rejects.toThrow('NEXT_NOT_FOUND');
  });

  test('It sends a rejected session to the expiry route', async () => {
    vi.mocked(getEquipment).mockRejectedValue(new ApiError('UNAUTHENTICATED', 401));

    await expect(loadEquipment(ID)).rejects.toThrow('NEXT_REDIRECT /session-expired');
  });

  test('It lets other errors reach the error page', async () => {
    vi.mocked(getEquipment).mockRejectedValue(new ApiError('INTERNAL_ERROR', 500));

    await expect(loadEquipment(ID)).rejects.toMatchObject({ code: 'INTERNAL_ERROR' });
    expect(notFound).not.toHaveBeenCalled();
  });
});

describe('loadEquipmentPage', () => {
  test('It asks the backend for 20 per page, zero-based', async () => {
    vi.mocked(listEquipment).mockResolvedValue({
      content: [],
      page: 1,
      size: 20,
      totalElements: 21,
      totalPages: 2,
    });

    await loadEquipmentPage({ q: 'strat', page: 2 });

    expect(listEquipment).toHaveBeenCalledWith({
      q: 'strat',
      type: undefined,
      status: undefined,
      page: 1,
      size: 20,
    });
  });
});
