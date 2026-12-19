import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { loginAction } from '@/features/auth/actions';
import { LoginForm } from '@/features/auth/login-form';
import { messageFor } from '@/shared/messages/errors';

vi.mock('@/features/auth/actions', () => ({ loginAction: vi.fn() }));

const loginActionMock = vi.mocked(loginAction);

beforeEach(() => {
  loginActionMock.mockReset();
});

async function submitLogin(email: string, password: string) {
  await userEvent.type(screen.getByLabelText('Correo electrónico'), email);
  await userEvent.type(screen.getByLabelText('Contraseña'), password);
  await userEvent.click(screen.getByRole('button', { name: 'Entrar' }));
}

describe('LoginForm', () => {
  test('It has labelled email and password fields', () => {
    render(<LoginForm />);

    expect(screen.getByLabelText('Correo electrónico')).toHaveAttribute('autocomplete', 'email');
    expect(screen.getByLabelText('Contraseña')).toHaveAttribute('autocomplete', 'current-password');
  });

  test('It sends the form and the page to return to', async () => {
    loginActionMock.mockResolvedValue({});
    render(<LoginForm next="/cuenta" />);

    await submitLogin('ana@example.com', 'secret-123');

    await waitFor(() => expect(loginActionMock).toHaveBeenCalledTimes(1));
    const formData = loginActionMock.mock.calls[0]![1];
    expect(formData.get('email')).toBe('ana@example.com');
    expect(formData.get('password')).toBe('secret-123');
    expect(formData.get('next')).toBe('/cuenta');
  });

  test('It shows INVALID_CREDENTIALS in Spanish and keeps the email', async () => {
    loginActionMock.mockResolvedValue({
      message: messageFor('INVALID_CREDENTIALS'),
      values: { email: 'ana@example.com' },
    });
    render(<LoginForm />);

    await submitLogin('ana@example.com', 'wrong');

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'El correo o la contraseña no son correctos.',
    );
    expect(screen.getByLabelText('Correo electrónico')).toHaveValue('ana@example.com');
    expect(screen.getByLabelText('Contraseña')).toHaveValue('');
  });

  test('It shows the field errors under each field', async () => {
    loginActionMock.mockResolvedValue({
      fieldErrors: { email: 'Escribe un correo electrónico válido.' },
    });
    render(<LoginForm />);

    await submitLogin('ana@', 'x');

    await waitFor(() =>
      expect(screen.getByLabelText('Correo electrónico')).toHaveAccessibleDescription(
        'Escribe un correo electrónico válido.',
      ),
    );
  });

  test('It cannot be sent twice while the first attempt is running', async () => {
    loginActionMock.mockReturnValue(new Promise(() => {}));
    render(<LoginForm />);

    await submitLogin('ana@example.com', 'secret-123');

    const submitButton = await screen.findByRole('button', { name: 'Enviando…' });
    expect(submitButton).toBeDisabled();
    await userEvent.click(submitButton);
    expect(loginActionMock).toHaveBeenCalledTimes(1);
  });
});
