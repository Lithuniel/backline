import { z } from 'zod';
import { texts } from '@/shared/messages/texts';
import { CURRENCIES, DEFAULT_CURRENCY } from '@/shared/money/currencies';
import { decimalInput, parseDecimal } from './formats';
import {
  ACQUISITION_CONDITIONS,
  ACQUISITION_TYPES,
  type CreateEquipmentRequest,
  EQUIPMENT_TYPES,
  type Equipment,
  FINISH_TYPES,
  HANDEDNESS_VALUES,
  PHYSICAL_CONDITIONS,
  type UpdateEquipmentRequest,
} from './types';

const NAME_MAX_LENGTH = 100;
const SERIAL_MAX_LENGTH = 100;
const COUNTRY_MAX_LENGTH = 60;
const COLOR_MAX_LENGTH = 60;
const LOCATION_MAX_LENGTH = 100;
const INVOICE_MAX_LENGTH = 60;
const SHORT_NOTES_MAX_LENGTH = 255;
const LONG_TEXT_MAX_BYTES = 65_535;
const MIN_YEAR = 1800;
const MIN_DATE = '1800-01-01';
const MIN_WEIGHT = 0.01;
const MAX_WEIGHT = 999.99;
const MAX_AMOUNT = 9_999_999_999.99;
const CHECKED = 'on';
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

const optionalDecimal = (min: number, max: number, message: string) =>
  formText.transform((value, context) => {
    if (value === '') {
      return null;
    }
    const number = parseDecimal(value);
    if (number === undefined || number < min || number > max) {
      context.addIssue({ code: 'custom', message });
      return z.NEVER;
    }
    return number;
  });

const optionalDate = (today: string) =>
  formText
    .pipe(z.literal('').or(z.iso.date(texts.validation.dateRange)))
    .refine(
      (value) => value === '' || (value >= MIN_DATE && value <= today),
      texts.validation.dateRange,
    )
    .transform((value) => value || null);

const checkbox = formText.transform((value) => value === CHECKED);

function fitsInText(value: string): boolean {
  return new TextEncoder().encode(value).length <= LONG_TEXT_MAX_BYTES;
}

const optionalLongText = formText
  .refine(fitsInText, texts.validation.tooLong)
  .transform((value) => value || null);

export function equipmentFormSchema(today: string) {
  const currentYear = Number(today.slice(0, 4));
  return z
    .object({
      equipmentType: formText.pipe(z.enum(EQUIPMENT_TYPES, texts.validation.required)),
      brand: requiredText(NAME_MAX_LENGTH),
      model: requiredText(NAME_MAX_LENGTH),
      serialNumber: optionalText(SERIAL_MAX_LENGTH),
      manufactureYear: optionalInteger(
        MIN_YEAR,
        currentYear,
        texts.validation.yearRange(currentYear),
      ),
      countryOfManufacture: optionalText(COUNTRY_MAX_LENGTH),
      color: optionalText(COLOR_MAX_LENGTH),
      numberOfStrings: optionalInteger(MIN_STRINGS, MAX_STRINGS, texts.validation.stringsRange),
      handedness: optionalChoice(HANDEDNESS_VALUES),
      notes: optionalLongText,
      physicalCondition: optionalChoice(PHYSICAL_CONDITIONS),
      finishType: optionalChoice(FINISH_TYPES),
      finishNotes: optionalText(SHORT_NOTES_MAX_LENGTH),
      weightKg: optionalDecimal(MIN_WEIGHT, MAX_WEIGHT, texts.validation.weightRange),
      usualLocation: optionalText(LOCATION_MAX_LENGTH),
      hasCase: checkbox,
      caseNotes: optionalText(SHORT_NOTES_MAX_LENGTH),
      modifications: optionalLongText,
      distinguishingMarks: optionalLongText,
      acquisitionType: optionalChoice(ACQUISITION_TYPES),
      acquisitionDate: optionalDate(today),
      acquisitionValue: optionalDecimal(0, MAX_AMOUNT, texts.validation.amount),
      acquisitionCurrency: formText
        .transform((value) => value || DEFAULT_CURRENCY)
        .pipe(z.enum(CURRENCIES, texts.validation.invalid)),
      acquisitionCondition: optionalChoice(ACQUISITION_CONDITIONS),
      invoiceNumber: optionalText(INVOICE_MAX_LENGTH),
    })
    .transform((form) => ({ ...form, caseNotes: form.hasCase ? form.caseNotes : null }));
}

