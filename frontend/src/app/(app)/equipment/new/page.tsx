import type { Metadata } from 'next';
import { createEquipmentAction } from '@/features/equipment/actions';
import { EquipmentForm } from '@/features/equipment/equipment-form';
import { texts } from '@/shared/messages/texts';

export const metadata: Metadata = { title: texts.equipment.newTitle };

export default function NewEquipmentPage() {
  return (
    <div className="mx-auto flex max-w-xl flex-col gap-5">
      <h1 className="text-3xl font-extrabold text-ink">{texts.equipment.newTitle}</h1>
      <EquipmentForm action={createEquipmentAction} cancelHref="/" />
    </div>
  );
}
