'use client';

import {
  type Announcements,
  closestCenter,
  DndContext,
  type DragEndEvent,
  MouseSensor,
  TouchSensor,
  type UniqueIdentifier,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import { rectSortingStrategy, SortableContext, useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import Image from 'next/image';
import { useCallback, useMemo, useRef, useState, useTransition } from 'react';
import { texts } from '@/shared/messages/texts';
import { Alert } from '@/shared/ui/alert';
import { reorderPhotosAction } from './actions';
import { movePhoto } from './photo-order';
import { photoSrc } from './photo-src';
import { PhotoViewer } from './photo-viewer';
import type { Photo } from './types';

type PendingOrder = { base: Photo[]; ids: string[] };

type ThumbnailProps = {
  equipmentId: string;
  photo: Photo;
  position: number;
  readOnly: boolean;
  register: (id: string, element: HTMLButtonElement | null) => void;
  onOpen: (id: string) => void;
};

function Thumbnail({ equipmentId, photo, position, readOnly, register, onOpen }: ThumbnailProps) {
  const { setNodeRef, listeners, transform, transition, isDragging } = useSortable({
    id: photo.id,
    disabled: readOnly,
  });

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={isDragging ? 'relative z-10 opacity-80' : undefined}
    >
      <button
        type="button"
        ref={(element) => register(photo.id, element)}
        aria-label={texts.photos.open(position)}
        onClick={() => onOpen(photo.id)}
        {...listeners}
        className="relative block aspect-square w-full touch-manipulation overflow-hidden rounded-control border border-line bg-muted select-none"
      >
        <Image
          src={photoSrc(equipmentId, photo.id, 'thumb')}
          alt=""
          fill
          unoptimized
          draggable={false}
          sizes="(min-width: 64rem) 20vw, (min-width: 40rem) 25vw, 33vw"
          className="object-cover"
        />
        {position === 1 && (
          <span className="absolute bottom-1 left-1 rounded-control bg-tag px-2 py-0.5 text-xs font-bold text-on-brand">
            {texts.photos.cover}
          </span>
        )}
      </button>
    </li>
  );
}

type PhotoGalleryProps = { equipmentId: string; photos: Photo[]; readOnly?: boolean };

export function PhotoGallery({ equipmentId, photos, readOnly = false }: PhotoGalleryProps) {
  const [openId, setOpenId] = useState<string | null>(null);
  const [pending, setPending] = useState<PendingOrder | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [, startTransition] = useTransition();
  const buttons = useRef(new Map<string, HTMLButtonElement>());
  const draggingRef = useRef(false);
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 8 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 250, tolerance: 8 } }),
  );

  const ids = useMemo(
    () => (pending && pending.base === photos ? pending.ids : photos.map((photo) => photo.id)),
    [pending, photos],
  );
  const shown = useMemo(() => {
    const byId = new Map(photos.map((photo) => [photo.id, photo]));
    return ids.flatMap((id) => byId.get(id) ?? []);
  }, [ids, photos]);

  const register = useCallback((id: string, element: HTMLButtonElement | null) => {
    if (element) {
      buttons.current.set(id, element);
    } else {
      buttons.current.delete(id);
    }
  }, []);

  const open = useCallback((id: string) => {
    if (!draggingRef.current) {
      setOpenId(id);
    }
  }, []);

  const close = useCallback((lastId: string) => {
    setOpenId(null);
    buttons.current.get(lastId)?.focus();
  }, []);

  if (photos.length === 0) {
    return <p className="text-sm text-ink-soft">{texts.photos.empty}</p>;
  }

  const positionOf = (id: UniqueIdentifier) => ids.indexOf(String(id)) + 1;

  const announcements: Announcements = {
    onDragStart: ({ active }) => texts.photos.dragStart(positionOf(active.id)),
    onDragOver: ({ over }) => (over ? texts.photos.dragOver(positionOf(over.id)) : undefined),
    onDragEnd: ({ over }) => (over ? texts.photos.dragEnd(positionOf(over.id)) : undefined),
    onDragCancel: () => texts.photos.dragCancel,
  };

  function finishDrag() {
    setTimeout(() => {
      draggingRef.current = false;
    });
  }

  function handleDragEnd({ active, over }: DragEndEvent) {
    finishDrag();
    if (!over || active.id === over.id) {
      return;
    }
    const next = movePhoto(ids, ids.indexOf(String(active.id)), ids.indexOf(String(over.id)));
    setPending({ base: photos, ids: next });
    setError(null);
    startTransition(async () => {
      const result = await reorderPhotosAction(equipmentId, next);
      if (!result.ok) {
        setPending(null);
        setError(result.message);
      }
    });
  }

  return (
    <>
      {photos.length > 1 && !readOnly && (
        <p className="text-sm text-ink-soft">{texts.photos.reorderHint}</p>
      )}
      {error && <Alert tone="error">{error}</Alert>}
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        accessibility={{ announcements }}
        onDragStart={() => {
          draggingRef.current = true;
        }}
        onDragCancel={finishDrag}
        onDragEnd={handleDragEnd}
      >
        <SortableContext items={ids} strategy={rectSortingStrategy}>
          <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-5">
            {shown.map((photo, index) => (
              <Thumbnail
                key={photo.id}
                equipmentId={equipmentId}
                photo={photo}
                position={index + 1}
                readOnly={readOnly}
                register={register}
                onOpen={open}
              />
            ))}
          </ul>
        </SortableContext>
      </DndContext>
      {openId && (
        <PhotoViewer
          equipmentId={equipmentId}
          photos={shown}
          photoId={openId}
          onClose={close}
          readOnly={readOnly}
        />
      )}
    </>
  );
}
