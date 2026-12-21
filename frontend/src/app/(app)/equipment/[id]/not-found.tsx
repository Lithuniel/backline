import Link from 'next/link';
import { texts } from '@/shared/messages/texts';
import { EmptyState } from '@/shared/ui/empty-state';

export default function EquipmentNotFound() {
  return (
    <EmptyState
      title={texts.equipment.notFoundTitle}
      description={texts.equipment.notFoundBody}
      action={
        <Link
          href="/"
          className="inline-flex min-h-touch items-center justify-center rounded-control border border-line bg-surface px-5 font-semibold text-ink"
        >
          {texts.equipment.back}
        </Link>
      }
    />
  );
}
