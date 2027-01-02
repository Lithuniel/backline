import { render, screen } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import { FormSection } from '@/shared/ui/form-section';

function renderSection(defaultOpen: boolean) {
  render(
    <form aria-label="Equipo">
      <FormSection title="Más detalles" hint="Peso y estuche" defaultOpen={defaultOpen}>
        <input name="weightKg" aria-label="Peso" defaultValue="3,8" />
      </FormSection>
    </form>,
  );
}

describe('FormSection', () => {
  test('It names the group with its title', () => {
    renderSection(true);

    expect(screen.getByRole('group', { name: 'Más detalles' })).toBeInTheDocument();
    expect(screen.getByText('Peso y estuche')).toBeVisible();
  });

  test('It shows its fields only when it is open', () => {
    renderSection(true);
    expect(screen.getByLabelText('Peso')).toBeVisible();
  });

  test('It starts folded and still sends its fields', () => {
    renderSection(false);

    expect(screen.getByLabelText('Peso')).not.toBeVisible();
    const form = screen.getByRole<HTMLFormElement>('form', { name: 'Equipo' });
    expect(new FormData(form).get('weightKg')).toBe('3,8');
  });
});
