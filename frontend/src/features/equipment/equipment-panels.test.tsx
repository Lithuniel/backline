import { render, screen } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import {
  AcquisitionPanel,
  DetailsPanel,
  GeneralPanel,
} from '@/features/equipment/equipment-panels';
import { equipmentFormSchema, toCreateRequest } from '@/features/equipment/schemas';
import type { Equipment } from '@/features/equipment/types';

function equipmentWith(fields: Record<string, string> = {}): Equipment {
  return {
    ...toCreateRequest(
      equipmentFormSchema('2026-12-31').parse({
        equipmentType: 'ELECTRIC_GUITAR',
        brand: 'PRS',
        model: 'P24',
        ...fields,
      }),
    ),
    id: '0192f5a4-7c1e-7a3b-9d2e-5f6a7b8c9d0e',
    ownershipStatus: 'OWNED',
    version: 1,
    createdAt: '2026-12-01T10:00:00Z',
    updatedAt: '2026-12-01T10:00:00Z',
    warnings: [],
  };
}

function datum(label: string) {
  return screen.getByText(label, { selector: 'dt' }).nextElementSibling;
}

describe('GeneralPanel', () => {
  test('It shows the main data and the notes', () => {
    render(
      <GeneralPanel
        equipment={equipmentWith({
          manufactureYear: '2014',
          color: 'Amber Sunburst',
          numberOfStrings: '6',
          handedness: 'RIGHT',
          countryOfManufacture: 'Estados Unidos',
          notes: 'Cuerdas 10-46',
        })}
      />,
    );

    expect(datum('Tipo')).toHaveTextContent('Eléctrica');
    expect(datum('Año')).toHaveTextContent('2014');
    expect(datum('Color')).toHaveTextContent('Amber Sunburst');
    expect(datum('Cuerdas')).toHaveTextContent('6');
    expect(datum('Orientación')).toHaveTextContent('Diestra');
    expect(datum('País')).toHaveTextContent('Estados Unidos');
    expect(screen.getByText('Cuerdas 10-46')).toBeVisible();
  });

  test('It says what is not recorded', () => {
    render(<GeneralPanel equipment={equipmentWith()} />);

    expect(datum('Año')).toHaveTextContent('Sin registrar');
  });
});

describe('DetailsPanel', () => {
  test('It shows the details in words', () => {
    render(
      <DetailsPanel
        equipment={equipmentWith({
          physicalCondition: 'NEEDS_REPAIR',
          finishType: 'NITROCELLULOSE',
          finishNotes: 'Envejecido',
          weightKg: '3,85',
          usualLocation: 'Casa',
          hasCase: 'on',
          caseNotes: 'Marrón, original',
          modifications: 'Pastillas cambiadas',
          distinguishingMarks: 'Golpe en la pala',
        })}
      />,
    );

    expect(datum('Estado físico')).toHaveTextContent('Necesita reparación');
    expect(datum('Acabado')).toHaveTextContent('NitrocelulosaEnvejecido');
    expect(datum('Peso')).toHaveTextContent('3,85 kg');
    expect(datum('Ubicación')).toHaveTextContent('Casa');
    expect(datum('Estuche incluido')).toHaveTextContent('Sí');
    expect(datum('Notas del estuche')).toHaveTextContent('Marrón, original');
    for (const text of ['Pastillas cambiadas', 'Golpe en la pala']) {
      expect(screen.getByText(text)).toBeVisible();
    }
  });

  test('It says what is not recorded and leaves out the empty long texts', () => {
    render(<DetailsPanel equipment={equipmentWith()} />);

    expect(datum('Peso')).toHaveTextContent('Sin registrar');
    expect(datum('Estuche incluido')).toHaveTextContent('No');
    expect(screen.queryByText('Modificaciones')).not.toBeInTheDocument();
  });

  test('It shows the finish detail alone when the finish type is missing', () => {
    render(<DetailsPanel equipment={equipmentWith({ finishNotes: 'Mate' })} />);

    expect(datum('Acabado')).toHaveTextContent(/^Mate$/);
  });
});

describe('AcquisitionPanel', () => {
  test('It shows the acquisition in words', () => {
    render(
      <AcquisitionPanel
        equipment={equipmentWith({
          acquisitionType: 'PURCHASE',
          acquisitionDate: '2021-03-12',
          acquisitionValue: '1.800',
          acquisitionCondition: 'USED',
        })}
      />,
    );

    expect(datum('Procedencia')).toHaveTextContent('Compra');
    expect(datum('Fecha')).toHaveTextContent('12 mar 2021');
    expect(datum('Precio pagado')).toHaveTextContent('1.800 €');
    expect(datum('Condición')).toHaveTextContent('Usado');
    expect(datum('Factura')).toHaveTextContent('Sin registrar');
  });

  test('It shows the value in the currency of the purchase', () => {
    render(
      <AcquisitionPanel
        equipment={equipmentWith({
          acquisitionType: 'PURCHASE',
          acquisitionValue: '1.800',
          acquisitionCurrency: 'JPY',
        })}
      />,
    );

    expect(datum('Precio pagado')).toHaveTextContent('1.800 JPY');
  });

  test.each([
    ['EXCHANGE', 'Valor acordado'],
    ['GIFT', 'Valor aproximado'],
    ['', 'Valor'],
  ])('It names the value of an acquisition of type %j', (acquisitionType, label) => {
    render(
      <AcquisitionPanel equipment={equipmentWith({ acquisitionType, acquisitionValue: '0' })} />,
    );

    expect(datum(label)).toHaveTextContent('0 €');
  });
});
