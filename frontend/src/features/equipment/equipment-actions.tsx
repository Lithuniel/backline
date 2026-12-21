import Link from 'next/link';
import { texts } from '@/shared/messages/texts';
import { ConfirmDialog } from '@/shared/ui/confirm-dialog';
import { changeStatusAction, deleteEquipmentAction } from './actions';
import { manualTargets } from './status-transitions';
import type { Equipment } from './types';

export function EquipmentActions({ equipment }: { equipment: Equipment }) {
  return (
    <>
      <Link
        href={`/equipment/${equipment.id}/edit`}
        className="inline-flex min-h-touch items-center justify-center rounded-control bg-primary px-5 font-semibold text-on-primary hover:bg-primary-hover"
      >
        {texts.equipment.edit}
      </Link>
      {manualTargets(equipment.ownershipStatus).map((target) => {
        const label = texts.equipment.statuses[target];
        return (
          <ConfirmDialog
            key={target}
            tone="primary"
            triggerVariant="secondary"
            triggerLabel={texts.equipment.markAs(label)}
            title={texts.equipment.statusTitle(label)}
            description={texts.equipment.statusBody}
            confirmLabel={texts.equipment.confirm}
            action={changeStatusAction.bind(null, equipment.id, equipment.version, target)}
          />
        );
      })}
      <ConfirmDialog
        tone="danger"
        triggerLabel={texts.equipment.delete}
        title={texts.equipment.deleteTitle}
        description={texts.equipment.deleteBody}
        confirmLabel={texts.equipment.deleteConfirm}
        action={deleteEquipmentAction.bind(null, equipment.id)}
      />
    </>
  );
}