export type EquipmentFormData = z.output<ReturnType<typeof equipmentFormSchema>>;

export const DETAILS_FIELDS = [
  'physicalCondition',
  'finishType',
  'finishNotes',
  'weightKg',
  'usualLocation',
  'hasCase',
  'caseNotes',
  'modifications',
  'distinguishingMarks',
] as const;

export const ACQUISITION_FIELDS = [
  'acquisitionType',
  'acquisitionDate',
  'acquisitionValue',
  'acquisitionCondition',
  'invoiceNumber',
] as const;

export const EQUIPMENT_FORM_FIELDS = [
  'equipmentType',
  'brand',
  'model',
  'serialNumber',
  'manufactureYear',
  'countryOfManufacture',
  'color',
  'numberOfStrings',
  'handedness',
  'notes',
  ...DETAILS_FIELDS,
  ...ACQUISITION_FIELDS,
  'acquisitionCurrency',
] as const;
export type EquipmentFormField = (typeof EQUIPMENT_FORM_FIELDS)[number];

export function toCreateRequest(form: EquipmentFormData): CreateEquipmentRequest {
  const { numberOfStrings, handedness, finishType, finishNotes, ...fields } = form;
  return { ...fields, stringDetails: { numberOfStrings, handedness, finishType, finishNotes } };
}

export function toUpdateRequest(form: EquipmentFormData, version: number): UpdateEquipmentRequest {
  return { ...toCreateRequest(form), version };
}

export function toFormValues(equipment: Equipment): Record<EquipmentFormField, string> {
  return {
    equipmentType: equipment.equipmentType,
    brand: equipment.brand,
    model: equipment.model,
    serialNumber: equipment.serialNumber ?? '',
    manufactureYear: equipment.manufactureYear?.toString() ?? '',
    countryOfManufacture: equipment.countryOfManufacture ?? '',
    color: equipment.color ?? '',
    numberOfStrings: equipment.stringDetails?.numberOfStrings?.toString() ?? '',
    handedness: equipment.stringDetails?.handedness ?? '',
    notes: equipment.notes ?? '',
    physicalCondition: equipment.physicalCondition ?? '',
    finishType: equipment.stringDetails?.finishType ?? '',
    finishNotes: equipment.stringDetails?.finishNotes ?? '',
    weightKg: decimalInput(equipment.weightKg),
    usualLocation: equipment.usualLocation ?? '',
    hasCase: equipment.hasCase ? CHECKED : '',
    caseNotes: equipment.caseNotes ?? '',
    modifications: equipment.modifications ?? '',
    distinguishingMarks: equipment.distinguishingMarks ?? '',
    acquisitionType: equipment.acquisitionType ?? '',
    acquisitionDate: equipment.acquisitionDate ?? '',
    acquisitionValue: decimalInput(equipment.acquisitionValue),
    acquisitionCurrency: equipment.acquisitionCurrency,
    acquisitionCondition: equipment.acquisitionCondition ?? '',
    invoiceNumber: equipment.invoiceNumber ?? '',
  };
}

export function formFieldOf(backendField: string): EquipmentFormField | undefined {
  const name = backendField.startsWith('stringDetails.')
    ? backendField.slice('stringDetails.'.length)
    : backendField;
  return EQUIPMENT_FORM_FIELDS.find((field) => field === name);
}
