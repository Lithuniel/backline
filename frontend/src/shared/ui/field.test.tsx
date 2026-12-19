import { render, screen } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import { Field } from '@/shared/ui/field';

describe('Field', () => {
  test('It links the label to the input', () => {
    render(<Field label="Correo electrónico" name="email" type="email" />);

    const input = screen.getByLabelText('Correo electrónico');
    expect(input).toHaveAttribute('name', 'email');
    expect(input).toHaveAttribute('type', 'email');
  });

  test('It shows the error and marks the input as invalid', () => {
    render(<Field label="Correo electrónico" name="email" error="Escribe un correo válido." />);

    const input = screen.getByLabelText('Correo electrónico');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAccessibleDescription('Escribe un correo válido.');
  });

  test('It describes the input with its hint', () => {
    render(<Field label="Contraseña" name="password" hint="Mínimo 8 caracteres." />);

    expect(screen.getByLabelText('Contraseña')).toHaveAccessibleDescription('Mínimo 8 caracteres.');
  });

  test('It is valid when there is no error', () => {
    render(<Field label="Nombre" name="displayName" />);

    expect(screen.getByLabelText('Nombre')).not.toHaveAttribute('aria-invalid');
  });

  test('It has a 44 px touch target', () => {
    render(<Field label="Nombre" name="displayName" />);

    expect(screen.getByLabelText('Nombre')).toHaveClass('min-h-touch');
  });
});
