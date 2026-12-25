export const MAX_SIDE = 2560;
export const MAX_UPLOAD_FILE_BYTES = 10 * 1024 * 1024 - 64 * 1024;

const KEPT_TYPES = new Set(['image/jpeg', 'image/png']);
const QUALITIES = [0.9, 0.8];

export class UnreadableImageError extends Error {
  constructor() {
    super('Unreadable image');
    this.name = 'UnreadableImageError';
  }
}

export function targetSize(width: number, height: number): { width: number; height: number } {
  const scale = Math.min(1, MAX_SIDE / Math.max(width, height));
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

function jpegName(name: string): string {
  const base = name.replace(/\.[^.]*$/, '') || 'photo';
  return `${base}.jpg`;
}

function encode(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new UnreadableImageError())),
      'image/jpeg',
      quality,
    );
  });
}

async function decode(file: File): Promise<ImageBitmap> {
  try {
    return await createImageBitmap(file, { imageOrientation: 'from-image' });
  } catch {
    throw new UnreadableImageError();
  }
}

export async function prepareImage(file: File): Promise<File> {
  const bitmap = await decode(file);
  try {
    const size = targetSize(bitmap.width, bitmap.height);
    const fits = size.width === bitmap.width && size.height === bitmap.height;
    if (fits && KEPT_TYPES.has(file.type) && file.size <= MAX_UPLOAD_FILE_BYTES) {
      return file;
    }

    const canvas = document.createElement('canvas');
    canvas.width = size.width;
    canvas.height = size.height;
    const context = canvas.getContext('2d');
    if (!context) {
      throw new UnreadableImageError();
    }
    context.drawImage(bitmap, 0, 0, size.width, size.height);

    let blob: Blob | undefined;
    for (const quality of QUALITIES) {
      blob = await encode(canvas, quality);
      if (blob.size <= MAX_UPLOAD_FILE_BYTES) {
        break;
      }
    }
    return new File([blob as Blob], jpegName(file.name), { type: 'image/jpeg' });
  } finally {
    bitmap.close();
  }
}
