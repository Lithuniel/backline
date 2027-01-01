import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { forgotPasswordAction } from '@/features/auth/actions';
import { ForgotPasswordForm } from '@/features/auth/forgot-password-form';
import { messageFor } from '@/shared/messages/errors';
import { texts } from '@/shared/messages/texts';

vi.mock('@/features/auth/actions', () => ({ forgotPasswordAction: vi.fn() }));

const actionMock = vi.mocked(forgotPasswordAction);

beforeEach(() => {
  actionMock.mockReset();
});

async function submitEmail() {
  await userEvent.type(screen.getByLabelText('Correo electrónico'), 'ana@example.com');
  await userEvent.click(screen.getByRole('button', { name: 'Enviar enlace' }));
}

describe('ForgotPasswordForm', () => {
  test('It sends the email and never says whether the account exists', async () => {
    actionMock.mockResolvedValue({ done: true });
    render(<ForgotPasswordForm />);

    await submitEmail();

    expect(await screen.findByRole('status')).toHaveTextContent(texts.auth.forgotDone);
    expect(actionMock.mock.calls[0]![1].get('email')).toBe('ana@example.com');
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  test('It shows the error and keeps the email', async () => {
    actionMock.mockResolvedValue({
      message: messageFor('TOO_MANY_ATTEMPTS'),
      values: { email: 'ana@example.com' },
    });
    render(<ForgotPasswordForm />);

    await submitEmail();

    expect(await screen.findByRole('alert')).toHaveTextContent('Demasiados intentos.');
    await waitFor(() =>
      expect(screen.getByLabelText('Correo electrónico')).toHaveValue('ana@example.com'),
    );
  });
});
