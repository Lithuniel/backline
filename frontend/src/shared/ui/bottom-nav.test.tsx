import { render, screen } from '@testing-library/react';
import { usePathname } from 'next/navigation';
import { describe, expect, test, vi } from 'vitest';
import { BottomNav } from '@/shared/ui/bottom-nav';

vi.mock('next/navigation', () => ({ usePathname: vi.fn() }));

const navItems = [
  { href: '/', label: 'Equipos' },
  { href: '/cuenta', label: 'Cuenta' },
];

describe('BottomNav', () => {
  test('It is a labelled navigation landmark', () => {
    vi.mocked(usePathname).mockReturnValue('/');

    render(<BottomNav label="Navegación principal" items={navItems} />);

    expect(screen.getByRole('navigation', { name: 'Navegación principal' })).toBeInTheDocument();
  });

  test('It marks the current page', () => {
    vi.mocked(usePathname).mockReturnValue('/cuenta');

    render(<BottomNav label="Navegación principal" items={navItems} />);

    expect(screen.getByRole('link', { name: 'Cuenta' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: 'Equipos' })).not.toHaveAttribute('aria-current');
  });

  test('It marks a section on its inner pages, except the home page', () => {
    vi.mocked(usePathname).mockReturnValue('/cuenta/datos');

    render(<BottomNav label="Navegación principal" items={navItems} />);

    expect(screen.getByRole('link', { name: 'Cuenta' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: 'Equipos' })).not.toHaveAttribute('aria-current');
  });

  test('It gives every link a 44 px touch target', () => {
    vi.mocked(usePathname).mockReturnValue('/');

    render(<BottomNav label="Navegación principal" items={navItems} />);

    for (const link of screen.getAllByRole('link')) {
      expect(link).toHaveClass('min-h-touch');
    }
  });
});
