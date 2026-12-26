import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test, vi } from 'vitest';
import { logoutAction } from '@/features/auth/actions';
import { DemoBanner } from '@/features/auth/demo-banner';

vi.mock('@/features/auth/actions', () => ({ logoutAction: vi.fn() }));

test('It says the demo is read-only and lets the visitor leave', async () => {
  render(<DemoBanner />);

  expect(screen.getByRole('region', { name: 'Demo' })).toHaveTextContent('solo lectura');
  await userEvent.click(screen.getByRole('button', { name: 'Salir de la demo' }));

  await waitFor(() => expect(logoutAction).toHaveBeenCalledTimes(1));
});
