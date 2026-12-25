import { afterEach, describe, expect, test, vi } from 'vitest';
import {
  MAX_SIDE,
  MAX_UPLOAD_FILE_BYTES,
  prepareImage,
  targetSize,
  UnreadableImageError,
} from '@/features/photos/resize-image';

function file(name: string, type: string, bytes = 1000): File {
  return new File([new Uint8Array(bytes)], name, { type });
}

type Bitmap = { width: number; height: number; close: () => void };

function stubDecoder(width: number, height: number): Bitmap {
  const bitmap = { width, height, close: vi.fn() };
  vi.stubGlobal('createImageBitmap', vi.fn().mockResolvedValue(bitmap));
  return bitmap;
}

function stubCanvas(sizes: number[] = [500_000]) {
  const drawImage = vi.fn();
  const toBlob = vi.fn();
  for (const size of sizes) {
    toBlob.mockImplementationOnce((done: (blob: Blob | null) => void, type: string) =>
      done(new Blob([new Uint8Array(size)], { type })),
    );
  }
  const canvas = { width: 0, height: 0, getContext: () => ({ drawImage }), toBlob };
  const original = document.createElement.bind(document);
  vi.spyOn(document, 'createElement').mockImplementation((tag: string) =>
    tag === 'canvas' ? (canvas as unknown as HTMLCanvasElement) : original(tag),
  );
  return { canvas, drawImage, toBlob };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('targetSize', () => {
  test('It keeps an image that already fits', () => {
    expect(targetSize(2000, 1500)).toEqual({ width: 2000, height: 1500 });
  });

  test('It scales the long side down to the maximum and keeps the shape', () => {
    expect(targetSize(4032, 3024)).toEqual({ width: MAX_SIDE, height: 1920 });
    expect(targetSize(3024, 4032)).toEqual({ width: 1920, height: MAX_SIDE });
  });

  test('It never returns a side of zero', () => {
    expect(targetSize(100_000, 10)).toEqual({ width: MAX_SIDE, height: 1 });
  });
});

describe('prepareImage', () => {
  test('It keeps a JPEG that already fits, untouched', async () => {
    stubDecoder(2000, 1500);
    const original = file('strat.jpg', 'image/jpeg');

    expect(await prepareImage(original)).toBe(original);
  });

  test('It keeps a PNG that already fits as PNG', async () => {
    stubDecoder(800, 600);
    const original = file('diagram.png', 'image/png');

    expect(await prepareImage(original)).toBe(original);
  });

  test('It reduces a large photo to a JPEG of at most 2560 px', async () => {
    const bitmap = stubDecoder(4032, 3024);
    const { canvas, drawImage, toBlob } = stubCanvas();

    const result = await prepareImage(file('IMG_0001.jpg', 'image/jpeg'));

    expect(result.type).toBe('image/jpeg');
    expect(result.name).toBe('IMG_0001.jpg');
    expect(canvas.width).toBe(2560);
    expect(canvas.height).toBe(1920);
    expect(drawImage).toHaveBeenCalledWith(bitmap, 0, 0, 2560, 1920);
    expect(toBlob).toHaveBeenCalledWith(expect.any(Function), 'image/jpeg', 0.9);
    expect(bitmap.close).toHaveBeenCalled();
  });

  test('It converts a format the backend does not take, such as HEIC, to JPEG', async () => {
    stubDecoder(1000, 800);
    stubCanvas();

    const result = await prepareImage(file('IMG_0002.HEIC', 'image/heic'));

    expect(result.type).toBe('image/jpeg');
    expect(result.name).toBe('IMG_0002.jpg');
  });

  test('It converts a PNG that is too heavy to JPEG', async () => {
    stubDecoder(1000, 800);
    stubCanvas();

    const result = await prepareImage(file('scan.png', 'image/png', MAX_UPLOAD_FILE_BYTES + 1));

    expect(result.type).toBe('image/jpeg');
  });

  test('It lowers the quality once when the JPEG is still too heavy', async () => {
    stubDecoder(4000, 3000);
    const { toBlob } = stubCanvas([MAX_UPLOAD_FILE_BYTES + 1, 400_000]);

    const result = await prepareImage(file('noise.jpg', 'image/jpeg'));

    expect(toBlob).toHaveBeenLastCalledWith(expect.any(Function), 'image/jpeg', 0.8);
    expect(result.size).toBe(400_000);
  });

  test('It asks the browser to apply the camera rotation', async () => {
    stubDecoder(4032, 3024);
    stubCanvas();

    await prepareImage(file('rotated.jpg', 'image/jpeg'));

    expect(createImageBitmap).toHaveBeenCalledWith(expect.any(File), {
      imageOrientation: 'from-image',
    });
  });

  test('It fails with UnreadableImageError when the browser cannot decode the file', async () => {
    vi.stubGlobal('createImageBitmap', vi.fn().mockRejectedValue(new DOMException('bad')));

    await expect(prepareImage(file('broken.heic', 'image/heic'))).rejects.toBeInstanceOf(
      UnreadableImageError,
    );
  });

  test('It fails with UnreadableImageError when the canvas gives no image', async () => {
    stubDecoder(4000, 3000);
    const { toBlob } = stubCanvas([]);
    toBlob.mockImplementation((done: (blob: Blob | null) => void) => done(null));

    await expect(prepareImage(file('x.jpg', 'image/jpeg'))).rejects.toBeInstanceOf(
      UnreadableImageError,
    );
  });
});
