import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { uploadPhoto } from '@/features/photos/upload-photo';

const EQUIPMENT = '3f2b1c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d';
const PHOTO = { id: 'p1', originalFilename: 'strat.jpg' };

type Answer = { status: number; body?: unknown } | 'network-error';

class FakeXhr {
  static instances: FakeXhr[] = [];
  static answers: Answer[] = [];

  method = '';
  url = '';
  body: unknown;
  status = 0;
  response: unknown = null;
  responseType = '';
  upload = { onprogress: null as ((event: ProgressEvent) => void) | null };
  onload: (() => void) | null = null;
  onerror: (() => void) | null = null;
  onabort: (() => void) | null = null;

  constructor() {
    FakeXhr.instances.push(this);
  }

  open(method: string, url: string) {
    this.method = method;
    this.url = url;
  }

  send(body: unknown) {
    this.body = body;
    const answer = FakeXhr.answers.shift() ?? { status: 201, body: PHOTO };
    queueMicrotask(() => {
      if (answer === 'network-error') {
        this.onerror?.();
        return;
      }
      this.upload.onprogress?.({ lengthComputable: true, loaded: 50, total: 100 } as ProgressEvent);
      this.status = answer.status;
      this.response = answer.body ?? null;
      this.onload?.();
    });
  }

  abort() {
    this.onabort?.();
  }
}

function lastXhr(): FakeXhr {
  const xhr = FakeXhr.instances.at(-1);
  if (!xhr) {
    throw new Error('No request was sent');
  }
  return xhr;
}

function photoFile(): File {
  return new File(['jpeg'], 'strat.jpg', { type: 'image/jpeg' });
}

beforeEach(() => {
  FakeXhr.instances = [];
  FakeXhr.answers = [];
  vi.stubGlobal('XMLHttpRequest', FakeXhr);
});

afterEach(() => {
  vi.useRealTimers();
});

describe('uploadPhoto', () => {
  test('It posts the file to the photo route and returns the photo', async () => {
    const result = await uploadPhoto(EQUIPMENT, photoFile());

    expect(result).toEqual({ ok: true, photo: PHOTO });
    const xhr = lastXhr();
    expect(xhr.method).toBe('POST');
    expect(xhr.url).toBe(`/photos/${EQUIPMENT}`);
    expect(xhr.responseType).toBe('json');
    expect((xhr.body as FormData).get('file')).toBeInstanceOf(File);
  });

  test('It reports the progress in whole percent', async () => {
    const onProgress = vi.fn();

    await uploadPhoto(EQUIPMENT, photoFile(), { onProgress });

    expect(onProgress).toHaveBeenCalledWith(50);
  });

  test('It encodes the equipment id in the URL', async () => {
    await uploadPhoto('a/b', photoFile());

    expect(lastXhr().url).toBe('/photos/a%2Fb');
  });

  test('It returns the code of an error answer', async () => {
    FakeXhr.answers = [{ status: 409, body: { code: 'PHOTO_LIMIT_REACHED' } }];

    expect(await uploadPhoto(EQUIPMENT, photoFile())).toEqual({
      ok: false,
      code: 'PHOTO_LIMIT_REACHED',
    });
  });

  test('It returns UNKNOWN_ERROR when an error answer has no code', async () => {
    FakeXhr.answers = [{ status: 500, body: null }];

    expect(await uploadPhoto(EQUIPMENT, photoFile())).toEqual({ ok: false, code: 'UNKNOWN_ERROR' });
  });

  test('It returns NETWORK_ERROR when the request fails', async () => {
    FakeXhr.answers = ['network-error'];

    expect(await uploadPhoto(EQUIPMENT, photoFile())).toEqual({ ok: false, code: 'NETWORK_ERROR' });
  });

  test('It retries twice when the server is busy and then succeeds', async () => {
    vi.useFakeTimers();
    FakeXhr.answers = [
      { status: 503, body: { code: 'SERVER_BUSY' } },
      { status: 503, body: { code: 'SERVER_BUSY' } },
    ];
    const onRetry = vi.fn();

    const pending = uploadPhoto(EQUIPMENT, photoFile(), { onRetry });
    await vi.runAllTimersAsync();

    expect(await pending).toEqual({ ok: true, photo: PHOTO });
    expect(FakeXhr.instances).toHaveLength(3);
    expect(onRetry).toHaveBeenCalledTimes(2);
  });

  test('It gives up after two retries when the server stays busy', async () => {
    vi.useFakeTimers();
    FakeXhr.answers = Array.from({ length: 3 }, () => ({
      status: 503,
      body: { code: 'SERVER_BUSY' },
    }));

    const pending = uploadPhoto(EQUIPMENT, photoFile());
    await vi.runAllTimersAsync();

    expect(await pending).toEqual({ ok: false, code: 'SERVER_BUSY' });
    expect(FakeXhr.instances).toHaveLength(3);
  });

  test('It does not retry other errors', async () => {
    FakeXhr.answers = [{ status: 415, body: { code: 'UNSUPPORTED_IMAGE' } }];

    await uploadPhoto(EQUIPMENT, photoFile());

    expect(FakeXhr.instances).toHaveLength(1);
  });
});
