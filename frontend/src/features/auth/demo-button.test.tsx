import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { demoAction } from '@/features/auth/actions';
import { DemoButton } from '@/features/auth/demo-button';
import { messageFor } from '@/shared/messages/errors';

vi.mock('@/features/auth/actions', () => ({ demoAction: vi.fn() }));

beforeEach(() => {
  vi.mocked(demoAction).mockReset();
});

describe('DemoButton', () => {
  test('It enters the demo without asking for anything', async () => {
    vi.mocked(demoAction).mockResolvedValue({});
    render(<DemoButton />);

    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Ver la demo' }));

    await waitFor(() => expect(demoAction).toHaveBeenCalledTimes(1));
  });

  test('It says so when the demo is not available', async () => {
    vi.mocked(demoAction).mockResolvedValue({ message: messageFor('DEMO_NOT_AVAILABLE') });
    render(<DemoButton />);

    await userEvent.click(screen.getByRole('button', { name: 'Ver la demo' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'La demo no está disponible ahora mismo.',
    );
  });
});
