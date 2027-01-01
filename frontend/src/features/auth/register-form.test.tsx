import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { registerAction } from '@/features/auth/actions';
import { RegisterForm } from '@/features/auth/register-form';
import { messageFor } from '@/shared/messages/errors';

vi.mock('@/features/auth/actions', () => ({ registerAction: vi.fn() }));

const registerActionMock = vi.mocked(registerAction);

beforeEach(() => {
  registerActionMock.mockReset();
});

describe('RegisterForm', () => {
  test('It sends only the email', async () => {
    registerActionMock.mockResolvedValue({});
    render(<RegisterForm />);

    await userEvent.type(screen.getByLabelText('Correo electrónico'), 'ana@example.com');
    await userEvent.click(screen.getByRole('button', { name: 'Crear cuenta' }));

    await waitFor(() => expect(registerActionMock).toHaveBeenCalledTimes(1));
    const formData = registerActionMock.mock.calls[0]![1];
    expect(formData.get('email')).toBe('ana@example.com');
    expect(formData.get('password')).toBeNull();
    expect(formData.get('displayName')).toBeNull();
  });

  test('It shows a neutral message once sent, without saying whether the account existed', async () => {
    registerActionMock.mockResolvedValue({ done: true });
    render(<RegisterForm />);

    await userEvent.type(screen.getByLabelText('Correo electrónico'), 'ana@example.com');
    await userEvent.click(screen.getByRole('button', { name: 'Crear cuenta' }));

    expect(await screen.findByRole('status')).toHaveTextContent(
      'Te hemos enviado un correo para terminar de crear tu cuenta.',
    );
  });

  test('It marks the field the backend rejected, in Spanish', async () => {
    registerActionMock.mockResolvedValue({
      message: messageFor('VALIDATION_ERROR'),
      fieldErrors: { email: 'El valor no es válido.' },
      values: { email: 'ana@' },
    });
    render(<RegisterForm />);

    await userEvent.type(screen.getByLabelText('Correo electrónico'), 'ana@');
    await userEvent.click(screen.getByRole('button', { name: 'Crear cuenta' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(messageFor('VALIDATION_ERROR'));
    expect(screen.getByLabelText('Correo electrónico')).toHaveValue('ana@');
  });

  test('It cannot be sent twice while the first attempt is running', async () => {
    registerActionMock.mockReturnValue(new Promise(() => {}));
    render(<RegisterForm />);

    await userEvent.type(screen.getByLabelText('Correo electrónico'), 'ana@example.com');
    await userEvent.click(screen.getByRole('button', { name: 'Crear cuenta' }));

    expect(await screen.findByRole('button', { name: 'Enviando…' })).toBeDisabled();
  });
});
