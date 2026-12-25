'use client';

import { useRouter } from 'next/navigation';
import { type ChangeEvent, useState, useTransition } from 'react';
import { messageFor } from '@/shared/messages/errors';
import { texts } from '@/shared/messages/texts';
import { SESSION_EXPIRED_PATH } from '@/shared/navigation/paths';
import { prepareImage, UnreadableImageError } from './resize-image';
import { MAX_PHOTOS } from './types';
import { uploadPhoto } from './upload-photo';

type ItemState =
  | { kind: 'waiting' }
  | { kind: 'preparing' }
  | { kind: 'uploading'; percent: number }
  | { kind: 'retrying' }
  | { kind: 'done' }
  | { kind: 'failed'; message: string };

type Item = { key: string; name: string; state: ItemState };

function stateText(state: ItemState): string {
  switch (state.kind) {
    case 'waiting':
    case 'preparing':
      return texts.photos.preparing;
    case 'uploading':
      return texts.photos.uploading(state.percent);
    case 'retrying':
      return texts.photos.retrying;
    case 'done':
      return texts.photos.uploaded;
    case 'failed':
      return state.message;
  }
}

const pickerClass =
  'relative inline-flex min-h-touch cursor-pointer items-center justify-center rounded-control px-5 text-base font-semibold transition-colors focus-within:outline-2 focus-within:outline-focus';

export function PhotoUploader({
  equipmentId,
  photoCount,
}: {
  equipmentId: string;
  photoCount: number;
}) {
  const router = useRouter();
  const [items, setItems] = useState<Item[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [refreshing, startRefresh] = useTransition();

  const free = Math.max(0, MAX_PHOTOS - photoCount);
  const full = free === 0;
  const disabled = full || busy || refreshing;

  function update(key: string, state: ItemState) {
    setItems((current) => current.map((item) => (item.key === key ? { ...item, state } : item)));
  }

  async function uploadAll(files: File[]) {
    const batch = files.slice(0, free);
    setNotice(files.length > free ? texts.photos.tooManySelected(free) : null);
    if (batch.length === 0) {
      return;
    }
    const stamp = Date.now();
    const jobs = batch.map((file, index) => ({ file, key: `${stamp}-${index}` }));
    setItems(jobs.map(({ file, key }) => ({ key, name: file.name, state: { kind: 'waiting' } })));
    setBusy(true);
    let uploaded = 0;
    try {
      for (const { file, key } of jobs) {
        update(key, { kind: 'preparing' });
        let prepared: File;
        try {
          prepared = await prepareImage(file);
        } catch (error) {
          if (!(error instanceof UnreadableImageError)) {
            throw error;
          }
          update(key, { kind: 'failed', message: texts.photos.unreadable });
          continue;
        }
        const result = await uploadPhoto(equipmentId, prepared, {
          onProgress: (percent) => update(key, { kind: 'uploading', percent }),
          onRetry: () => update(key, { kind: 'retrying' }),
        });
        if (result.ok) {
          uploaded++;
          update(key, { kind: 'done' });
        } else if (result.code === 'UNAUTHENTICATED') {
          router.replace(SESSION_EXPIRED_PATH);
          return;
        } else {
          update(key, { kind: 'failed', message: messageFor(result.code) });
        }
      }
    } finally {
      setBusy(false);
    }
    if (uploaded > 0) {
      startRefresh(() => router.refresh());
    }
  }

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    event.target.value = '';
    void uploadAll(files);
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-3">
        <label
          className={`${pickerClass} bg-primary text-on-primary hover:bg-primary-hover ${disabled ? 'cursor-not-allowed opacity-60' : ''}`}
        >
          {texts.photos.add}
          <input
            type="file"
            accept="image/*"
            multiple
            disabled={disabled}
            onChange={handleChange}
            className="sr-only"
          />
        </label>
        <label
          className={`${pickerClass} border border-line bg-surface text-ink hover:bg-muted ${disabled ? 'cursor-not-allowed opacity-60' : ''}`}
        >
          {texts.photos.takePhoto}
          <input
            type="file"
            accept="image/*"
            capture="environment"
            disabled={disabled}
            onChange={handleChange}
            className="sr-only"
          />
        </label>
        <span className="text-sm text-ink-soft">{texts.photos.count(photoCount, MAX_PHOTOS)}</span>
      </div>
      {full && <p className="text-sm text-ink-soft">{texts.photos.limitReached}</p>}
      {notice && (
        <p role="status" className="text-sm text-ink-soft">
          {notice}
        </p>
      )}
      {items.length > 0 && (
        <ul aria-live="polite" className="flex flex-col gap-1 text-sm">
          {items.map((item) => (
            <li key={item.key} className="flex justify-between gap-3">
              <span className="truncate text-ink">{item.name}</span>
              <span className={item.state.kind === 'failed' ? 'text-danger' : 'text-ink-soft'}>
                {stateText(item.state)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
