import { describe, expect, test } from 'vitest';
import {
  hasFilters,
  listHref,
  PAGE_SIZE,
  parseListFilters,
  toEquipmentQuery,
} from '@/features/equipment/list-filters';

describe('parseListFilters', () => {
  test('It reads text, type, status and page', () => {
    expect(
      parseListFilters({ q: ' strat ', type: 'BASS_GUITAR', status: 'STOLEN', page: '3' }),
    ).toEqual({ q: 'strat', type: 'BASS_GUITAR', status: 'STOLEN', page: 3 });
  });

  test('It starts on page 1 without filters', () => {
    expect(parseListFilters({})).toEqual({ page: 1 });
  });

  test('It ignores unknown types and statuses', () => {
    expect(parseListFilters({ type: 'UKULELE', status: 'BROKEN' })).toEqual({ page: 1 });
  });

  test.each(['0', '-1', '1.5', 'abc', '10002', '999999'])('It ignores the page %j', (page) => {
    expect(parseListFilters({ page }).page).toBe(1);
  });

  test('It cuts the text to 100 characters', () => {
    expect(parseListFilters({ q: 'a'.repeat(150) }).q).toHaveLength(100);
  });

  test('It ignores blank text', () => {
    expect(parseListFilters({ q: '   ' }).q).toBeUndefined();
  });

  test('It takes the first value of a repeated parameter', () => {
    expect(parseListFilters({ type: ['ACOUSTIC_GUITAR', 'BASS_GUITAR'] }).type).toBe(
      'ACOUSTIC_GUITAR',
    );
  });
});

describe('toEquipmentQuery', () => {
  test('It converts the page to zero-based and fixes the size', () => {
    expect(toEquipmentQuery({ q: 'les paul', page: 2 })).toEqual({
      q: 'les paul',
      type: undefined,
      status: undefined,
      page: 1,
      size: PAGE_SIZE,
    });
    expect(PAGE_SIZE).toBe(20);
  });
});

describe('listHref', () => {
  test('It keeps the filters and changes the page', () => {
    expect(listHref({ q: 'les paul', type: 'ELECTRIC_GUITAR', page: 1 }, 2)).toBe(
      '/equipment?q=les+paul&type=ELECTRIC_GUITAR&page=2',
    );
  });

  test('It leaves page 1 out of the URL', () => {
    expect(listHref({ status: 'LOST', page: 2 }, 1)).toBe('/equipment?status=LOST');
    expect(listHref({ page: 1 })).toBe('/equipment');
  });
});

describe('hasFilters', () => {
  test('It is false with only a page', () => {
    expect(hasFilters({ page: 4 })).toBe(false);
    expect(hasFilters({ status: 'OWNED', page: 1 })).toBe(true);
  });
});
