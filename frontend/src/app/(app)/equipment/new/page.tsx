import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { isReadOnlySession } from '@/features/auth/demo-session';
import { createEquipmentAction } from '@/features/equipment/actions';
import { EquipmentForm } from '@/features/equipment/equipment-form';
import { texts } from '@/shared/messages/texts';

export const metadata: Metadata = { title: texts.equipment.newTitle };

export default async function NewEquipmentPage() {
  if (await isReadOnlySession()) {
    redirect('/');
  }

  return (
    <div className="mx-auto flex max-w-xl flex-col gap-5">
      <h1 className="text-3xl font-extrabold text-ink">{texts.equipment.newTitle}</h1>
      <EquipmentForm action={createEquipmentAction} cancelHref="/" />
    </div>
  );
}
