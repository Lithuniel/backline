import Image from 'next/image';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { photoSrc } from '@/features/photos/photo-src';
import { texts } from '@/shared/messages/texts';
import { StatusBadge } from './status-badge';
import type { Equipment } from './types';

function Datum({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1 border-t border-dashed border-rule py-3">
      <dt className="tracking-0.1em font-mono text-[0.6875rem] text-ink-soft uppercase">{label}</dt>
      <dd className="font-bold text-ink">{children}</dd>
    </div>
  );
}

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
  const strings = equipment.stringDetails;

  return (
    <article className="flex flex-col gap-6 rounded-[1.375rem] border-[1.5px] border-ink bg-surface p-5 sm:flex-row sm:p-7">
      <div className="relative flex aspect-3/4 w-full max-w-70 items-center justify-center self-center overflow-hidden rounded-card border border-line bg-muted text-sm text-ink-soft sm:self-start">
        {coverPhotoId ? (
          <Image
            src={photoSrc(equipment.id, coverPhotoId, 'full')}
            alt={texts.photos.coverAlt(`${equipment.brand} ${equipment.model}`)}
            fill
            unoptimized
            loading="eager"
            sizes="17.5rem"
            className="object-cover"
          />
        ) : (
          <span aria-hidden="true">{texts.equipment.noPhotos}</span>
        )}
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-4">
        <div className="flex flex-col gap-1">
          <span className="font-mono text-xs tracking-[0.14em] text-link uppercase">
            {equipment.brand}
          </span>
          <h1 className="text-3xl leading-tight font-extrabold wrap-break-word text-ink">
            {equipment.model}
          </h1>
          <StatusBadge status={equipment.ownershipStatus} />
        </div>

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

        <dl className="grid grid-cols-2 gap-x-5 sm:grid-cols-3">
          <Datum label={texts.equipment.type}>
            {texts.equipment.types[equipment.equipmentType]}
          </Datum>
          <Datum label={texts.equipment.manufactureYear}>{equipment.manufactureYear ?? none}</Datum>
          <Datum label={texts.equipment.color}>{equipment.color ?? none}</Datum>
          <Datum label={texts.equipment.numberOfStrings}>{strings?.numberOfStrings ?? none}</Datum>
          <Datum label={texts.equipment.handedness}>
            {strings?.handedness ? texts.equipment.handednessValues[strings.handedness] : none}
          </Datum>
          <Datum label={texts.equipment.status}>
            {texts.equipment.statuses[equipment.ownershipStatus]}
          </Datum>
        </dl>

        {equipment.notes && (
          <div className="flex flex-col gap-1">
            <h2 className="font-mono text-[0.6875rem] tracking-widest text-ink-soft uppercase">
              {texts.equipment.notes}
            </h2>
            <p className="whitespace-pre-line text-ink">{equipment.notes}</p>
          </div>
        )}

        <div className="flex flex-wrap gap-3">{actions}</div>
      </div>
    </article>
  );
}
