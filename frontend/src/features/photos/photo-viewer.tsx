'use client';

import Image from 'next/image';
import {
  type FormEvent,
  type KeyboardEvent,
  type TouchEvent,
  useEffect,
  useId,
  useRef,
  useState,
  useTransition,
} from 'react';
import { texts } from '@/shared/messages/texts';
import { Alert } from '@/shared/ui/alert';
import { Button } from '@/shared/ui/button';
import { ConfirmDialog } from '@/shared/ui/confirm-dialog';
import {
  changeCaptionAction,
  deletePhotoAction,
  type PhotoActionResult,
  reorderPhotosAction,
} from './actions';
import { movePhoto } from './photo-order';
import { photoSrc } from './photo-src';
import { MAX_CAPTION_LENGTH, type Photo } from './types';

const SWIPE_DISTANCE = 50;

type Feedback = { tone: 'success' | 'error'; text: string } | null;

type PhotoViewerProps = {
  equipmentId: string;
  photos: Photo[];
  photoId: string;
  onClose: (photoId: string) => void;
  readOnly?: boolean;
};

function CaptionForm({
  photo,
  pending,
  onSave,
}: {
  photo: Photo;
  pending: boolean;
  onSave: (caption: string) => void;
}) {
  const id = useId();
  const [caption, setCaption] = useState(photo.caption ?? '');

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSave(caption);
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-2 sm:flex-row sm:items-end">
      <div className="flex flex-1 flex-col gap-1.5">
        <label htmlFor={id} className="text-sm font-semibold text-ink">
          {texts.photos.caption}
        </label>
        <input
          id={id}
          value={caption}
          maxLength={MAX_CAPTION_LENGTH}
          placeholder={texts.photos.captionPlaceholder}
          onChange={(event) => setCaption(event.target.value)}
          className="min-h-touch w-full rounded-control border border-line bg-field px-3 text-base text-ink"
        />
      </div>
      <Button type="submit" variant="secondary" disabled={pending}>
        {texts.photos.saveCaption}
      </Button>
    </form>
  );
}

