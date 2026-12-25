import { describe, expect, test } from 'vitest';
import { movePhoto } from '@/features/photos/photo-order';

const IDS = ['a', 'b', 'c', 'd'];

describe('movePhoto', () => {
  test('It moves a photo one place before', () => {
    expect(movePhoto(IDS, 2, 1)).toEqual(['a', 'c', 'b', 'd']);
  });

  test('It moves a photo one place after', () => {
    expect(movePhoto(IDS, 1, 2)).toEqual(['a', 'c', 'b', 'd']);
  });

  test('It makes a photo the cover by moving it to the first place', () => {
    expect(movePhoto(IDS, 3, 0)).toEqual(['d', 'a', 'b', 'c']);
  });

  test.each([
    [0, -1],
    [3, 4],
    [1, 1],
    [9, 0],
    [-1, 0],
  ])('It keeps the order when moving from %i to %i is not possible', (from, to) => {
    expect(movePhoto(IDS, from, to)).toEqual(IDS);
  });

  test('It does not change the list it receives', () => {
    const ids = ['a', 'b'];

    movePhoto(ids, 1, 0);

    expect(ids).toEqual(['a', 'b']);
  });
});
