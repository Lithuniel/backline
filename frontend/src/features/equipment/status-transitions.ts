import type { ManualStatus, OwnershipStatus } from './types';

const MANUAL_TARGETS: Partial<Record<OwnershipStatus, readonly ManualStatus[]>> = {
  OWNED: ['STOLEN', 'LOST'],
  STOLEN: ['OWNED'],
  LOST: ['OWNED'],
};

export function manualTargets(status: OwnershipStatus): readonly ManualStatus[] {
  return MANUAL_TARGETS[status] ?? [];
}
