import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { changeStatusAction, deleteEquipmentAction } from '@/features/equipment/actions';
import { EquipmentActions } from '@/features/equipment/equipment-actions';
import type { Equipment } from '@/features/equipment/types';

vi.mock('@/features/equipment/actions', () => ({
  changeStatusAction: vi.fn(),
  deleteEquipmentAction: vi.fn(),
}));

const ID = '0192f5a4-7c1e-7a3b-9d2e-5f6a7b8c9d0e';

function equipment(overrides: Partial<Equipment> = {}): Equipment {
  return {
    id: ID,
    equipmentType: 'ELECTRIC_GUITAR',
    brand: 'PRS',
    model: 'Modern Eagle V',
    serialNumber: null,
    manufactureYear: null,
    countryOfManufacture: null,
    color: null,
    modifications: null,
    distinguishingMarks: null,
    weightKg: null,
    acquisitionType: null,
    acquisitionDate: null,
    acquisitionValue: null,
    acquisitionCondition: null,
    invoiceNumber: null,
    physicalCondition: null,
    usualLocation: null,
    hasCase: false,
    caseNotes: null,
    notes: null,
    stringDetails: null,
    ownershipStatus: 'OWNED',
    version: 3,
    createdAt: '2026-12-01T10:00:00Z',
    updatedAt: '2026-12-01T10:00:00Z',
    warnings: [],
    ...overrides,
  };
}

beforeEach(() => {
  vi.mocked(changeStatusAction).mockReset().mockResolvedValue(undefined);
  vi.mocked(deleteEquipmentAction).mockReset().mockResolvedValue(undefined);
});

describe('EquipmentActions', () => {
  test('It links to the edit form', () => {
    render(<EquipmentActions equipment={equipment()} />);

    expect(screen.getByRole('link', { name: 'Editar' })).toHaveAttribute(
      'href',
      `/equipment/${ID}/edit`,
    );
  });

  test('It offers stolen and lost for owned equipment, never sold, exchanged or gifted', () => {
    render(<EquipmentActions equipment={equipment()} />);

    expect(screen.getByRole('button', { name: 'Marcar como «Robado»' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Marcar como «Perdido»' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Vendido|Cambiado|Regalado/ })).toBeNull();
  });

  test('It offers only "owned" back for stolen equipment', () => {
    render(<EquipmentActions equipment={equipment({ ownershipStatus: 'STOLEN' })} />);

    expect(screen.getByRole('button', { name: 'Marcar como «En posesión»' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Marcar como «Perdido»' })).toBeNull();
  });

  test('It changes the status only after confirming, with the current version', async () => {
    render(<EquipmentActions equipment={equipment()} />);

    await userEvent.click(screen.getByRole('button', { name: 'Marcar como «Robado»' }));
    expect(changeStatusAction).not.toHaveBeenCalled();
    await userEvent.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: 'Confirmar' }),
    );

    expect(changeStatusAction).toHaveBeenCalledWith(ID, 3, 'STOLEN', expect.any(FormData));
  });

  test('It warns that deleting is final and there is no bin', async () => {
    render(<EquipmentActions equipment={equipment()} />);

    await userEvent.click(screen.getByRole('button', { name: 'Borrar' }));

    const dialog = screen.getByRole('dialog', { name: '¿Borrar este equipo?' });
    expect(dialog).toHaveAccessibleDescription(
      'Se borrará para siempre con todos sus datos. No hay papelera: no se puede deshacer.',
    );
  });

  test('It does not delete when cancelling', async () => {
    render(<EquipmentActions equipment={equipment()} />);

    await userEvent.click(screen.getByRole('button', { name: 'Borrar' }));
    await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }));

    expect(screen.queryByRole('dialog')).toBeNull();
    expect(deleteEquipmentAction).not.toHaveBeenCalled();
  });

  test('It deletes after confirming', async () => {
    render(<EquipmentActions equipment={equipment()} />);

    await userEvent.click(screen.getByRole('button', { name: 'Borrar' }));
    await userEvent.click(screen.getByRole('button', { name: 'Borrar definitivamente' }));

    expect(deleteEquipmentAction).toHaveBeenCalledWith(ID, expect.any(FormData));
  });
});
