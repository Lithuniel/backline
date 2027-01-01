import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StrictMode } from 'react';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { resetPasswordAction } from '@/features/auth/actions';
import { ResetPasswordForm } from '@/features/auth/reset-password-form';
import { messageFor } from '@/shared/messages/errors';

vi.mock('@/features/auth/actions', () => ({ resetPasswordAction: vi.fn() }));

const actionMock = vi.mocked(resetPasswordAction);

beforeEach(() => {
  actionMock.mockReset();
  window.history.replaceState(null, '', '/reset-password');
});

async function submitPassword() {
  await userEvent.type(screen.getByLabelText('Contraseña nueva'), 'secret-123');
  await userEvent.click(screen.getByRole('button', { name: 'Cambiar la contraseña' }));
}

describe('ResetPasswordForm', () => {
  test('It takes the token out of the URL and sends it with the password', async () => {
    window.history.replaceState(null, '', '/reset-password#token=link-token');
    actionMock.mockResolvedValue({ done: true });
    render(
      <StrictMode>
        <ResetPasswordForm />
      </StrictMode>,
    );

    expect(window.location.hash).toBe('');
    await submitPassword();

    expect(await screen.findByRole('status')).toHaveTextContent('Tu contraseña se ha cambiado.');
    expect(screen.getByRole('link', { name: 'Entrar' })).toHaveAttribute('href', '/login');
    const formData = actionMock.mock.calls[0]![1];
    expect(formData.get('token')).toBe('link-token');
    expect(formData.get('newPassword')).toBe('secret-123');
  });

  test('It offers a new link when the URL has no token', () => {
    render(<ResetPasswordForm />);

    expect(screen.getByRole('alert')).toHaveTextContent(messageFor('INVALID_TOKEN'));
    expect(screen.getByRole('link', { name: 'Pedir otro enlace' })).toHaveAttribute(
      'href',
      '/forgot-password',
    );
    expect(screen.queryByLabelText('Contraseña nueva')).not.toBeInTheDocument();
  });

  test('It uses the newest link opened in the same tab', async () => {
    window.history.replaceState(null, '', '/reset-password#token=first');
    actionMock.mockResolvedValue({ message: messageFor('INVALID_TOKEN') });
    render(<ResetPasswordForm />);

    act(() => {
      window.history.replaceState(null, '', '/reset-password#token=second');
      window.dispatchEvent(new HashChangeEvent('hashchange'));
    });
    await submitPassword();

    expect(await screen.findByRole('alert')).toHaveTextContent(messageFor('INVALID_TOKEN'));
    expect(actionMock.mock.calls[0]![1].get('token')).toBe('second');
  });
});
