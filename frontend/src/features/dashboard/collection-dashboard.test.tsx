import { render, screen, within } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import { shareOf } from '@/features/dashboard/chart-scale';
import { CollectionDashboard } from '@/features/dashboard/collection-dashboard';
import type { Dashboard } from '@/features/dashboard/types';

const dashboard: Dashboard = {
  currency: 'EUR',
  totalPaid: '8000.30',
  instrumentCount: 4,
  withoutPriceCount: 0,
  notConvertedCount: 0,
  approximateRateCount: 0,
  converted: false,
  latestRateDate: null,
  byType: [
    { equipmentType: 'BASS_GUITAR', count: 1, paid: '5000.00' },
    { equipmentType: 'ELECTRIC_GUITAR', count: 2, paid: '3000.30' },
  ],
  byYear: [
    { year: 2020, count: 2, paid: '6000.10' },
    { year: 2021, count: 1, paid: '2000.20' },
  ],
  withoutDate: { count: 1, paid: '0.00' },
};

describe('CollectionDashboard', () => {
  test('It shows the total and both charts with their amounts in text', () => {
    render(<CollectionDashboard dashboard={dashboard} />);

    expect(screen.getByText('Total pagado').nextElementSibling).toHaveTextContent('8.000,30 €');
    const types = within(screen.getByRole('list', { name: 'Pagado por tipo' })).getAllByRole(
      'listitem',
    );
    expect(types[0]).toHaveTextContent('Bajo · 15.000 €');
    expect(types[1]).toHaveTextContent('Guitarra eléctrica · 23.000,30 €');
    expect(screen.getByText('6.000,10 €')).toBeInTheDocument();
    expect(screen.getByText('Sin fecha de compra: 1 instrumento, 0 €.')).toBeInTheDocument();
    expect(screen.queryByText(/Banco Central Europeo/)).not.toBeInTheDocument();
  });

  test('It explains what is missing and where the rates come from', () => {
    render(
      <CollectionDashboard
        dashboard={{
          ...dashboard,
          currency: 'USD',
          instrumentCount: 7,
          withoutPriceCount: 2,
          notConvertedCount: 1,
          approximateRateCount: 1,
          converted: true,
          latestRateDate: '2026-12-31',
        }}
      />,
    );

    expect(screen.getByText(/Hay 2 instrumentos sin precio/)).toBeInTheDocument();
    expect(screen.getByText(/Falta el cambio de moneda de 1 instrumento/)).toBeInTheDocument();
    expect(screen.getByText(/1 instrumento no tiene cambio del día/)).toBeInTheDocument();
    expect(screen.getByText(/Último cambio: 31 dic 2026/)).toBeInTheDocument();
    expect(screen.getByLabelText('Moneda')).toHaveValue('USD');
  });

  test('It invites to add the first instrument', () => {
    render(<CollectionDashboard dashboard={{ ...dashboard, instrumentCount: 0 }} />);

    expect(screen.getByRole('link', { name: 'Añadir el primero' })).toHaveAttribute(
      'href',
      '/equipment/new',
    );
    expect(screen.queryByText('Total pagado')).not.toBeInTheDocument();
  });

  test('It shows no charts with a single instrument', () => {
    render(<CollectionDashboard dashboard={{ ...dashboard, instrumentCount: 1 }} />);

    expect(screen.getByRole('heading', { name: 'Aún no hay gráficos' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Añadir equipo' })).toBeInTheDocument();
    expect(screen.queryByRole('list', { name: 'Pagado por tipo' })).not.toBeInTheDocument();
  });

  test('It does not show a total of zero when nothing has a price', () => {
    render(
      <CollectionDashboard
        dashboard={{ ...dashboard, instrumentCount: 3, withoutPriceCount: 3, totalPaid: '0.00' }}
      />,
    );

    expect(screen.getByText('Total pagado').nextElementSibling).toHaveTextContent('—');
    expect(screen.getByRole('link', { name: 'Ver mi equipo' })).toHaveAttribute(
      'href',
      '/equipment',
    );
  });

  test('It offers no changes in the demo', () => {
    render(<CollectionDashboard dashboard={{ ...dashboard, instrumentCount: 0 }} readOnly />);

    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });
});

describe('shareOf', () => {
  test('It compares every amount with the highest one', () => {
    expect(shareOf('25.00', [{ paid: '25.00' }, { paid: '100.00' }])).toBe(25);
    expect(shareOf('0.00', [{ paid: '0.00' }])).toBe(0);
  });
});
