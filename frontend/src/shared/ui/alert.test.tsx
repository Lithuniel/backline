import { render, screen } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import { Alert } from '@/shared/ui/alert';

describe('Alert', () => {
  test('It announces an error immediately', () => {
    render(<Alert tone="error">El correo o la contraseña no son correctos.</Alert>);

    expect(screen.getByRole('alert')).toHaveTextContent(
      'El correo o la contraseña no son correctos.',
    );
  });

  test('It announces other messages politely', () => {
    render(<Alert tone="success">Guardado.</Alert>);

    expect(screen.getByRole('status')).toHaveTextContent('Guardado.');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});
