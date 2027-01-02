import type { EquipmentType } from '@/features/equipment/types';
import type { Currency } from '@/shared/money/currencies';

export type PaidByType = { equipmentType: EquipmentType; count: number; paid: string };
export type PaidByYear = { year: number; count: number; paid: string };
export type PaidWithoutDate = { count: number; paid: string };

export type Dashboard = {
  currency: Currency;
  totalPaid: string;
  instrumentCount: number;
  withoutPriceCount: number;
  notConvertedCount: number;
  approximateRateCount: number;
  converted: boolean;
  latestRateDate: string | null;
  byType: PaidByType[];
  byYear: PaidByYear[];
  withoutDate: PaidWithoutDate | null;
};
