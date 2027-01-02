import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { changeStatusAction, deleteEquipmentAction } from '@/features/equipment/actions';
import { DeleteEquipment, EquipmentActions } from '@/features/equipment/equipment-actions';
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
    acquisitionCurrency: 'EUR',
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

  test('It offers stolen and lost for owned equipment, with none chosen', async () => {
    render(<EquipmentActions equipment={equipment()} />);

    await userEvent.click(screen.getByRole('button', { name: 'Cambiar estado' }));

    const options = within(screen.getByRole('dialog')).getAllByRole('radio');
    expect(options.map((option) => option.getAttribute('value'))).toEqual(['STOLEN', 'LOST']);
    for (const option of options) {
      expect(option).not.toBeChecked();
      expect(option).toBeRequired();
    }
  });

  test('It offers only "owned" back for stolen equipment, already chosen', async () => {
    render(<EquipmentActions equipment={equipment({ ownershipStatus: 'STOLEN' })} />);

    await userEvent.click(screen.getByRole('button', { name: 'Cambiar estado' }));

    expect(screen.getByRole('radio', { name: /En posesión/ })).toBeChecked();
    expect(screen.getAllByRole('radio')).toHaveLength(1);
  });

  test('It does not change the status of sold equipment by hand', () => {
    render(<EquipmentActions equipment={equipment({ ownershipStatus: 'SOLD' })} />);

    expect(screen.queryByRole('button', { name: 'Cambiar estado' })).toBeNull();
  });

  test('It changes the status only after saving, with the current version', async () => {
    render(<EquipmentActions equipment={equipment()} />);

    await userEvent.click(screen.getByRole('button', { name: 'Cambiar estado' }));
    await userEvent.click(screen.getByRole('radio', { name: /Robado/ }));
    expect(changeStatusAction).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole('button', { name: 'Guardar estado' }));

    expect(changeStatusAction).toHaveBeenCalledWith(ID, 3, expect.any(FormData));
    expect(vi.mocked(changeStatusAction).mock.calls[0]![2].get('status')).toBe('STOLEN');
  });
});

describe('DeleteEquipment', () => {
  test('It warns that deleting is final and there is no bin', async () => {
    render(<DeleteEquipment equipmentId={ID} />);

    await userEvent.click(screen.getByRole('button', { name: 'Borrar equipo' }));

    const dialog = screen.getByRole('dialog', { name: '¿Borrar este equipo?' });
    expect(dialog).toHaveAccessibleDescription(
      'Se borrará para siempre con todos sus datos. No hay papelera: no se puede deshacer.',
    );
  });

  test('It does not delete when cancelling', async () => {
    render(<DeleteEquipment equipmentId={ID} />);

    await userEvent.click(screen.getByRole('button', { name: 'Borrar equipo' }));
    await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }));

    expect(screen.queryByRole('dialog')).toBeNull();
    expect(deleteEquipmentAction).not.toHaveBeenCalled();
  });

  test('It deletes after confirming', async () => {
    render(<DeleteEquipment equipmentId={ID} />);

    await userEvent.click(screen.getByRole('button', { name: 'Borrar equipo' }));
    await userEvent.click(screen.getByRole('button', { name: 'Borrar definitivamente' }));

    expect(deleteEquipmentAction).toHaveBeenCalledWith(ID, expect.any(FormData));
  });
});
