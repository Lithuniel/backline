import type { Currency } from '@/shared/money/currencies';

export const EQUIPMENT_TYPES = [
  'ELECTRIC_GUITAR',
  'ACOUSTIC_GUITAR',
  'CLASSICAL_GUITAR',
  'BASS_GUITAR',
] as const;
export type EquipmentType = (typeof EQUIPMENT_TYPES)[number];

export const OWNERSHIP_STATUSES = [
  'OWNED',
  'SOLD',
  'EXCHANGED',
  'GIFTED',
  'STOLEN',
  'LOST',
] as const;
export type OwnershipStatus = (typeof OWNERSHIP_STATUSES)[number];

export const MANUAL_STATUSES = ['OWNED', 'STOLEN', 'LOST'] as const;
export type ManualStatus = (typeof MANUAL_STATUSES)[number];

export const HANDEDNESS_VALUES = ['RIGHT', 'LEFT'] as const;
export type Handedness = (typeof HANDEDNESS_VALUES)[number];

export const ACQUISITION_TYPES = ['PURCHASE', 'EXCHANGE', 'GIFT'] as const;
export type AcquisitionType = (typeof ACQUISITION_TYPES)[number];

export const ACQUISITION_CONDITIONS = ['NEW', 'USED'] as const;
export type AcquisitionCondition = (typeof ACQUISITION_CONDITIONS)[number];

export const PHYSICAL_CONDITIONS = ['NEW', 'GOOD', 'WORN', 'NEEDS_REPAIR'] as const;
export type PhysicalCondition = (typeof PHYSICAL_CONDITIONS)[number];

export const FINISH_TYPES = [
  'NITROCELLULOSE',
  'POLYURETHANE',
  'POLYESTER',
  'OIL',
  'SHELLAC',
  'WAX',
  'UNFINISHED',
  'OTHER',
] as const;
export type FinishType = (typeof FINISH_TYPES)[number];

export const EQUIPMENT_WARNINGS = [
  'DUPLICATE_SERIAL_NUMBER',
  'MANUFACTURE_AFTER_ACQUISITION',
] as const;
export type EquipmentWarning = (typeof EQUIPMENT_WARNINGS)[number];

export type StringDetails = {
  numberOfStrings: number | null;
  handedness: Handedness | null;
  finishType: FinishType | null;
  finishNotes: string | null;
};

export type EquipmentFields = {
  equipmentType: EquipmentType;
  brand: string;
  model: string;
  serialNumber: string | null;
  manufactureYear: number | null;
  countryOfManufacture: string | null;
  color: string | null;
  modifications: string | null;
  distinguishingMarks: string | null;
  weightKg: number | null;
  acquisitionType: AcquisitionType | null;
  acquisitionDate: string | null;
  acquisitionValue: number | null;
  acquisitionCurrency: Currency;
  acquisitionCondition: AcquisitionCondition | null;
  invoiceNumber: string | null;
  physicalCondition: PhysicalCondition | null;
  usualLocation: string | null;
  hasCase: boolean;
  caseNotes: string | null;
  notes: string | null;
  stringDetails: StringDetails | null;
};

export type CreateEquipmentRequest = EquipmentFields;

export type UpdateEquipmentRequest = EquipmentFields & { version: number };

export type StatusChangeRequest = { status: OwnershipStatus; version: number };

export type Equipment = EquipmentFields & {
  id: string;
  ownershipStatus: OwnershipStatus;
  version: number;
  createdAt: string;
  updatedAt: string;
  warnings: string[];
};

export type EquipmentSummary = {
  id: string;
  equipmentType: EquipmentType;
  brand: string;
  model: string;
  manufactureYear: number | null;
  ownershipStatus: OwnershipStatus;
  createdAt: string;
  coverPhotoId: string | null;
};

export type Page<T> = {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
};
