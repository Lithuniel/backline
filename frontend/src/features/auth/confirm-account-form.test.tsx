import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StrictMode } from 'react';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { confirmRegistrationAction } from '@/features/auth/actions';
import { ConfirmAccountForm } from '@/features/auth/confirm-account-form';
import { messageFor } from '@/shared/messages/errors';

vi.mock('@/features/auth/actions', () => ({ confirmRegistrationAction: vi.fn() }));

const actionMock = vi.mocked(confirmRegistrationAction);

beforeEach(() => {
  actionMock.mockReset();
  window.history.replaceState(null, '', '/confirm-account');
});

async function submitForm() {
  await userEvent.type(screen.getByLabelText('Nombre'), 'Ana');
  await userEvent.type(screen.getByLabelText('Contraseña'), 'secret-123');
  await userEvent.click(screen.getByRole('button', { name: 'Crear cuenta' }));
}

describe('ConfirmAccountForm', () => {
  test('It takes the token out of the URL and sends it with the name and password', async () => {
    window.history.replaceState(null, '', '/confirm-account#token=link-token');
    actionMock.mockResolvedValue({});
    render(
      <StrictMode>
        <ConfirmAccountForm />
      </StrictMode>,
    );

    expect(window.location.hash).toBe('');
    await submitForm();

    const formData = actionMock.mock.calls[0]![1];
    expect(formData.get('token')).toBe('link-token');
    expect(formData.get('displayName')).toBe('Ana');
    expect(formData.get('password')).toBe('secret-123');
  });

  test('It sends the optional next page', async () => {
    window.history.replaceState(null, '', '/confirm-account#token=link-token');
    actionMock.mockResolvedValue({});
    render(<ConfirmAccountForm next="/equipo" />);

    await submitForm();

    expect(actionMock.mock.calls[0]![1].get('next')).toBe('/equipo');
  });

  test('It offers a new link when the URL has no token', () => {
    render(<ConfirmAccountForm />);

    expect(screen.getByRole('alert')).toHaveTextContent(messageFor('INVALID_TOKEN'));
    expect(screen.getByRole('link', { name: 'Pedir otro enlace' })).toHaveAttribute(
      'href',
      '/register',
    );
    expect(screen.queryByLabelText('Contraseña')).not.toBeInTheDocument();
  });

  test('It uses the newest link opened in the same tab', async () => {
    window.history.replaceState(null, '', '/confirm-account#token=first');
    actionMock.mockResolvedValue({ message: messageFor('INVALID_TOKEN') });
    render(<ConfirmAccountForm />);

    act(() => {
      window.history.replaceState(null, '', '/confirm-account#token=second');
      window.dispatchEvent(new HashChangeEvent('hashchange'));
    });
    await submitForm();

    expect(await screen.findByRole('alert')).toHaveTextContent(messageFor('INVALID_TOKEN'));
    expect(actionMock.mock.calls[0]![1].get('token')).toBe('second');
  });

  test('It marks the fields the backend rejected, in Spanish', async () => {
    window.history.replaceState(null, '', '/confirm-account#token=link-token');
    actionMock.mockResolvedValue({
      fieldErrors: { displayName: 'Este campo es obligatorio.' },
      values: { displayName: '' },
    });
    render(<ConfirmAccountForm />);

    await submitForm();

    expect(await screen.findByText('Este campo es obligatorio.')).toBeInTheDocument();
  });

  test('It cannot be sent twice while the first attempt is running', async () => {
    window.history.replaceState(null, '', '/confirm-account#token=link-token');
    actionMock.mockReturnValue(new Promise(() => {}));
    render(<ConfirmAccountForm />);

    await submitForm();

    expect(await screen.findByRole('button', { name: 'Enviando…' })).toBeDisabled();
  });
});
