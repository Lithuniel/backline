import { texts } from '@/shared/messages/texts';

export const CURRENCIES = [
  'EUR',
  'USD',
  'GBP',
  'JPY',
  'AUD',
  'BRL',
  'CAD',
  'CHF',
  'CZK',
  'DKK',
  'HKD',
  'HUF',
  'MXN',
  'NOK',
  'NZD',
  'PHP',
  'PLN',
  'SEK',
] as const;
export type Currency = (typeof CURRENCIES)[number];

export const DEFAULT_CURRENCY: Currency = 'EUR';

export const currencyOptions = CURRENCIES.map((value) => ({
  value,
  label: `${value} · ${texts.currencies[value]}`,
}));

export function currencyOf(value: unknown): Currency {
  return CURRENCIES.find((currency) => currency === value) ?? DEFAULT_CURRENCY;
}
