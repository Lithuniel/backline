import { render, screen } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import { SelectField } from '@/shared/ui/select-field';

const options = [
  { value: 'RIGHT', label: 'Diestra' },
  { value: 'LEFT', label: 'Zurda' },
];

describe('SelectField', () => {
  test('It labels the select and lists the placeholder first', () => {
    render(
      <SelectField
        label="Orientación"
        name="handedness"
        options={options}
        placeholder="Sin indicar"
      />,
    );

    const select = screen.getByLabelText('Orientación');
    expect(select).toHaveAttribute('name', 'handedness');
    expect(screen.getAllByRole('option').map((option) => option.textContent)).toEqual([
      'Sin indicar',
      'Diestra',
      'Zurda',
    ]);
  });

  test('It links the error to the select', () => {
    render(
      <SelectField
        label="Tipo"
        name="equipmentType"
        options={options}
        error="Este campo es obligatorio."
      />,
    );

    const select = screen.getByLabelText('Tipo');
    expect(select).toHaveAttribute('aria-invalid', 'true');
    expect(select).toHaveAccessibleDescription('Este campo es obligatorio.');
  });
});
