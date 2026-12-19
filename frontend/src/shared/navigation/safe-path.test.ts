import { describe, expect, test } from 'vitest';
import { HOME_PATH, safeNextPath } from '@/shared/navigation/safe-path';

describe('safeNextPath', () => {
  test.each(['/', '/cuenta', '/equipos/123?tab=fotos', '/equipos?q=les%20paul#top'])(
    'It keeps the internal path %s',
    (path) => {
      expect(safeNextPath(path)).toBe(path);
    },
  );

  test.each([
    'https://evil.example',
    '//evil.example',
    '/\\evil.example',
    '\\\\evil.example',
    'javascript:alert(1)',
    'cuenta',
    '',
  ])('It replaces the external or malformed value %s with the home page', (value) => {
    expect(safeNextPath(value)).toBe(HOME_PATH);
  });

  test('It rejects control characters', () => {
    expect(safeNextPath(`/${String.fromCharCode(9)}/evil.example`)).toBe(HOME_PATH);
    expect(safeNextPath(`/cuenta${String.fromCharCode(10)}`)).toBe(HOME_PATH);
  });

  test.each([null, undefined, 42, ['/cuenta']])('It returns the home page for %s', (value) => {
    expect(safeNextPath(value)).toBe(HOME_PATH);
  });
});
