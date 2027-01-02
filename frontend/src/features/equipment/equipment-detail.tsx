import Image from 'next/image';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { photoSrc } from '@/features/photos/photo-src';
import { texts } from '@/shared/messages/texts';
import { StatusBadge } from './status-badge';
import type { Equipment } from './types';

type EquipmentDetailProps = {
  equipment: Equipment;
  coverPhotoId: string | null;
  actions: ReactNode;
  readOnly?: boolean;
};

export function EquipmentDetail({
  equipment,
  coverPhotoId,
  actions,
  readOnly = false,
}: EquipmentDetailProps) {
  const none = texts.equipment.notRecorded;

  return (
    <article className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-x-4 gap-y-4 rounded-[1.375rem] border-[1.5px] border-ink bg-surface p-4 sm:grid-cols-[13rem_minmax(0,1fr)] sm:grid-rows-[auto_1fr] sm:gap-x-7 sm:p-6">
      <div className="relative flex aspect-3/4 items-center justify-center self-start overflow-hidden rounded-card border border-line bg-muted text-sm text-ink-soft sm:row-span-2">
        {coverPhotoId ? (
          <Image
            src={photoSrc(equipment.id, coverPhotoId, 'full')}
            alt={texts.photos.coverAlt(`${equipment.brand} ${equipment.model}`)}
            fill
            unoptimized
            loading="eager"
            sizes="(min-width: 40rem) 13rem, 6.5rem"
            className="object-cover"
          />
        ) : (
          <span aria-hidden="true">{texts.equipment.noPhotos}</span>
        )}
      </div>

      <div className="flex min-w-0 flex-col gap-1 self-center sm:self-end">
        <span className="font-mono text-xs tracking-[0.14em] text-link uppercase">
          {equipment.brand}
        </span>
        <h1 className="text-2xl leading-tight font-extrabold wrap-break-word text-ink sm:text-3xl">
          {equipment.model}
        </h1>
        <StatusBadge status={equipment.ownershipStatus} />
      </div>

      <div className="col-span-2 flex min-w-0 flex-col gap-4 sm:col-span-1">
        <div className="flex flex-wrap items-center gap-3 rounded-control bg-tag py-2 pr-2 pl-4 text-on-brand">
          <span className="font-mono text-[0.6875rem] tracking-[0.12em] text-brand-soft uppercase">
            {texts.equipment.serialNumber}
          </span>
          {equipment.serialNumber ? (
            <span className="flex-1 font-mono break-all">{equipment.serialNumber}</span>
          ) : (
            <>
              <span className="flex-1 font-mono text-brand-soft">{none}</span>
              {!readOnly && (
                <Link
                  href={`/equipment/${equipment.id}/edit`}
                  className="inline-flex min-h-touch items-center rounded-control bg-accent px-4 text-sm font-bold text-on-accent"
                >
                  {texts.equipment.addSerial}
                </Link>
              )}
            </>
          )}
        </div>

        <div className="flex gap-3 *:flex-auto sm:*:flex-none">{actions}</div>
      </div>
    </article>
  );
}
