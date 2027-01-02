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

const schema = equipmentFormSchema('2026-12-31');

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

const emptyExtras = {
  physicalCondition: null,
  finishType: null,
  finishNotes: null,
  weightKg: null,
  usualLocation: null,
  hasCase: false,
  caseNotes: null,
  modifications: null,
  distinguishingMarks: null,
  acquisitionType: null,
  acquisitionDate: null,
  acquisitionValue: null,
  acquisitionCurrency: 'EUR',
  acquisitionCondition: null,
  invoiceNumber: null,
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
      countryOfManufacture: null,
      notes: null,
      ...emptyExtras,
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

  test('It reads every detail and acquisition field', () => {
    const form = schema.parse({
      ...validInput,
      countryOfManufacture: 'Japón',
      physicalCondition: 'WORN',
      finishType: 'NITROCELLULOSE',
      finishNotes: 'Relic',
      weightKg: '3,85',
      usualLocation: ' Casa ',
      hasCase: 'on',
      caseNotes: 'Estuche marrón',
      modifications: 'Pastillas',
      distinguishingMarks: 'Golpe en la pala',
      acquisitionType: 'PURCHASE',
      acquisitionDate: '2021-03-12',
      acquisitionValue: '1.800',
      acquisitionCurrency: 'USD',
      acquisitionCondition: 'USED',
      invoiceNumber: 'F-12',
    });

    expect(form).toMatchObject({
      countryOfManufacture: 'Japón',
      physicalCondition: 'WORN',
      finishType: 'NITROCELLULOSE',
      finishNotes: 'Relic',
      weightKg: 3.85,
      usualLocation: 'Casa',
      hasCase: true,
      caseNotes: 'Estuche marrón',
      modifications: 'Pastillas',
      distinguishingMarks: 'Golpe en la pala',
      acquisitionType: 'PURCHASE',
      acquisitionDate: '2021-03-12',
      acquisitionValue: 1800,
      acquisitionCurrency: 'USD',
      acquisitionCondition: 'USED',
      invoiceNumber: 'F-12',
    });
  });

  test('It drops the case notes when there is no case', () => {
    const form = schema.parse({ ...validInput, hasCase: '', caseNotes: 'Estuche marrón' });

    expect(form).toMatchObject({ hasCase: false, caseNotes: null });
  });

  test.each(['0', '-1', '1000', '3.800', '3,855', 'mucho'])(
    'It rejects the weight %j',
    (weight) => {
      expect(errorsFor({ ...validInput, weightKg: weight })).toEqual({
        weightKg: 'Escribe un peso entre 0,01 y 999,99, con dos decimales como máximo.',
      });
    },
  );

  test.each(['0', '9.999.999.999,99'])('It accepts the amount %j', (amount) => {
    expect(errorsFor({ ...validInput, acquisitionValue: amount })).toEqual({});
  });

  test.each(['-1', '10000000000', '1800 €', '1,800.50'])('It rejects the amount %j', (amount) => {
    expect(errorsFor({ ...validInput, acquisitionValue: amount })).toEqual({
      acquisitionValue: 'Escribe un importe como 1800 o 1.800,50, sin el símbolo de la moneda.',
    });
  });

  test.each(['1800-01-01', '2026-12-31'])('It accepts the date %j', (date) => {
    expect(errorsFor({ ...validInput, acquisitionDate: date })).toEqual({});
  });

  test.each(['1799-12-31', '2027-01-01', '2026-02-30', '12/03/2021'])(
    'It rejects the date %j',
    (date) => {
      expect(errorsFor({ ...validInput, acquisitionDate: date })).toEqual({
        acquisitionDate: 'Elige una fecha entre 1800 y hoy.',
      });
    },
  );

  test('It rejects an unknown currency', () => {
    expect(errorsFor({ ...validInput, acquisitionCurrency: 'ESP' })).toEqual({
      acquisitionCurrency: 'El valor no es válido.',
    });
  });

  test('It rejects details longer than the backend columns', () => {
    const errors = errorsFor({
      ...validInput,
      countryOfManufacture: 'p'.repeat(61),
      finishNotes: 'n'.repeat(256),
      usualLocation: 'u'.repeat(101),
      hasCase: 'on',
      caseNotes: 'e'.repeat(256),
      modifications: 'ñ'.repeat(32_768),
      distinguishingMarks: 'ñ'.repeat(32_768),
      invoiceNumber: 'f'.repeat(61),
    });

    expect(Object.keys(errors).sort()).toEqual([
      'caseNotes',
      'countryOfManufacture',
      'distinguishingMarks',
      'finishNotes',
      'invoiceNumber',
      'modifications',
      'usualLocation',
    ]);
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
  countryOfManufacture: 'Estados Unidos',
  color: 'Black',
  numberOfStrings: 4,
  handedness: 'RIGHT',
  notes: null,
  physicalCondition: 'GOOD',
  finishType: 'NITROCELLULOSE',
  finishNotes: 'Relic',
  weightKg: 4.1,
  usualLocation: 'Local de ensayo',
  hasCase: true,
  caseNotes: 'Estuche G&G',
  modifications: 'Puente nuevo',
  distinguishingMarks: 'Quemadura en la pala',
  acquisitionType: 'EXCHANGE',
  acquisitionDate: '2020-05-06',
  acquisitionValue: 1200.5,
  acquisitionCurrency: 'GBP',
  acquisitionCondition: 'USED',
  invoiceNumber: 'F-7',
};

describe('toCreateRequest', () => {
  test('It sends every field, with the finish inside the string details', () => {
    const { numberOfStrings, handedness, finishType, finishNotes, ...common } = form;

    expect(toCreateRequest(form)).toEqual({
      ...common,
      stringDetails: { numberOfStrings, handedness, finishType, finishNotes },
    });
  });
});

describe('toUpdateRequest', () => {
  test('It adds the version the user edited', () => {
    expect(toUpdateRequest(form, 5)).toEqual({ ...toCreateRequest(form), version: 5 });
  });
});

describe('formFieldOf', () => {
  test('It maps backend fields to form fields', () => {
    expect(formFieldOf('brand')).toBe('brand');
    expect(formFieldOf('acquisitionValue')).toBe('acquisitionValue');
    expect(formFieldOf('stringDetails.numberOfStrings')).toBe('numberOfStrings');
    expect(formFieldOf('stringDetails.finishNotes')).toBe('finishNotes');
  });

  test('It ignores fields the form does not have', () => {
    expect(formFieldOf('ownershipStatus')).toBeUndefined();
    expect(formFieldOf('__proto__')).toBeUndefined();
  });
});

describe('toFormValues', () => {
  const equipment: Equipment = {
    ...toCreateRequest(form),
    id: '0192f5a4-7c1e-7a3b-9d2e-5f6a7b8c9d0e',
    ownershipStatus: 'OWNED',
    version: 1,
    createdAt: '2026-12-01T10:00:00Z',
    updatedAt: '2026-12-01T10:00:00Z',
    warnings: [],
  };

  test('It writes numbers with a decimal comma', () => {
    expect(toFormValues(equipment)).toMatchObject({
      weightKg: '4,1',
      acquisitionValue: '1200,5',
      acquisitionCurrency: 'GBP',
    });
  });

  test('It reads back the same data when nothing changes', () => {
    expect(schema.parse(toFormValues(equipment))).toEqual(form);
  });

  test('It reads back an equipment with only the minimum', () => {
    const minimum = schema.parse(validInput);

    expect(schema.parse(toFormValues({ ...equipment, ...toCreateRequest(minimum) }))).toEqual(
      minimum,
    );
  });
});
