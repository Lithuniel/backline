import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, test, vi } from 'vitest';
import { CheckboxField } from '@/shared/ui/checkbox-field';

describe('CheckboxField', () => {
  test('It toggles when its label is pressed', async () => {
    const onChange = vi.fn();
    render(<CheckboxField label="Tiene estuche" name="hasCase" onChange={onChange} />);

    const checkbox = screen.getByRole('checkbox', { name: 'Tiene estuche' });
    expect(checkbox).not.toBeChecked();

    await userEvent.click(screen.getByText('Tiene estuche'));

    expect(checkbox).toBeChecked();
    expect(checkbox).toHaveAttribute('name', 'hasCase');
    expect(onChange).toHaveBeenCalledTimes(1);
  });
});
