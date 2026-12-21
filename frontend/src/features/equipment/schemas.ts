import { z } from 'zod';
import { texts } from '@/shared/messages/texts';
import {
  type CreateEquipmentRequest,
  EQUIPMENT_TYPES,
  type Equipment,
  HANDEDNESS_VALUES,
  type UpdateEquipmentRequest,
} from './types';

const NAME_MAX_LENGTH = 100;
const SERIAL_MAX_LENGTH = 100;
const COLOR_MAX_LENGTH = 60;
const NOTES_MAX_BYTES = 65_535;
const MIN_YEAR = 1800;
const MIN_STRINGS = 1;
const MAX_STRINGS = 12;

const formText = z
  .preprocess((value) => value ?? '', z.string())
  .transform((value) => value.trim());

const requiredText = (max: number) =>
  formText
    .pipe(z.string().min(1, texts.validation.required))
    .pipe(z.string().max(max, texts.validation.tooLong));

const optionalText = (max: number) =>
  formText.pipe(z.string().max(max, texts.validation.tooLong)).transform((value) => value || null);

const optionalInteger = (min: number, max: number, message: string) =>
  formText
    .pipe(z.string().regex(/^\d*$/, message))
    .transform((value) => (value === '' ? null : Number(value)))
    .refine((value) => value === null || (value >= min && value <= max), message);

const optionalChoice = <T extends string>(values: readonly [T, ...T[]]) =>
  formText.pipe(z.union([z.literal(''), z.enum(values)])).transform((value) => value || null);

function fitsInText(value: string): boolean {
  return new TextEncoder().encode(value).length <= NOTES_MAX_BYTES;
}

export function equipmentFormSchema(currentYear: number) {
  return z.object({
    equipmentType: formText.pipe(z.enum(EQUIPMENT_TYPES, texts.validation.required)),
    brand: requiredText(NAME_MAX_LENGTH),
    model: requiredText(NAME_MAX_LENGTH),
    serialNumber: optionalText(SERIAL_MAX_LENGTH),
    manufactureYear: optionalInteger(
      MIN_YEAR,
      currentYear,
      texts.validation.yearRange(currentYear),
    ),
    color: optionalText(COLOR_MAX_LENGTH),
    numberOfStrings: optionalInteger(MIN_STRINGS, MAX_STRINGS, texts.validation.stringsRange),
    handedness: optionalChoice(HANDEDNESS_VALUES),
    notes: formText
      .refine(fitsInText, texts.validation.tooLong)
      .transform((value) => value || null),
  });
}

export type EquipmentFormData = z.output<ReturnType<typeof equipmentFormSchema>>;

export const EQUIPMENT_FORM_FIELDS = [
  'equipmentType',
  'brand',
  'model',
  'serialNumber',
  'manufactureYear',
  'color',
  'numberOfStrings',
  'handedness',
  'notes',
] as const;
export type EquipmentFormField = (typeof EQUIPMENT_FORM_FIELDS)[number];

export function toCreateRequest(form: EquipmentFormData): CreateEquipmentRequest {
  return {
    equipmentType: form.equipmentType,
    brand: form.brand,
    model: form.model,
    serialNumber: form.serialNumber,
    manufactureYear: form.manufactureYear,
    countryOfManufacture: null,
    color: form.color,
    modifications: null,
    distinguishingMarks: null,
    weightKg: null,
    acquisitionType: null,
    acquisitionDate: null,
    acquisitionValue: null,
    acquisitionCondition: null,
    invoiceNumber: null,
    physicalCondition: null,
    usualLocation: null,
    hasCase: false,
    caseNotes: null,
    notes: form.notes,
    stringDetails: {
      numberOfStrings: form.numberOfStrings,
      handedness: form.handedness,
      finishType: null,
      finishNotes: null,
    },
  };
}

export function toUpdateRequest(
  current: Equipment,
  form: EquipmentFormData,
  version: number,
): UpdateEquipmentRequest {
  return {
    equipmentType: form.equipmentType,
    brand: form.brand,
    model: form.model,
    serialNumber: form.serialNumber,
    manufactureYear: form.manufactureYear,
    countryOfManufacture: current.countryOfManufacture,
    color: form.color,
    modifications: current.modifications,
    distinguishingMarks: current.distinguishingMarks,
    weightKg: current.weightKg,
    acquisitionType: current.acquisitionType,
    acquisitionDate: current.acquisitionDate,
    acquisitionValue: current.acquisitionValue,
    acquisitionCondition: current.acquisitionCondition,
    invoiceNumber: current.invoiceNumber,
    physicalCondition: current.physicalCondition,
    usualLocation: current.usualLocation,
    hasCase: current.hasCase,
    caseNotes: current.caseNotes,
    notes: form.notes,
    stringDetails: {
      numberOfStrings: form.numberOfStrings,
      handedness: form.handedness,
      finishType: current.stringDetails?.finishType ?? null,
      finishNotes: current.stringDetails?.finishNotes ?? null,
    },
    version,
  };
}

export function toFormValues(equipment: Equipment): Partial<Record<EquipmentFormField, string>> {
  return {
    equipmentType: equipment.equipmentType,
    brand: equipment.brand,
    model: equipment.model,
    serialNumber: equipment.serialNumber ?? '',
    manufactureYear: equipment.manufactureYear?.toString() ?? '',
    color: equipment.color ?? '',
    numberOfStrings: equipment.stringDetails?.numberOfStrings?.toString() ?? '',
    handedness: equipment.stringDetails?.handedness ?? '',
    notes: equipment.notes ?? '',
  };
}

export function formFieldOf(backendField: string): EquipmentFormField | undefined {
  const name = backendField.startsWith('stringDetails.')
    ? backendField.slice('stringDetails.'.length)
    : backendField;
  return EQUIPMENT_FORM_FIELDS.find((field) => field === name);
}
