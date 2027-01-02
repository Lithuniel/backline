import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { CurrencySelect } from '@/features/dashboard/currency-select';

test('It keeps the focus and shows the new currency after the page changes', () => {
  const { rerender } = render(<CurrencySelect currency="EUR" />);
  const select = screen.getByLabelText('Moneda');
  select.focus();

  rerender(<CurrencySelect currency="USD" />);

  expect(screen.getByLabelText('Moneda')).toBe(select);
  expect(select).toHaveFocus();
  expect(select).toHaveValue('USD');
});
