// @vitest-environment node
import { redirect } from 'next/navigation';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { endRejectedSession } from '@/features/auth/session-end';
import {
  changeStatusAction,
  createEquipmentAction,
  deleteEquipmentAction,
  suggestBrandsAction,
  updateEquipmentAction,
} from '@/features/equipment/actions';
import {
  changeEquipmentStatus,
  createEquipment,
  deleteEquipment,
  getEquipment,
  suggestBrands,
  updateEquipment,
} from '@/features/equipment/equipment-api';
import type { Equipment } from '@/features/equipment/types';
import { ApiError, networkError } from '@/shared/api/problem';

vi.mock('next/navigation', () => ({
  redirect: vi.fn((path: string) => {
    throw new Error(`NEXT_REDIRECT ${path}`);
  }),
}));
vi.mock('@/features/auth/session-end', () => ({
  endRejectedSession: vi.fn(() => {
    throw new Error('NEXT_REDIRECT /login');
  }),
}));
vi.mock('@/features/equipment/equipment-api', () => ({
  changeEquipmentStatus: vi.fn(),
  createEquipment: vi.fn(),
  deleteEquipment: vi.fn(),
  getEquipment: vi.fn(),
  suggestBrands: vi.fn(),
  updateEquipment: vi.fn(),
}));

const ID = '0192f5a4-7c1e-7a3b-9d2e-5f6a7b8c9d0e';

function equipment(overrides: Partial<Equipment> = {}): Equipment {
  return {
    id: ID,
    equipmentType: 'ELECTRIC_GUITAR',
    brand: 'Gibson',
    model: 'Les Paul',
    serialNumber: null,
    manufactureYear: null,
    countryOfManufacture: null,
    color: null,
    modifications: null,
    distinguishingMarks: null,
    weightKg: null,
    acquisitionType: null,
    acquisitionDate: null,
    acquisitionValue: 2500,
    acquisitionCondition: null,
    invoiceNumber: null,
    physicalCondition: null,
    usualLocation: null,
    hasCase: false,
    caseNotes: null,
    notes: null,
    stringDetails: null,
    ownershipStatus: 'OWNED',
    version: 2,
    createdAt: '2026-12-01T10:00:00Z',
    updatedAt: '2026-12-01T10:00:00Z',
    warnings: [],
    ...overrides,
  };
}

function form(fields: Record<string, string>): FormData {
  const data = new FormData();
  for (const [name, value] of Object.entries(fields)) {
    data.set(name, value);
  }
  return data;
}

const validFields = { equipmentType: 'ELECTRIC_GUITAR', brand: 'Gibson', model: 'Les Paul' };

beforeEach(() => {
  vi.mocked(createEquipment).mockReset();
  vi.mocked(updateEquipment).mockReset();
  vi.mocked(getEquipment).mockReset();
  vi.mocked(changeEquipmentStatus).mockReset();
  vi.mocked(deleteEquipment).mockReset();
  vi.mocked(suggestBrands).mockReset();
  vi.mocked(redirect).mockClear();
  vi.mocked(endRejectedSession).mockClear();
});

describe('createEquipmentAction', () => {
  test('It creates and opens the new equipment', async () => {
    vi.mocked(createEquipment).mockResolvedValue(equipment());

    await expect(createEquipmentAction({}, form(validFields))).rejects.toThrow(
      `NEXT_REDIRECT /equipment/${ID}`,
    );
    expect(createEquipment).toHaveBeenCalledWith(
      expect.objectContaining({ brand: 'Gibson', model: 'Les Paul' }),
    );
  });

  test('It passes the warnings to the detail page without blocking', async () => {
    vi.mocked(createEquipment).mockResolvedValue(
      equipment({ warnings: ['DUPLICATE_SERIAL_NUMBER'] }),
    );

    await expect(createEquipmentAction({}, form(validFields))).rejects.toThrow(
      `NEXT_REDIRECT /equipment/${ID}?warning=DUPLICATE_SERIAL_NUMBER`,
    );
  });

  test('It returns field errors without calling the backend', async () => {
    const state = await createEquipmentAction({}, form({ brand: 'Gibson' }));

    expect(state.fieldErrors).toEqual({
      equipmentType: 'Este campo es obligatorio.',
      model: 'Este campo es obligatorio.',
    });
    expect(state.values).toEqual({ brand: 'Gibson' });
    expect(createEquipment).not.toHaveBeenCalled();
  });

  test('It maps backend field errors to the form fields', async () => {
    vi.mocked(createEquipment).mockRejectedValue(
      new ApiError('VALIDATION_ERROR', 400, {
        'stringDetails.numberOfStrings': 'must be less than or equal to 12',
        acquisitionValue: 'must be positive',
      }),
    );

    const state = await createEquipmentAction({}, form(validFields));

    expect(state).toEqual({
      message: 'Revisa los campos marcados.',
      fieldErrors: { numberOfStrings: 'El valor no es válido.' },
      values: validFields,
    });
  });

  test('It shows a network error in Spanish and keeps what was written', async () => {
    vi.mocked(createEquipment).mockRejectedValue(networkError());

    const state = await createEquipmentAction({}, form(validFields));

    expect(state.message).toBe('No se ha podido conectar con el servidor. Inténtalo de nuevo.');
    expect(state.values).toEqual(validFields);
  });

  test('It ends the session when the backend rejects the token', async () => {
    vi.mocked(createEquipment).mockRejectedValue(new ApiError('UNAUTHENTICATED', 401));

    await expect(createEquipmentAction({}, form(validFields))).rejects.toThrow(
      'NEXT_REDIRECT /login',
    );
    expect(endRejectedSession).toHaveBeenCalledTimes(1);
  });

  test('It does not hide unexpected errors', async () => {
    vi.mocked(createEquipment).mockRejectedValue(new TypeError('boom'));

    await expect(createEquipmentAction({}, form(validFields))).rejects.toThrow('boom');
  });
});

