import Image from 'next/image';
import Link from 'next/link';
import { photoSrc } from '@/features/photos/photo-src';
import { texts } from '@/shared/messages/texts';
import { StatusBadge } from './status-badge';
import type { EquipmentSummary } from './types';

export function EquipmentCard({ equipment }: { equipment: EquipmentSummary }) {
  const details = [
    texts.equipment.typesShort[equipment.equipmentType],
    equipment.manufactureYear,
  ].filter(Boolean);

  return (
    <li>
      <Link
        href={`/equipment/${equipment.id}`}
        className="group flex h-full flex-col gap-2 rounded-card"
      >
        <div className="relative flex aspect-3/4 items-center justify-center overflow-hidden rounded-card border border-line bg-muted text-sm text-ink-soft">
          {equipment.coverPhotoId ? (
            <Image
              src={photoSrc(equipment.id, equipment.coverPhotoId, 'thumb')}
              alt=""
              fill
              unoptimized
              sizes="(min-width: 64rem) 20vw, (min-width: 40rem) 33vw, 50vw"
              className="object-cover"
            />
          ) : (
            <span aria-hidden="true">{texts.equipment.noPhotos}</span>
          )}
        </div>
        <div className="flex flex-col gap-0.5 px-0.5">
          <span className="font-mono text-xs tracking-[0.12em] text-link uppercase">
            {equipment.brand}
          </span>
          <span className="font-bold text-ink group-hover:underline">{equipment.model}</span>
          <span className="text-sm text-ink-soft">{details.join(' · ')}</span>
          {equipment.ownershipStatus !== 'OWNED' && (
            <StatusBadge status={equipment.ownershipStatus} />
          )}
        </div>
      </Link>
    </li>
  );
}
