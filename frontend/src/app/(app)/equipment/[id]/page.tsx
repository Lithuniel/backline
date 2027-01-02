import type { Metadata } from 'next';
import Link from 'next/link';
import { isReadOnlySession } from '@/features/auth/demo-session';
import { DeleteEquipment, EquipmentActions } from '@/features/equipment/equipment-actions';
import { EquipmentDetail } from '@/features/equipment/equipment-detail';
import {
  AcquisitionPanel,
  DetailsPanel,
  GeneralPanel,
} from '@/features/equipment/equipment-panels';
import { loadEquipment, loadEquipmentPhotos } from '@/features/equipment/queries';
import { EQUIPMENT_WARNINGS } from '@/features/equipment/types';
import { PhotoGallery } from '@/features/photos/photo-gallery';
import { PhotoUploader } from '@/features/photos/photo-uploader';
import { DEFAULT_ERROR_MESSAGE, messageFor } from '@/shared/messages/errors';
import { texts } from '@/shared/messages/texts';
import { EQUIPMENT_LIST_PATH } from '@/shared/navigation/paths';
import { Alert } from '@/shared/ui/alert';
import { Tabs } from '@/shared/ui/tabs';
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
  const { id } = await params;
  const [equipment, photos, readOnly] = await Promise.all([
    loadEquipment(id),
    loadEquipmentPhotos(id),
    isReadOnlySession(),
  ]);
  const query = await searchParams;
  const warnings = EQUIPMENT_WARNINGS.filter((warning) => all(query.warning).includes(warning));
  const knownError = STATUS_ERRORS.find((code) => code === query.error);
  const errorMessage = knownError ? messageFor(knownError) : DEFAULT_ERROR_MESSAGE;

  return (
    <div className="flex flex-col gap-4">
      <Link href={EQUIPMENT_LIST_PATH} className="w-fit py-2 text-sm font-semibold text-link">
        ← {texts.equipment.back}
      </Link>
      {query.saved === '1' && <Alert tone="success">{texts.equipment.saved}</Alert>}
      {warnings.map((warning) => (
        <Alert key={warning} tone="info">
          {texts.equipment.warnings[warning]}
        </Alert>
      ))}
      {query.error && <Alert tone="error">{errorMessage}</Alert>}
      <EquipmentDetail
        equipment={equipment}
        coverPhotoId={photos[0]?.id ?? null}
        actions={readOnly ? null : <EquipmentActions equipment={equipment} />}
        readOnly={readOnly}
      />
      <Tabs
        label={texts.equipment.tabsLabel}
        tabs={[
          {
            id: 'general',
            label: texts.equipment.tabGeneral,
            content: <GeneralPanel equipment={equipment} />,
          },
          {
            id: 'details',
            label: texts.equipment.tabDetails,
            content: <DetailsPanel equipment={equipment} />,
          },
          {
            id: 'acquisition',
            label: texts.equipment.sectionAcquisition,
            content: <AcquisitionPanel equipment={equipment} />,
          },
          {
            id: 'photos',
            label: texts.photos.tab(photos.length),
            content: (
              <div className="flex flex-col gap-4">
                {!readOnly && (
                  <PhotoUploader equipmentId={equipment.id} photoCount={photos.length} />
                )}
                <PhotoGallery equipmentId={equipment.id} photos={photos} readOnly={readOnly} />
              </div>
            ),
          },
        ]}
      />
      {!readOnly && (
        <div className="flex justify-center sm:justify-end">
          <DeleteEquipment equipmentId={equipment.id} />
        </div>
      )}
    </div>
  );
}
