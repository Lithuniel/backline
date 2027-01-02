import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { suggestBrandsAction } from '@/features/equipment/actions';
import { EquipmentForm } from '@/features/equipment/equipment-form';

vi.mock('@/features/equipment/actions', () => ({ suggestBrandsAction: vi.fn() }));

const action = vi.fn();

beforeEach(() => {
  action.mockReset();
  vi.mocked(suggestBrandsAction).mockReset().mockResolvedValue([]);
});

async function fillMinimum() {
  await userEvent.selectOptions(screen.getByLabelText('Tipo'), 'Guitarra eléctrica');
  await userEvent.type(screen.getByLabelText('Marca'), 'Gibson');
  await userEvent.type(screen.getByLabelText('Modelo'), 'Les Paul');
}

describe('EquipmentForm', () => {
  test('It groups the essential fields in two labelled sections', () => {
    render(<EquipmentForm action={action} cancelHref="/" />);

    expect(screen.getByRole('group', { name: 'Identificación' })).toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Características' })).toBeInTheDocument();
    for (const label of [
      'Tipo',
      'Marca',
      'Modelo',
      'Número de serie',
      'Año de fabricación',
      'Número de cuerdas',
      'País de fabricación',
      'Color',
      'Orientación',
      'Notas',
    ]) {
      expect(screen.getByLabelText(label)).toBeInTheDocument();
    }
    expect(screen.getByRole('link', { name: 'Cancelar' })).toHaveAttribute('href', '/');
  });

  test('It sends what was written to the action', async () => {
    action.mockResolvedValue({});
    render(<EquipmentForm action={action} cancelHref="/" />);

    await fillMinimum();
    await userEvent.click(screen.getByRole('button', { name: 'Guardar' }));

    await waitFor(() => expect(action).toHaveBeenCalledTimes(1));
    const formData: FormData = action.mock.calls[0]![1];
    expect(formData.get('equipmentType')).toBe('ELECTRIC_GUITAR');
    expect(formData.get('brand')).toBe('Gibson');
    expect(formData.get('model')).toBe('Les Paul');
    expect(formData.get('version')).toBeNull();
  });

  test('It shows the errors under each field and keeps what was written', async () => {
    action.mockResolvedValue({
      message: 'Revisa los campos marcados.',
      fieldErrors: {
        model: 'Este campo es obligatorio.',
        numberOfStrings: 'El valor no es válido.',
      },
      values: {
        equipmentType: 'ELECTRIC_GUITAR',
        brand: 'Gibson',
        model: '',
        numberOfStrings: '20',
      },
    });
    render(<EquipmentForm action={action} cancelHref="/" />);

    await fillMinimum();
    await userEvent.click(screen.getByRole('button', { name: 'Guardar' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Revisa los campos marcados.');
    expect(screen.getByLabelText('Modelo')).toHaveAccessibleDescription(
      'Este campo es obligatorio.',
    );
    expect(screen.getByLabelText('Número de cuerdas')).toHaveAccessibleDescription(
      'El valor no es válido.',
    );
    expect(screen.getByLabelText('Marca')).toHaveValue('Gibson');
    expect(screen.getByLabelText('Tipo')).toHaveValue('ELECTRIC_GUITAR');
  });

  test('It cannot be sent twice while saving', async () => {
    let finish: (state: object) => void = () => {};
    action.mockReturnValue(new Promise((resolve) => (finish = resolve)));
    render(<EquipmentForm action={action} cancelHref="/" />);

    await fillMinimum();
    await userEvent.click(screen.getByRole('button', { name: 'Guardar' }));

    const saving = await screen.findByRole('button', { name: 'Guardando…' });
    expect(saving).toBeDisabled();
    await userEvent.click(saving);
    expect(action).toHaveBeenCalledTimes(1);

    finish({});
    expect(await screen.findByRole('button', { name: 'Guardar' })).toBeEnabled();
  });

  test('It edits with the version and the current values', () => {
    render(
      <EquipmentForm
        action={action}
        cancelHref="/equipment/1"
        version={4}
        initialValues={{ equipmentType: 'BASS_GUITAR', brand: 'Fender', model: 'Precision' }}
      />,
    );

    expect(screen.getByLabelText('Tipo')).toHaveValue('BASS_GUITAR');
    expect(screen.getByLabelText('Modelo')).toHaveValue('Precision');
    expect(document.querySelector('input[name="version"]')).toHaveValue('4');
  });

  test('It keeps what was written after a conflict and saves with the new version', async () => {
    action.mockResolvedValueOnce({
      conflict: true,
      message: 'Los datos de este equipo se han actualizado en otra sesión.',
      values: { equipmentType: 'BASS_GUITAR', brand: 'Fender', model: 'Jazz Bass' },
      version: 5,
    });
    render(
      <EquipmentForm
        action={action}
        cancelHref="/equipment/1"
        version={4}
        initialValues={{ equipmentType: 'BASS_GUITAR', brand: 'Fender', model: 'Precision' }}
      />,
    );

    await userEvent.clear(screen.getByLabelText('Modelo'));
    await userEvent.type(screen.getByLabelText('Modelo'), 'Jazz Bass');
    await userEvent.click(screen.getByRole('button', { name: 'Guardar' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('se han actualizado en otra sesión');
    expect(screen.getByLabelText('Modelo')).toHaveValue('Jazz Bass');
    expect(document.querySelector('input[name="version"]')).toHaveValue('5');
  });

  test('It suggests brands while typing', async () => {
    vi.mocked(suggestBrandsAction).mockResolvedValue(['Gibson', 'Gretsch']);
    render(<EquipmentForm action={action} cancelHref="/" />);

    await userEvent.type(screen.getByLabelText('Marca'), 'G');

    await waitFor(() => expect(suggestBrandsAction).toHaveBeenCalledWith('G'));
    const listId = screen.getByLabelText('Marca').getAttribute('list');
    await waitFor(() =>
      expect(
        Array.from(document.querySelectorAll(`#${CSS.escape(listId!)} option`)).map((option) =>
          option.getAttribute('value'),
        ),
      ).toEqual(['Gibson', 'Gretsch']),
    );
  });

  test('It folds the optional sections on a new equipment', () => {
    render(<EquipmentForm action={action} cancelHref="/" />);

    expect(screen.getByRole('group', { name: 'Más detalles' })).toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Adquisición' })).toBeInTheDocument();
    expect(screen.getByLabelText('Peso (kg)')).not.toBeVisible();
    expect(screen.getByLabelText('Valor (€)')).not.toBeVisible();
  });

  test('It unfolds only the section that already has data', () => {
    render(
      <EquipmentForm action={action} cancelHref="/" initialValues={{ acquisitionValue: '1800' }} />,
    );

    expect(screen.getByLabelText('Valor (€)')).toBeVisible();
    expect(screen.getByLabelText('Valor (€)')).toHaveValue('1800');
    expect(screen.getByLabelText('Peso (kg)')).not.toBeVisible();
  });

  test('It unfolds the section with an error so that it can be seen', async () => {
    action.mockResolvedValue({
      fieldErrors: { weightKg: 'Peso no válido.' },
      values: { weightKg: 'mucho' },
    });
    render(<EquipmentForm action={action} cancelHref="/" />);

    await userEvent.click(screen.getByRole('button', { name: 'Guardar' }));

    expect(await screen.findByText('Peso no válido.')).toBeVisible();
    expect(screen.getByLabelText('Peso (kg)')).toHaveValue('mucho');
  });

  test('It asks for the case notes only when there is a case', async () => {
    render(<EquipmentForm action={action} cancelHref="/" initialValues={{ weightKg: '3,8' }} />);
    expect(screen.queryByLabelText('Notas del estuche')).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('checkbox', { name: 'Incluye estuche' }));

    expect(screen.getByLabelText('Notas del estuche')).toBeVisible();
  });
});
