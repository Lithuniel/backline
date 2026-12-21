import type { Metadata } from 'next';
import { updateEquipmentAction } from '@/features/equipment/actions';
import { EquipmentForm } from '@/features/equipment/equipment-form';
import { toFormValues } from '@/features/equipment/schemas';
import { loadEquipment } from '@/features/equipment/queries';
import { texts } from '@/shared/messages/texts';

export const metadata: Metadata = { title: texts.equipment.editTitle };

type EditEquipmentPageProps = { params: Promise<{ id: string }> };

export default async function EditEquipmentPage({ params }: EditEquipmentPageProps) {
  const equipment = await loadEquipment((await params).id);

  return (
    <div className="mx-auto flex max-w-xl flex-col gap-5">
      <h1 className="text-3xl font-extrabold text-ink">{texts.equipment.editTitle}</h1>
      <EquipmentForm
        action={updateEquipmentAction.bind(null, equipment.id)}
        initialValues={toFormValues(equipment)}
        version={equipment.version}
        cancelHref={`/equipment/${equipment.id}`}
      />
    </div>
  );
}
