import { render, screen } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import { EquipmentDetail } from '@/features/equipment/equipment-detail';
import { toCreateRequest } from '@/features/equipment/schemas';
import type { Equipment } from '@/features/equipment/types';

const equipment: Equipment = {
  ...toCreateRequest({
    equipmentType: 'ELECTRIC_GUITAR',
    brand: 'PRS',
    model: 'Modern Eagle V',
    serialNumber: null,
    manufactureYear: null,
    color: 'Faded Whale Blue',
    numberOfStrings: 6,
    handedness: 'RIGHT',
    notes: 'Cuerdas 10-46',
  }),
  id: '0192f5a4-7c1e-7a3b-9d2e-5f6a7b8c9d0e',
  ownershipStatus: 'LOST',
  version: 1,
  createdAt: '2026-12-01T10:00:00Z',
  updatedAt: '2026-12-01T10:00:00Z',
  warnings: [],
};

function datum(label: string) {
  return screen.getByText(label, { selector: 'dt' }).nextElementSibling;
}

describe('EquipmentDetail', () => {
  test('It shows the data grouped, with the model as the page title', () => {
    render(<EquipmentDetail equipment={equipment} coverPhotoId={null} actions={null} />);

    expect(screen.getByRole('heading', { level: 1, name: 'Modern Eagle V' })).toBeInTheDocument();
    expect(datum('Tipo')).toHaveTextContent('Guitarra eléctrica');
    expect(datum('Color')).toHaveTextContent('Faded Whale Blue');
    expect(datum('Número de cuerdas')).toHaveTextContent('6');
    expect(datum('Orientación')).toHaveTextContent('Diestra');
    expect(datum('Estado')).toHaveTextContent('Perdido');
    expect(screen.getByText('Cuerdas 10-46')).toBeInTheDocument();
  });

  test('It shows a missing serial number as not recorded, with a link to add it', () => {
    render(<EquipmentDetail equipment={equipment} coverPhotoId={null} actions={null} />);

    expect(datum('Año de fabricación')).toHaveTextContent('Sin registrar');
    expect(screen.getByRole('link', { name: 'Añadir' })).toHaveAttribute(
      'href',
      '/equipment/0192f5a4-7c1e-7a3b-9d2e-5f6a7b8c9d0e/edit',
    );
  });

  test('It shows the serial number when there is one', () => {
    render(
      <EquipmentDetail
        equipment={{ ...equipment, serialNumber: '24012345' }}
        coverPhotoId={null}
        actions={null}
      />,
    );

    expect(screen.getByText('24012345')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Añadir' })).toBeNull();
  });

  test('It shows the cover photo when there is one', () => {
    const photoId = '9a8b7c6d-5e4f-4a3b-9c1d-0e9f8a7b6c5d';
    render(<EquipmentDetail equipment={equipment} coverPhotoId={photoId} actions={null} />);

    expect(screen.getByRole('img', { name: 'Foto de PRS Modern Eagle V' })).toHaveAttribute(
      'src',
      `/photos/${equipment.id}/${photoId}?size=full`,
    );
    expect(screen.queryByText('Sin fotos')).not.toBeInTheDocument();
  });

  test('It says there are no photos when there is no cover', () => {
    render(<EquipmentDetail equipment={equipment} coverPhotoId={null} actions={null} />);

    expect(screen.getByText('Sin fotos')).toBeInTheDocument();
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
  });

  test('It does not offer to add the serial number in read-only mode', () => {
    render(<EquipmentDetail equipment={equipment} coverPhotoId={null} actions={null} readOnly />);

    expect(screen.getByText('Número de serie').nextElementSibling).toHaveTextContent(
      'Sin registrar',
    );
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });
});
