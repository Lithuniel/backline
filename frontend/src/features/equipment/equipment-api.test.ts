// @vitest-environment node
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { getAccessToken } from '@/features/auth/session-cookies';
import {
  changeEquipmentStatus,
  createEquipment,
  deleteEquipment,
  getEquipment,
  listEquipment,
  suggestBrands,
  updateEquipment,
} from '@/features/equipment/equipment-api';
import type { EquipmentFields } from '@/features/equipment/types';
import { backendFetch } from '@/shared/api/backend';
import { ApiError } from '@/shared/api/problem';

vi.mock('@/features/auth/session-cookies', () => ({ getAccessToken: vi.fn() }));
vi.mock('@/shared/api/backend', () => ({ backendFetch: vi.fn() }));

const ID = '0192f5a4-7c1e-7a3b-9d2e-5f6a7b8c9d0e';

const fields: EquipmentFields = {
  equipmentType: 'ELECTRIC_GUITAR',
  brand: 'Fender',
  model: 'Stratocaster',
  serialNumber: null,
  manufactureYear: null,
  countryOfManufacture: null,
  color: null,
  modifications: null,
  distinguishingMarks: null,
  weightKg: null,
  acquisitionType: null,
  acquisitionDate: null,
  acquisitionValue: null,
  acquisitionCurrency: 'EUR',
  acquisitionCondition: null,
  invoiceNumber: null,
  physicalCondition: null,
  usualLocation: null,
  hasCase: false,
  caseNotes: null,
  notes: null,
  stringDetails: null,
};

beforeEach(() => {
  vi.mocked(getAccessToken).mockReset().mockResolvedValue('access-value');
  vi.mocked(backendFetch).mockReset().mockResolvedValue({});
});

function lastCall() {
  const [path, request] = vi.mocked(backendFetch).mock.lastCall ?? [];
  return { path, request };
}

describe('equipment api', () => {
  test('It lists with paging, fixed order and only the filters given', async () => {
    await listEquipment({ q: 'strat & co', type: 'BASS_GUITAR', page: 2, size: 20 });

    const { path, request } = lastCall();
    expect(path).toBe(
      '/api/v1/equipment?page=2&size=20&sort=createdAt%2Cdesc&q=strat+%26+co&type=BASS_GUITAR',
    );
    expect(request).toEqual({ token: 'access-value' });
  });

  test('It gets one equipment by id', async () => {
    await getEquipment(ID);

    expect(lastCall().path).toBe(`/api/v1/equipment/${ID}`);
  });

  test('It creates with POST and the request as body', async () => {
    await createEquipment(fields);

    expect(lastCall()).toEqual({
      path: '/api/v1/equipment',
      request: { method: 'POST', body: fields, token: 'access-value' },
    });
  });

  test('It updates with PUT and the version', async () => {
    await updateEquipment(ID, { ...fields, version: 3 });

    expect(lastCall()).toEqual({
      path: `/api/v1/equipment/${ID}`,
      request: { method: 'PUT', body: { ...fields, version: 3 }, token: 'access-value' },
    });
  });

  test('It changes the status with PATCH', async () => {
    await changeEquipmentStatus(ID, { status: 'STOLEN', version: 1 });

    expect(lastCall()).toEqual({
      path: `/api/v1/equipment/${ID}/status`,
      request: { method: 'PATCH', body: { status: 'STOLEN', version: 1 }, token: 'access-value' },
    });
  });

  test('It deletes with DELETE', async () => {
    await deleteEquipment(ID);

    expect(lastCall()).toEqual({
      path: `/api/v1/equipment/${ID}`,
      request: { method: 'DELETE', token: 'access-value' },
    });
  });

  test('It asks for brand suggestions with the text encoded', async () => {
    await suggestBrands('Gibson&Co');

    expect(lastCall().path).toBe('/api/v1/brands/suggestions?q=Gibson%26Co');
  });

  test.each(['../auth/logout', 'not-a-uuid', `${ID}/status`, ''])(
    'It rejects the id %j as not found without calling the backend',
    async (id) => {
      await expect(getEquipment(id)).rejects.toMatchObject({
        code: 'EQUIPMENT_NOT_FOUND',
        status: 404,
      });
      expect(backendFetch).not.toHaveBeenCalled();
    },
  );

  test('It fails as unauthenticated without a session', async () => {
    vi.mocked(getAccessToken).mockResolvedValue(undefined);

    const result = listEquipment({ page: 0, size: 20 });

    await expect(result).rejects.toBeInstanceOf(ApiError);
    await expect(result).rejects.toMatchObject({ code: 'UNAUTHENTICATED', status: 401 });
    expect(backendFetch).not.toHaveBeenCalled();
  });
});
