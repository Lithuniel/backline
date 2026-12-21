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
    render(<EquipmentDetail equipment={equipment} actions={null} />);

    expect(screen.getByRole('heading', { level: 1, name: 'Modern Eagle V' })).toBeInTheDocument();
    expect(datum('Tipo')).toHaveTextContent('Guitarra eléctrica');
    expect(datum('Color')).toHaveTextContent('Faded Whale Blue');
    expect(datum('Número de cuerdas')).toHaveTextContent('6');
    expect(datum('Orientación')).toHaveTextContent('Diestra');
    expect(datum('Estado')).toHaveTextContent('Perdido');
    expect(screen.getByText('Cuerdas 10-46')).toBeInTheDocument();
  });

  test('It shows a missing serial number as not recorded, with a link to add it', () => {
    render(<EquipmentDetail equipment={equipment} actions={null} />);

    expect(datum('Año de fabricación')).toHaveTextContent('Sin registrar');
    expect(screen.getByRole('link', { name: 'Añadir' })).toHaveAttribute(
      'href',
      '/equipment/0192f5a4-7c1e-7a3b-9d2e-5f6a7b8c9d0e/edit',
    );
  });

  test('It shows the serial number when there is one', () => {
    render(
      <EquipmentDetail equipment={{ ...equipment, serialNumber: '24012345' }} actions={null} />,
    );

    expect(screen.getByText('24012345')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Añadir' })).toBeNull();
  });
});
