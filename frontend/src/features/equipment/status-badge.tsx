import { texts } from '@/shared/messages/texts';
import type { OwnershipStatus } from './types';

const ALERT_STATUSES: readonly OwnershipStatus[] = ['STOLEN', 'LOST'];

export function StatusBadge({ status }: { status: OwnershipStatus }) {
  const tone = ALERT_STATUSES.includes(status)
    ? 'border-danger bg-danger-bg text-danger'
    : 'border-line bg-muted text-ink';
  return (
    <span
      className={`inline-flex w-fit items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${tone}`}
    >
      {texts.equipment.statuses[status]}
    </span>
  );
}