describe('updateEquipmentAction', () => {
  test('It updates with the version of the form and keeps the hidden fields', async () => {
    vi.mocked(getEquipment).mockResolvedValue(equipment({ version: 3 }));
    vi.mocked(updateEquipment).mockResolvedValue(equipment({ version: 4 }));

    await expect(
      updateEquipmentAction(ID, {}, form({ ...validFields, model: 'Custom', version: '2' })),
    ).rejects.toThrow(`NEXT_REDIRECT /equipment/${ID}?saved=1`);
    expect(updateEquipment).toHaveBeenCalledWith(
      ID,
      expect.objectContaining({ model: 'Custom', version: 2, acquisitionValue: 2500 }),
    );
  });

  test('It reloads the version on a conflict and keeps what was written', async () => {
    vi.mocked(getEquipment)
      .mockResolvedValueOnce(equipment({ version: 3 }))
      .mockResolvedValueOnce(equipment({ version: 3 }));
    vi.mocked(updateEquipment).mockRejectedValue(new ApiError('VERSION_CONFLICT', 409));
    const values = { ...validFields, model: 'Custom' };

    const state = await updateEquipmentAction(ID, {}, form({ ...values, version: '2' }));

    expect(state).toEqual({
      conflict: true,
      message:
        'Los datos de este equipo se han actualizado en otra sesión. Hemos cargado los datos actuales y conservado lo que has escrito: revísalo y guarda de nuevo.',
      values,
      version: 3,
    });
  });

  test('It keeps the reloaded version when the next attempt is invalid', async () => {
    const state = await updateEquipmentAction(
      ID,
      { conflict: true, version: 3 },
      form({ ...validFields, brand: '', version: '3' }),
    );

    expect(state).toMatchObject({
      conflict: true,
      version: 3,
      fieldErrors: { brand: 'Este campo es obligatorio.' },
    });
    expect(updateEquipment).not.toHaveBeenCalled();
  });

  test('It does not call the backend without a valid version', async () => {
    await updateEquipmentAction(ID, {}, form({ ...validFields, version: 'x' }));

    expect(getEquipment).not.toHaveBeenCalled();
  });
});

describe('changeStatusAction', () => {
  test('It changes to a manual status and shows the detail', async () => {
    await expect(changeStatusAction(ID, 2, 'STOLEN')).rejects.toThrow(
      `NEXT_REDIRECT /equipment/${ID}?saved=1`,
    );
    expect(changeEquipmentStatus).toHaveBeenCalledWith(ID, { status: 'STOLEN', version: 2 });
  });

  test.each(['SOLD', 'EXCHANGED', 'GIFTED', 'BROKEN'])(
    'It refuses %s without calling the backend',
    async (status) => {
      await expect(changeStatusAction(ID, 2, status)).rejects.toThrow(
        `NEXT_REDIRECT /equipment/${ID}?error=INVALID_STATUS_TRANSITION`,
      );
      expect(changeEquipmentStatus).not.toHaveBeenCalled();
    },
  );

  test('It shows the backend error code on the detail page', async () => {
    vi.mocked(changeEquipmentStatus).mockRejectedValue(new ApiError('VERSION_CONFLICT', 409));

    await expect(changeStatusAction(ID, 1, 'LOST')).rejects.toThrow(
      `NEXT_REDIRECT /equipment/${ID}?error=VERSION_CONFLICT`,
    );
  });
});

describe('deleteEquipmentAction', () => {
  test('It deletes and goes back to the list', async () => {
    await expect(deleteEquipmentAction(ID)).rejects.toThrow('NEXT_REDIRECT /');
    expect(deleteEquipment).toHaveBeenCalledWith(ID);
  });

  test('It goes back to the list when the equipment no longer exists', async () => {
    vi.mocked(deleteEquipment).mockRejectedValue(new ApiError('EQUIPMENT_NOT_FOUND', 404));

    await expect(deleteEquipmentAction(ID)).rejects.toThrow('NEXT_REDIRECT /');
  });

  test('It ends the session when the backend rejects the token', async () => {
    vi.mocked(deleteEquipment).mockRejectedValue(new ApiError('UNAUTHENTICATED', 401));

    await expect(deleteEquipmentAction(ID)).rejects.toThrow('NEXT_REDIRECT /login');
  });
});

describe('suggestBrandsAction', () => {
  test('It returns the backend suggestions for the trimmed text', async () => {
    vi.mocked(suggestBrands).mockResolvedValue(['Gibson', 'Gretsch']);

    await expect(suggestBrandsAction(' G ')).resolves.toEqual(['Gibson', 'Gretsch']);
    expect(suggestBrands).toHaveBeenCalledWith('G');
  });

  test.each(['', '   ', 'x'.repeat(101)])('It does not ask the backend for %j', async (query) => {
    await expect(suggestBrandsAction(query)).resolves.toEqual([]);
    expect(suggestBrands).not.toHaveBeenCalled();
  });

  test('It returns no suggestions when the backend fails', async () => {
    vi.mocked(suggestBrands).mockRejectedValue(networkError());

    await expect(suggestBrandsAction('Fen')).resolves.toEqual([]);
  });
});
