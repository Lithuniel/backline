import { describe, expect, test } from 'vitest';
import { photoSrc } from '@/features/photos/photo-src';

const EQUIPMENT = '3f2b1c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d';
const PHOTO = '9a8b7c6d-5e4f-4a3b-9c1d-0e9f8a7b6c5d';

describe('photoSrc', () => {
  test('It points to the thumbnail of a photo', () => {
    expect(photoSrc(EQUIPMENT, PHOTO, 'thumb')).toBe(`/photos/${EQUIPMENT}/${PHOTO}?size=thumb`);
  });

  test('It points to the full size photo', () => {
    expect(photoSrc(EQUIPMENT, PHOTO, 'full')).toBe(`/photos/${EQUIPMENT}/${PHOTO}?size=full`);
  });

  test('It encodes both ids', () => {
    expect(photoSrc('a/b', 'c?d', 'thumb')).toBe('/photos/a%2Fb/c%3Fd?size=thumb');
  });
});
