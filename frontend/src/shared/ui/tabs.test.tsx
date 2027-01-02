import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, test } from 'vitest';
import { Tabs } from '@/shared/ui/tabs';

beforeEach(() => {
  render(
    <Tabs
      label="Apartados"
      tabs={[
        { id: 'details', label: 'Detalles', content: <p>Peso</p> },
        { id: 'acquisition', label: 'Adquisición', content: <p>Fecha</p> },
        { id: 'photos', label: 'Fotos', content: <input aria-label="Pie" /> },
      ]}
    />,
  );
});

describe('Tabs', () => {
  test('It starts on the first tab and names its panel', () => {
    expect(screen.getByRole('tablist', { name: 'Apartados' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Detalles' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tabpanel', { name: 'Detalles' })).toHaveTextContent('Peso');
    expect(screen.getAllByRole('tabpanel')).toHaveLength(1);
  });

  test('It shows only the panel of the pressed tab', async () => {
    await userEvent.click(screen.getByRole('tab', { name: 'Adquisición' }));

    expect(screen.getByText('Fecha')).toBeVisible();
    expect(screen.getByText('Peso')).not.toBeVisible();
  });

  test('It moves with the arrow, Home and End keys', async () => {
    await userEvent.click(screen.getByRole('tab', { name: 'Detalles' }));
    await userEvent.keyboard('{ArrowLeft}');
    expect(screen.getByRole('tab', { name: 'Fotos' })).toHaveFocus();
    await userEvent.keyboard('{ArrowRight}');
    expect(screen.getByRole('tab', { name: 'Detalles' })).toHaveFocus();
    await userEvent.keyboard('{End}');
    expect(screen.getByRole('tab', { name: 'Fotos' })).toHaveAttribute('aria-selected', 'true');
    await userEvent.keyboard('{Home}');
    expect(screen.getByRole('tab', { name: 'Detalles' })).toHaveAttribute('aria-selected', 'true');
  });

  test('It keeps what is in a panel when changing tabs', async () => {
    await userEvent.click(screen.getByRole('tab', { name: 'Fotos' }));
    await userEvent.type(screen.getByLabelText('Pie'), 'Frontal');
    await userEvent.click(screen.getByRole('tab', { name: 'Detalles' }));
    await userEvent.click(screen.getByRole('tab', { name: 'Fotos' }));

    expect(screen.getByLabelText('Pie')).toHaveValue('Frontal');
  });
});
