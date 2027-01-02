import Link from 'next/link';
import { texts } from '@/shared/messages/texts';
import { ConfirmDialog } from '@/shared/ui/confirm-dialog';
import { changeStatusAction, deleteEquipmentAction } from './actions';
import { manualTargets } from './status-transitions';
import type { Equipment } from './types';

export function EquipmentActions({ equipment }: { equipment: Equipment }) {
  const targets = manualTargets(equipment.ownershipStatus);

  return (
    <>
      <Link
        href={`/equipment/${equipment.id}/edit`}
        className="inline-flex min-h-touch items-center justify-center rounded-control bg-primary px-5 font-semibold text-on-primary hover:bg-primary-hover"
      >
        {texts.equipment.edit}
      </Link>
      {targets.length > 0 && (
        <ConfirmDialog
          tone="primary"
          triggerVariant="secondary"
          triggerLabel={texts.equipment.changeStatus}
          title={texts.equipment.changeStatus}
          description={texts.equipment.statusBody}
          confirmLabel={texts.equipment.statusConfirm}
          action={changeStatusAction.bind(null, equipment.id, equipment.version)}
        >
          <div className="flex flex-col gap-2">
            {targets.map((target) => (
              <label
                key={target}
                className="flex cursor-pointer items-center gap-3 rounded-control border border-line px-4 py-3 has-checked:border-primary has-checked:bg-muted"
              >
                <input
                  type="radio"
                  name="status"
                  value={target}
                  required
                  defaultChecked={targets.length === 1}
                  className="size-5 shrink-0 accent-primary"
                />
                <span className="flex flex-col">
                  <span className="font-semibold text-ink">{texts.equipment.statuses[target]}</span>
                  <span className="text-sm text-ink-soft">
                    {texts.equipment.statusDescriptions[target]}
                  </span>
                </span>
              </label>
            ))}
          </div>
        </ConfirmDialog>
      )}
    </>
  );
}

function TrashIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="size-4.5"
    >
      <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5" />
    </svg>
  );
}

export function DeleteEquipment({ equipmentId }: { equipmentId: string }) {
  return (
    <ConfirmDialog
      tone="danger"
      triggerVariant="dangerSoft"
      triggerIcon={<TrashIcon />}
      triggerLabel={texts.equipment.delete}
      title={texts.equipment.deleteTitle}
      description={texts.equipment.deleteBody}
      confirmLabel={texts.equipment.deleteConfirm}
      action={deleteEquipmentAction.bind(null, equipmentId)}
    />
  );
}
