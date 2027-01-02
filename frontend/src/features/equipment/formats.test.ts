import { describe, expect, test } from 'vitest';
import {
  decimalInput,
  formatDate,
  formatEuros,
  formatKilos,
  parseDecimal,
  todayInSpain,
} from '@/features/equipment/formats';

describe('parseDecimal', () => {
  test.each([
    ['1800', 1800],
    ['1.800', 1800],
    ['1800,50', 1800.5],
    ['1800.50', 1800.5],
    ['1.800,50', 1800.5],
    ['12.345.678', 12345678],
    ['3,8', 3.8],
    ['3.8', 3.8],
    ['0', 0],
  ])('It reads %j as %d', (text, expected) => {
    expect(parseDecimal(text)).toBe(expected);
  });

  test.each([
    '',
    'abc',
    '-5',
    '1,800',
    '1,800.50',
    '1.80.0',
    '3,',
    ',5',
    '1e3',
    '1800 €',
    '12.34.567',
    '0.800',
  ])('It rejects %j', (text) => {
    expect(parseDecimal(text)).toBeUndefined();
  });
});

describe('decimalInput', () => {
  test.each([null, 0, 3.8, 1800, 1800.5, 9999999999.99])(
    'It writes %j so that it reads back the same',
    (value) => {
      expect(parseDecimal(decimalInput(value)) ?? null).toBe(value);
    },
  );
});

describe('formats', () => {
  test('It shows euros with a thousands separator and cents only when there are some', () => {
    expect(formatEuros(1800)).toBe('1.800\u00a0€');
    expect(formatEuros(1800.5)).toBe('1.800,50\u00a0€');
  });

  test('It shows kilos with a decimal comma', () => {
    expect(formatKilos(3.85)).toBe('3,85\u00a0kg');
  });

  test('It shows the same day that was stored', () => {
    expect(formatDate('2021-03-12')).toBe('12 mar 2021');
  });
});

describe('todayInSpain', () => {
  test.each([
    ['2026-12-31T22:59:59Z', '2026-12-31'],
    ['2026-12-31T23:00:00Z', '2027-01-01'],
    ['2026-07-01T21:59:59Z', '2026-07-01'],
    ['2026-07-01T22:00:00Z', '2026-07-02'],
  ])('It turns %s into %s', (now, expected) => {
    expect(todayInSpain(new Date(now))).toBe(expected);
  });
});
