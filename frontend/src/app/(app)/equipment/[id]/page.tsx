import type { Metadata } from 'next';
import Link from 'next/link';
import { EquipmentActions } from '@/features/equipment/equipment-actions';
import { EquipmentDetail } from '@/features/equipment/equipment-detail';
import { loadEquipment } from '@/features/equipment/queries';
import { EQUIPMENT_WARNINGS } from '@/features/equipment/types';
import { messageFor } from '@/shared/messages/errors';
import { texts } from '@/shared/messages/texts';
import { Alert } from '@/shared/ui/alert';
import type { SearchParams } from '@/features/equipment/list-filters';

const STATUS_ERRORS = ['VERSION_CONFLICT', 'INVALID_STATUS_TRANSITION', 'EQUIPMENT_NOT_FOUND'];

type EquipmentPageProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<SearchParams>;
};

function all(value: string | string[] | undefined): string[] {
  return value === undefined ? [] : Array.isArray(value) ? value : [value];
}

export async function generateMetadata({ params }: EquipmentPageProps): Promise<Metadata> {
  const equipment = await loadEquipment((await params).id);
  return { title: `${equipment.brand} ${equipment.model}` };
}

export default async function EquipmentPage({ params, searchParams }: EquipmentPageProps) {
  const equipment = await loadEquipment((await params).id);
  const query = await searchParams;
  const warnings = EQUIPMENT_WARNINGS.filter((warning) => all(query.warning).includes(warning));
  const error = STATUS_ERRORS.find((code) => code === query.error);

  return (
    <div className="flex flex-col gap-4">
      <Link href="/" className="w-fit py-2 text-sm font-semibold text-link">
        ← {texts.equipment.back}
      </Link>
      {query.saved === '1' && <Alert tone="success">{texts.equipment.saved}</Alert>}
      {warnings.map((warning) => (
        <Alert key={warning} tone="info">
          {texts.equipment.warnings[warning]}
        </Alert>
      ))}
      {error && <Alert tone="error">{messageFor(error)}</Alert>}
      <EquipmentDetail equipment={equipment} actions={<EquipmentActions equipment={equipment} />} />
    </div>
  );
}
