import { describe, expect, test } from 'vitest';
import { fieldErrorsOf } from '@/features/auth/schemas';
import {
  type EquipmentFormData,
  equipmentFormSchema,
  formFieldOf,
  toCreateRequest,
  toFormValues,
  toUpdateRequest,
} from '@/features/equipment/schemas';
import type { Equipment } from '@/features/equipment/types';

const schema = equipmentFormSchema(2026);

const validInput = {
  equipmentType: 'ELECTRIC_GUITAR',
  brand: ' Gibson ',
  model: 'Les Paul Standard',
  serialNumber: '',
  manufactureYear: '',
  color: '',
  numberOfStrings: '',
  handedness: '',
  notes: '',
};

function errorsFor(input: Record<string, unknown>) {
  const result = schema.safeParse(input);
  return result.success ? {} : fieldErrorsOf(result.error);
}

describe('equipmentFormSchema', () => {
  test('It accepts the minimum: type, brand and model, with empty texts as null', () => {
    expect(schema.parse(validInput)).toEqual({
      equipmentType: 'ELECTRIC_GUITAR',
      brand: 'Gibson',
      model: 'Les Paul Standard',
      serialNumber: null,
      manufactureYear: null,
      color: null,
      numberOfStrings: null,
      handedness: null,
      notes: null,
    });
  });

  test('It converts numbers and keeps the optional values', () => {
    const form = schema.parse({
      ...validInput,
      serialNumber: ' 9 0123 ',
      manufactureYear: '1959',
      numberOfStrings: '6',
      handedness: 'LEFT',
      color: 'Honeyburst',
    });

    expect(form).toMatchObject({
      serialNumber: '9 0123',
      manufactureYear: 1959,
      numberOfStrings: 6,
      handedness: 'LEFT',
      color: 'Honeyburst',
    });
  });

  test('It requires type, brand and model', () => {
    expect(errorsFor({ ...validInput, equipmentType: '', brand: '  ', model: '' })).toEqual({
      equipmentType: 'Este campo es obligatorio.',
      brand: 'Este campo es obligatorio.',
      model: 'Este campo es obligatorio.',
    });
  });

  test('It rejects an unknown type', () => {
    expect(errorsFor({ ...validInput, equipmentType: 'AMPLIFIER' })).toEqual({
      equipmentType: 'Este campo es obligatorio.',
    });
  });

  test.each(['1799', '2027', '19a9', '-1950', '1959.5'])('It rejects the year %j', (year) => {
    expect(errorsFor({ ...validInput, manufactureYear: year })).toEqual({
      manufactureYear: 'Escribe un año entre 1800 y 2026.',
    });
  });

  test.each(['0', '13', 'six'])('It rejects %j strings', (strings) => {
    expect(errorsFor({ ...validInput, numberOfStrings: strings })).toEqual({
      numberOfStrings: 'Escribe un número entre 1 y 12.',
    });
  });

  test('It rejects texts longer than the backend columns', () => {
    expect(errorsFor({ ...validInput, brand: 'b'.repeat(101), color: 'c'.repeat(61) })).toEqual({
      brand: 'El texto es demasiado largo.',
      color: 'El texto es demasiado largo.',
    });
  });

  test('It measures notes in bytes, as the TEXT column', () => {
    expect(errorsFor({ ...validInput, notes: 'ñ'.repeat(32_768) })).toEqual({
      notes: 'El texto es demasiado largo.',
    });
  });

  test('It rejects an unknown handedness', () => {
    expect(errorsFor({ ...validInput, handedness: 'BOTH' })).toHaveProperty('handedness');
  });

  test('It treats missing fields as empty', () => {
    expect(errorsFor({})).toEqual({
      equipmentType: 'Este campo es obligatorio.',
      brand: 'Este campo es obligatorio.',
      model: 'Este campo es obligatorio.',
    });
  });
});

const form: EquipmentFormData = {
  equipmentType: 'BASS_GUITAR',
  brand: 'Fender',
  model: 'Precision',
  serialNumber: 'S123',
  manufactureYear: 1978,
  color: 'Black',
  numberOfStrings: 4,
  handedness: 'RIGHT',
  notes: null,
};

describe('toCreateRequest', () => {
  test('It always sends string details and leaves the other fields empty', () => {
    const request = toCreateRequest(form);

    expect(request.stringDetails).toEqual({
      numberOfStrings: 4,
      handedness: 'RIGHT',
      finishType: null,
      finishNotes: null,
    });
    expect(request).toMatchObject({ brand: 'Fender', hasCase: false, acquisitionValue: null });
  });
});

describe('toUpdateRequest', () => {
  const current: Equipment = {
    ...toCreateRequest(form),
    id: '0192f5a4-7c1e-7a3b-9d2e-5f6a7b8c9d0e',
    acquisitionValue: 1200,
    usualLocation: 'Local de ensayo',
    hasCase: true,
    caseNotes: 'Estuche G&G',
    stringDetails: {
      numberOfStrings: 4,
      handedness: 'RIGHT',
      finishType: 'NITROCELLULOSE',
      finishNotes: 'Relic',
    },
    ownershipStatus: 'OWNED',
    version: 7,
    createdAt: '2026-12-01T10:00:00Z',
    updatedAt: '2026-12-02T10:00:00Z',
    warnings: [],
  };

  test('It keeps the fields the form does not show', () => {
    const request = toUpdateRequest(current, { ...form, model: 'Jazz Bass' }, 5);

    expect(request).toMatchObject({
      model: 'Jazz Bass',
      acquisitionValue: 1200,
      usualLocation: 'Local de ensayo',
      hasCase: true,
      caseNotes: 'Estuche G&G',
      stringDetails: { finishType: 'NITROCELLULOSE', finishNotes: 'Relic' },
    });
  });

  test('It sends the version the user edited, not the current one', () => {
    expect(toUpdateRequest(current, form, 5).version).toBe(5);
  });
});

describe('formFieldOf', () => {
  test('It maps backend fields to form fields', () => {
    expect(formFieldOf('brand')).toBe('brand');
    expect(formFieldOf('stringDetails.numberOfStrings')).toBe('numberOfStrings');
  });

  test('It ignores fields the form does not have', () => {
    expect(formFieldOf('acquisitionValue')).toBeUndefined();
    expect(formFieldOf('__proto__')).toBeUndefined();
  });
});

describe('toFormValues', () => {
  test('It turns an equipment into the strings of the edit form', () => {
    const equipment: Equipment = {
      ...toCreateRequest(form),
      id: '0192f5a4-7c1e-7a3b-9d2e-5f6a7b8c9d0e',
      color: null,
      ownershipStatus: 'OWNED',
      version: 1,
      createdAt: '2026-12-01T10:00:00Z',
      updatedAt: '2026-12-01T10:00:00Z',
      warnings: [],
    };

    expect(toFormValues(equipment)).toEqual({
      equipmentType: 'BASS_GUITAR',
      brand: 'Fender',
      model: 'Precision',
      serialNumber: 'S123',
      manufactureYear: '1978',
      color: '',
      numberOfStrings: '4',
      handedness: 'RIGHT',
      notes: '',
    });
  });
});
