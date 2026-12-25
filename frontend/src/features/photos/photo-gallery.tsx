'use client';

import Image from 'next/image';
import { useCallback, useRef, useState } from 'react';
import { texts } from '@/shared/messages/texts';
import { photoSrc } from './photo-src';
import { PhotoViewer } from './photo-viewer';
import type { Photo } from './types';

export function PhotoGallery({ equipmentId, photos }: { equipmentId: string; photos: Photo[] }) {
  const [openId, setOpenId] = useState<string | null>(null);
  const buttons = useRef(new Map<string, HTMLButtonElement>());

  const close = useCallback((lastId: string) => {
    setOpenId(null);
    buttons.current.get(lastId)?.focus();
  }, []);

  if (photos.length === 0) {
    return <p className="text-sm text-ink-soft">{texts.photos.empty}</p>;
  }

  return (
    <>
      <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-5">
        {photos.map((photo, index) => (
          <li key={photo.id}>
            <button
              type="button"
              ref={(element) => {
                if (element) {
                  buttons.current.set(photo.id, element);
                } else {
                  buttons.current.delete(photo.id);
                }
              }}
              aria-label={texts.photos.open(index + 1)}
              onClick={() => setOpenId(photo.id)}
              className="relative block aspect-square w-full overflow-hidden rounded-control border border-line bg-muted"
            >
              <Image
                src={photoSrc(equipmentId, photo.id, 'thumb')}
                alt=""
                fill
                unoptimized
                sizes="(min-width: 64rem) 20vw, (min-width: 40rem) 25vw, 33vw"
                className="object-cover"
              />
              {index === 0 && (
                <span className="absolute bottom-1 left-1 rounded-control bg-tag px-2 py-0.5 text-xs font-bold text-on-brand">
                  {texts.photos.cover}
                </span>
              )}
            </button>
          </li>
        ))}
      </ul>
      {openId && (
        <PhotoViewer equipmentId={equipmentId} photos={photos} photoId={openId} onClose={close} />
      )}
    </>
  );
}
