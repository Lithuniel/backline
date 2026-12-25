import type { Photo } from './types';

const RETRIES = 2;
const RETRY_DELAY_MS = 3000;

export type UploadResult = { ok: true; photo: Photo } | { ok: false; code: string };

export type UploadOptions = {
  onProgress?: (percent: number) => void;
  onRetry?: () => void;
};

function codeOf(response: unknown): string {
  if (typeof response === 'object' && response !== null && 'code' in response) {
    const { code } = response as { code: unknown };
    if (typeof code === 'string') {
      return code;
    }
  }
  return 'UNKNOWN_ERROR';
}

function send(url: string, file: File, onProgress?: (percent: number) => void) {
  return new Promise<UploadResult>((resolve) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', url);
    xhr.responseType = 'json';
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && onProgress) {
        onProgress(Math.round((event.loaded / event.total) * 100));
      }
    };
    xhr.onload = () => {
      if (xhr.status === 201) {
        resolve({ ok: true, photo: xhr.response as Photo });
      } else {
        resolve({ ok: false, code: codeOf(xhr.response) });
      }
    };
    xhr.onerror = () => resolve({ ok: false, code: 'NETWORK_ERROR' });
    xhr.onabort = () => resolve({ ok: false, code: 'NETWORK_ERROR' });

    const form = new FormData();
    form.append('file', file, file.name);
    xhr.send(form);
  });
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function uploadPhoto(
  equipmentId: string,
  file: File,
  options: UploadOptions = {},
): Promise<UploadResult> {
  const url = `/photos/${encodeURIComponent(equipmentId)}`;
  let result = await send(url, file, options.onProgress);
  for (let attempt = 0; attempt < RETRIES; attempt++) {
    if (result.ok || result.code !== 'SERVER_BUSY') {
      break;
    }
    options.onRetry?.();
    await wait(RETRY_DELAY_MS);
    result = await send(url, file, options.onProgress);
  }
  return result;
}