export function PhotoViewer({
  equipmentId,
  photos,
  photoId,
  onClose,
  readOnly = false,
}: PhotoViewerProps) {
  const [currentId, setCurrentId] = useState(photoId);
  const [feedback, setFeedback] = useState<Feedback>(null);
  const [pending, startTransition] = useTransition();
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const titleId = useId();

  const index = photos.findIndex((photo) => photo.id === currentId);
  const photo = photos[index];
  const position = index + 1;
  const isFirst = index === 0;
  const isLast = index === photos.length - 1;

  useEffect(() => {
    const active = document.activeElement;
    const lost =
      !dialogRef.current?.contains(active) ||
      (active instanceof HTMLButtonElement && active.disabled);
    if (lost) {
      closeButtonRef.current?.focus();
    }
  }, [index]);

  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, []);

  useEffect(() => {
    for (const neighbour of [photos[index - 1], photos[index + 1]]) {
      if (neighbour) {
        const preload = new window.Image();
        preload.src = photoSrc(equipmentId, neighbour.id, 'full');
      }
    }
  }, [equipmentId, photos, index]);

  useEffect(() => {
    if (index === -1) {
      onClose(currentId);
    }
  }, [index, currentId, onClose]);

  if (!photo) {
    return null;
  }

  function show(target: number) {
    const next = photos[target];
    if (next) {
      setCurrentId(next.id);
      setFeedback(null);
    }
  }

  function handleTouchStart(event: TouchEvent<HTMLDivElement>) {
    const touch = event.touches[0];
    touchStartRef.current = touch ? { x: touch.clientX, y: touch.clientY } : null;
  }

  function handleTouchEnd(event: TouchEvent<HTMLDivElement>) {
    const start = touchStartRef.current;
    const touch = event.changedTouches[0];
    touchStartRef.current = null;
    if (!start || !touch) {
      return;
    }
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;
    if (Math.abs(dx) < SWIPE_DISTANCE || Math.abs(dx) <= Math.abs(dy)) {
      return;
    }
    show(dx < 0 ? index + 1 : index - 1);
  }

  function run(action: () => Promise<PhotoActionResult>, success: string) {
    startTransition(async () => {
      const result = await action();
      setFeedback(
        result.ok ? { tone: 'success', text: success } : { tone: 'error', text: result.message },
      );
    });
  }

  function move(target: number) {
    const ids = movePhoto(
      photos.map((item) => item.id),
      index,
      target,
    );
    run(() => reorderPhotosAction(equipmentId, ids), texts.photos.orderSaved);
  }

  async function remove() {
    const result = await deletePhotoAction(equipmentId, currentId);
    if (result.ok) {
      const neighbour = photos[index + 1] ?? photos[index - 1];
      onClose(neighbour?.id ?? currentId);
    } else {
      setFeedback({ tone: 'error', text: result.message });
    }
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const inOtherDialog =
      event.target instanceof Element &&
      event.target.closest('[role="dialog"]') !== event.currentTarget;
    if (event.defaultPrevented || inOtherDialog) {
      return;
    }
    if (event.key === 'Escape') {
      event.preventDefault();
      onClose(currentId);
      return;
    }
    const typing = event.target instanceof HTMLInputElement;
    if (event.key === 'ArrowLeft' && !typing) {
      show(index - 1);
      return;
    }
    if (event.key === 'ArrowRight' && !typing) {
      show(index + 1);
      return;
    }
    if (event.key !== 'Tab') {
      return;
    }
    const focusable = Array.from(
      event.currentTarget.querySelectorAll<HTMLElement>('button:not([disabled]), input'),
    );
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last?.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first?.focus();
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-stretch justify-center bg-black/80 sm:items-center sm:p-4">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onKeyDown={handleKeyDown}
        className="flex max-h-full w-full max-w-3xl flex-col gap-4 overflow-y-auto bg-surface p-4 sm:rounded-card sm:p-5"
      >
        <div className="flex items-center justify-between gap-3">
          <h2 id={titleId} className="text-lg font-bold text-ink">
            {texts.photos.viewerTitle(position, photos.length)}
          </h2>
          <Button ref={closeButtonRef} variant="secondary" onClick={() => onClose(currentId)}>
            {texts.photos.close}
          </Button>
        </div>

        <div
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          className="relative h-[55vh] w-full touch-pan-y overflow-hidden rounded-control bg-muted"
        >
          <Image
            src={photoSrc(equipmentId, photo.id, 'full')}
            alt={texts.photos.alt(position, photo.caption)}
            fill
            unoptimized
            sizes="(min-width: 48rem) 48rem, 100vw"
            className="object-contain"
          />
        </div>

        <div className="flex justify-between gap-3">
          <Button variant="secondary" disabled={isFirst} onClick={() => show(index - 1)}>
            {texts.photos.previous}
          </Button>
          <Button variant="secondary" disabled={isLast} onClick={() => show(index + 1)}>
            {texts.photos.next}
          </Button>
        </div>

        {feedback && <Alert tone={feedback.tone}>{feedback.text}</Alert>}

        {readOnly ? (
          photo.caption && <p className="wrap-break-word text-ink">{photo.caption}</p>
        ) : (
          <>
            <CaptionForm
              key={photo.id}
              photo={photo}
              pending={pending}
              onSave={(caption) =>
                run(
                  () => changeCaptionAction(equipmentId, photo.id, caption),
                  texts.photos.captionSaved,
                )
              }
            />

            <div className="flex flex-wrap gap-3">
              <Button
                variant="secondary"
                disabled={isFirst || pending}
                onClick={() => move(index - 1)}
              >
                {texts.photos.moveBefore}
              </Button>
              <Button
                variant="secondary"
                disabled={isLast || pending}
                onClick={() => move(index + 1)}
              >
                {texts.photos.moveAfter}
              </Button>
              <Button variant="secondary" disabled={isFirst || pending} onClick={() => move(0)}>
                {texts.photos.makeCover}
              </Button>
              <ConfirmDialog
                triggerLabel={texts.photos.delete}
                title={texts.photos.deleteTitle}
                description={texts.photos.deleteBody}
                confirmLabel={texts.photos.deleteConfirm}
                action={remove}
              />
            </div>
          </>
        )}
      </div>
    </div>
  );
}
