import { describe, expect, test } from 'vitest';
import { parseTheme, themeColorsFor } from './theme';

describe('parseTheme', () => {
  test('It accepts the two known themes', () => {
    expect(parseTheme('light')).toBe('light');
    expect(parseTheme('dark')).toBe('dark');
  });

  test.each([undefined, null, '', 'DARK', 'system', '"><script>', 1, {}])(
    'It ignores an unknown value: %s',
    (value) => {
      expect(parseTheme(value)).toBeUndefined();
    },
  );
});

describe('themeColorsFor', () => {
  test('It follows the system without a chosen theme', () => {
    expect(themeColorsFor(undefined)).toEqual([
      { media: '(prefers-color-scheme: light)', color: '#f3ede8' },
      { media: '(prefers-color-scheme: dark)', color: '#191715' },
    ]);
  });

  test('It uses only the color of the chosen theme', () => {
    expect(themeColorsFor('light')).toBe('#f3ede8');
    expect(themeColorsFor('dark')).toBe('#191715');
  });
});
