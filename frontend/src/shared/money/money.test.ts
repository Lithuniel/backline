import { describe, expect, test } from 'vitest';
import { CURRENCIES, currencyOf, currencyOptions } from '@/shared/money/currencies';
import { formatCompact, formatMoney } from '@/shared/money/format-money';

describe('currencies', () => {
  test('It offers eighteen currencies with their name, euros first', () => {
    expect(new Set(CURRENCIES).size).toBe(18);
    expect(currencyOptions[0]).toEqual({ value: 'EUR', label: 'EUR · Euro' });
  });

  test.each([undefined, '', 'eur', 'ESP', ['USD']])('It falls back to euros for %j', (value) => {
    expect(currencyOf(value)).toBe('EUR');
  });

  test('It accepts a known currency', () => {
    expect(currencyOf('USD')).toBe('USD');
  });
});

describe('formatMoney', () => {
  test('It groups thousands and shows cents only when there are some', () => {
    expect(formatMoney(1800, 'EUR')).toBe('1.800\u00a0€');
    expect(formatMoney('1800.50', 'EUR')).toBe('1.800,50\u00a0€');
    expect(formatMoney('1800.00', 'USD')).toBe('1.800\u00a0US$');
  });

  test('It keeps every digit of a big amount', () => {
    expect(formatMoney('12345678901234567.89', 'EUR')).toBe('12.345.678.901.234.567,89\u00a0€');
  });

  test('It shortens an amount for a narrow chart', () => {
    expect(formatCompact('5432.10')).toBe('5,4\u00a0mil');
  });
});
