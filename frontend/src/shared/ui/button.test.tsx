import { render, screen } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import { Button } from '@/shared/ui/button';

describe('Button', () => {
  test('It is a plain button by default, so it never submits a form by accident', () => {
    render(<Button>Guardar</Button>);

    expect(screen.getByRole('button', { name: 'Guardar' })).toHaveAttribute('type', 'button');
  });

  test('It can submit a form', () => {
    render(<Button type="submit">Guardar</Button>);

    expect(screen.getByRole('button')).toHaveAttribute('type', 'submit');
  });

  test('It has a 44 px touch target', () => {
    render(<Button>Guardar</Button>);

    expect(screen.getByRole('button')).toHaveClass('min-h-touch');
  });

  test('It is disabled and busy while pending, with the pending label', () => {
    render(
      <Button pending pendingLabel="Enviando…">
        Guardar
      </Button>,
    );

    const button = screen.getByRole('button', { name: 'Enviando…' });
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute('aria-busy', 'true');
  });

  test('It keeps its label while pending when there is no pending label', () => {
    render(<Button pending>Guardar</Button>);

    expect(screen.getByRole('button', { name: 'Guardar' })).toBeDisabled();
  });

  test('It applies the danger variant', () => {
    render(<Button variant="danger">Borrar</Button>);

    expect(screen.getByRole('button')).toHaveClass('bg-danger-solid');
  });

  test('It has a soft danger variant with border and background', () => {
    render(<Button variant="dangerSoft">Borrar equipo</Button>);

    expect(screen.getByRole('button')).toHaveClass('border-danger', 'bg-danger-bg', 'text-danger');
  });
});
