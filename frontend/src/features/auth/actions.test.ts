// @vitest-environment node
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import {
  confirmRegistrationAction,
  demoAction,
  forgotPasswordAction,
  loginAction,
  logoutAction,
  registerAction,
  resetPasswordAction,
} from '@/features/auth/actions';
import {
  confirmRegistration,
  forgotPassword,
  login,
  logout,
  register,
  resetPassword,
  startDemo,
} from '@/features/auth/auth-api';
import type { TokenResponse } from '@/features/auth/types';
import { ApiError, networkError } from '@/shared/api/problem';
import { messageFor } from '@/shared/messages/errors';
import { texts } from '@/shared/messages/texts';

vi.mock('next/headers', () => ({ cookies: vi.fn() }));
vi.mock('next/navigation', () => ({
  redirect: vi.fn((path: string) => {
    throw new Error(`NEXT_REDIRECT ${path}`);
  }),
}));
vi.mock('@/features/auth/auth-api', () => ({
  forgotPassword: vi.fn(),
  resetPassword: vi.fn(),
  login: vi.fn(),
  logout: vi.fn(),
  register: vi.fn(),
  confirmRegistration: vi.fn(),
  startDemo: vi.fn(),
}));

const tokens: TokenResponse = {
  tokenType: 'Bearer',
  accessToken: 'access-value',
  expiresIn: 900,
  refreshToken: 'refresh-value',
};

function fakeCookieStore(initial: Record<string, string> = {}) {
  const values = new Map(Object.entries(initial));
  return {
    values,
    get: (name: string) => (values.has(name) ? { name, value: values.get(name)! } : undefined),
    set: vi.fn((name: string, value: string) => {
      values.set(name, value);
    }),
  };
}

let store: ReturnType<typeof fakeCookieStore>;

beforeEach(() => {
  vi.mocked(forgotPassword).mockReset();
  vi.mocked(resetPassword).mockReset();
  vi.mocked(login).mockReset();
  vi.mocked(logout).mockReset();
  vi.mocked(register).mockReset();
  vi.mocked(confirmRegistration).mockReset();
  vi.mocked(startDemo).mockReset();
  store = fakeCookieStore();
  vi.mocked(cookies).mockResolvedValue(store as unknown as Awaited<ReturnType<typeof cookies>>);
});

function form(fields: Record<string, string>): FormData {
  const data = new FormData();
  for (const [name, value] of Object.entries(fields)) {
    data.set(name, value);
  }
  return data;
}

describe('loginAction', () => {
  test('It stores the session and goes to the requested page', async () => {
    vi.mocked(login).mockResolvedValue(tokens);

    await expect(
      loginAction({}, form({ email: 'ana@example.com', password: 'secret-123', next: '/cuenta' })),
    ).rejects.toThrow('NEXT_REDIRECT /cuenta');

    expect(login).toHaveBeenCalledWith({ email: 'ana@example.com', password: 'secret-123' });
    expect(store.values.get('__Host-bl_access')).toBe('access-value');
    expect(store.values.get('__Host-bl_refresh')).toBe('refresh-value');
  });

  test('It never redirects outside the site', async () => {
    vi.mocked(login).mockResolvedValue(tokens);

    await expect(
      loginAction(
        {},
        form({ email: 'ana@example.com', password: 'x', next: 'https://evil.example' }),
      ),
    ).rejects.toThrow('NEXT_REDIRECT /');
    expect(redirect).toHaveBeenCalledWith('/');
  });

  test('It returns field errors without calling the backend', async () => {
    const state = await loginAction({}, form({ email: 'ana@', password: '' }));

    expect(state.fieldErrors).toEqual({
      email: texts.validation.email,
      password: texts.validation.required,
    });
    expect(state.values).toEqual({ email: 'ana@' });
    expect(login).not.toHaveBeenCalled();
  });

  test('It shows INVALID_CREDENTIALS in Spanish and keeps the email', async () => {
    vi.mocked(login).mockRejectedValue(new ApiError('INVALID_CREDENTIALS', 401));

    const state = await loginAction({}, form({ email: 'ana@example.com', password: 'wrong' }));

    expect(state.message).toBe(messageFor('INVALID_CREDENTIALS'));
    expect(state.values).toEqual({ email: 'ana@example.com' });
    expect(store.set).not.toHaveBeenCalled();
  });

  test('It never returns the password', async () => {
    vi.mocked(login).mockRejectedValue(new ApiError('INVALID_CREDENTIALS', 401));

    const state = await loginAction({}, form({ email: 'ana@example.com', password: 'wrong' }));

    expect(JSON.stringify(state)).not.toContain('wrong');
  });

  test('It shows a network error when the backend is down', async () => {
    vi.mocked(login).mockRejectedValue(networkError());

    const state = await loginAction({}, form({ email: 'ana@example.com', password: 'x' }));

    expect(state.message).toBe(messageFor('NETWORK_ERROR'));
  });

  test('It lets unexpected errors reach the error boundary', async () => {
    vi.mocked(login).mockRejectedValue(new Error('bug'));

    await expect(
      loginAction({}, form({ email: 'ana@example.com', password: 'x' })),
    ).rejects.toThrow('bug');
  });
});

describe('registerAction', () => {
  const valid = { email: 'ana@example.com' };

  test('It asks for the email and reports done, without logging in', async () => {
    vi.mocked(register).mockResolvedValue(undefined);

    const state = await registerAction({}, form(valid));

    expect(state).toEqual({ done: true });
    expect(register).toHaveBeenCalledWith(valid);
    expect(login).not.toHaveBeenCalled();
    expect(store.set).not.toHaveBeenCalled();
  });

  test('It reports done even for an already registered email, to never confirm it', async () => {
    vi.mocked(register).mockResolvedValue(undefined);

    const state = await registerAction({}, form(valid));

    expect(state).toEqual({ done: true });
  });

  test('It marks the fields the backend rejected, in Spanish', async () => {
    vi.mocked(register).mockRejectedValue(
      new ApiError('VALIDATION_ERROR', 400, { email: 'must be a well-formed email address' }),
    );

    const state = await registerAction({}, form(valid));

    expect(state.message).toBe(messageFor('VALIDATION_ERROR'));
    expect(state.fieldErrors).toEqual({ email: texts.validation.invalid });
  });

  test('It returns field errors without calling the backend', async () => {
    const state = await registerAction({}, form({ email: '' }));

    expect(state.fieldErrors).toEqual({ email: texts.validation.required });
    expect(register).not.toHaveBeenCalled();
  });
});

describe('confirmRegistrationAction', () => {
  const valid = { token: 'link-token', password: 'secret-123', displayName: 'Ana' };

  test('It creates the account, stores the session and goes to the requested page', async () => {
    vi.mocked(confirmRegistration).mockResolvedValue(tokens);

    await expect(
      confirmRegistrationAction({}, form({ ...valid, next: '/cuenta' })),
    ).rejects.toThrow('NEXT_REDIRECT /cuenta');

    expect(confirmRegistration).toHaveBeenCalledWith(valid);
    expect(store.values.get('__Host-bl_access')).toBe('access-value');
    expect(store.values.get('__Host-bl_refresh')).toBe('refresh-value');
  });

  test('It never redirects outside the site', async () => {
    vi.mocked(confirmRegistration).mockResolvedValue(tokens);

    await expect(
      confirmRegistrationAction({}, form({ ...valid, next: 'https://evil.example' })),
    ).rejects.toThrow('NEXT_REDIRECT /');
  });

  test('It rejects a short password without spending the link', async () => {
    const state = await confirmRegistrationAction({}, form({ ...valid, password: 'short' }));

    expect(state.fieldErrors).toEqual({ password: texts.validation.passwordTooShort });
    expect(confirmRegistration).not.toHaveBeenCalled();
  });

  test.each(['', 'x'.repeat(101)])('It rejects a broken link', async (token) => {
    const state = await confirmRegistrationAction({}, form({ ...valid, token }));

    expect(state.message).toBe(messageFor('INVALID_TOKEN'));
    expect(confirmRegistration).not.toHaveBeenCalled();
  });

  test('It explains a used link, keeps no session and returns no secret', async () => {
    vi.mocked(confirmRegistration).mockRejectedValue(new ApiError('INVALID_TOKEN', 400));

    const state = await confirmRegistrationAction({}, form(valid));

    expect(state.message).toBe(messageFor('INVALID_TOKEN'));
    expect(store.set).not.toHaveBeenCalled();
    expect(JSON.stringify(state)).not.toContain(valid.token);
    expect(JSON.stringify(state)).not.toContain(valid.password);
  });
});

describe('forgotPasswordAction', () => {
  test('It asks for the link and confirms it', async () => {
    const state = await forgotPasswordAction({}, form({ email: 'ana@example.com' }));

    expect(state).toEqual({ done: true });
    expect(forgotPassword).toHaveBeenCalledWith({ email: 'ana@example.com' });
  });

  test('It returns field errors without calling the backend', async () => {
    const state = await forgotPasswordAction({}, form({ email: 'ana@' }));

    expect(state.fieldErrors).toEqual({ email: texts.validation.email });
    expect(forgotPassword).not.toHaveBeenCalled();
  });

  test('It explains that there were too many attempts and keeps the email', async () => {
    vi.mocked(forgotPassword).mockRejectedValue(new ApiError('TOO_MANY_ATTEMPTS', 429));

    const state = await forgotPasswordAction({}, form({ email: 'ana@example.com' }));

    expect(state.message).toBe(messageFor('TOO_MANY_ATTEMPTS'));
    expect(state.values).toEqual({ email: 'ana@example.com' });
    expect(state.done).toBeUndefined();
  });
});

describe('resetPasswordAction', () => {
  const valid = { token: 'link-token', newPassword: 'secret-123' };

  test('It changes the password and clears the session of this browser', async () => {
    store.values.set('__Host-bl_access', 'a');
    store.values.set('__Host-bl_refresh', 'r');

    const state = await resetPasswordAction({}, form(valid));

    expect(state).toEqual({ done: true });
    expect(resetPassword).toHaveBeenCalledWith(valid);
    expect(store.values.get('__Host-bl_access')).toBe('');
    expect(store.values.get('__Host-bl_refresh')).toBe('');
  });

  test('It rejects a short password without spending the link', async () => {
    const state = await resetPasswordAction({}, form({ ...valid, newPassword: 'short' }));

    expect(state.fieldErrors).toEqual({ newPassword: texts.validation.passwordTooShort });
    expect(resetPassword).not.toHaveBeenCalled();
  });

  test.each(['', 'x'.repeat(101)])('It rejects a broken link', async (token) => {
    const state = await resetPasswordAction({}, form({ ...valid, token }));

    expect(state.message).toBe(messageFor('INVALID_TOKEN'));
    expect(resetPassword).not.toHaveBeenCalled();
  });

  test('It explains a used link, keeps the session and returns no secret', async () => {
    vi.mocked(resetPassword).mockRejectedValue(new ApiError('INVALID_TOKEN', 400));

    const state = await resetPasswordAction({}, form(valid));

    expect(state.message).toBe(messageFor('INVALID_TOKEN'));
    expect(store.set).not.toHaveBeenCalled();
    expect(JSON.stringify(state)).not.toContain(valid.token);
    expect(JSON.stringify(state)).not.toContain(valid.newPassword);
  });
});

describe('logoutAction', () => {
  test('It revokes the session in the backend, clears the cookies and goes to login', async () => {
    store = fakeCookieStore({ '__Host-bl_access': 'a', '__Host-bl_refresh': 'r' });
    vi.mocked(cookies).mockResolvedValue(store as unknown as Awaited<ReturnType<typeof cookies>>);
    vi.mocked(logout).mockResolvedValue(undefined);

    await expect(logoutAction()).rejects.toThrow('NEXT_REDIRECT /login');

    expect(logout).toHaveBeenCalledWith('r');
    expect(store.values.get('__Host-bl_access')).toBe('');
    expect(store.values.get('__Host-bl_refresh')).toBe('');
  });

  test('It clears the cookies even if the backend fails', async () => {
    store = fakeCookieStore({ '__Host-bl_refresh': 'r' });
    vi.mocked(cookies).mockResolvedValue(store as unknown as Awaited<ReturnType<typeof cookies>>);
    vi.mocked(logout).mockRejectedValue(networkError());

    await expect(logoutAction()).rejects.toThrow('NEXT_REDIRECT /login');

    expect(store.values.get('__Host-bl_refresh')).toBe('');
  });

  test('It does not call the backend without a refresh token', async () => {
    await expect(logoutAction()).rejects.toThrow('NEXT_REDIRECT /login');

    expect(logout).not.toHaveBeenCalled();
  });
});

describe('demoAction', () => {
  test('It stores the demo session, revokes an old refresh token and goes home', async () => {
    store.values.set('__Host-bl_refresh', 'old-refresh');
    vi.mocked(logout).mockResolvedValue(undefined);
    vi.mocked(startDemo).mockResolvedValue({
      tokenType: 'Bearer',
      accessToken: 'demo-value',
      expiresIn: 7200,
    });

    await expect(demoAction()).rejects.toThrow('NEXT_REDIRECT /');

    expect(logout).toHaveBeenCalledWith('old-refresh');
    expect(store.values.get('__Host-bl_access')).toBe('demo-value');
    expect(store.values.get('__Host-bl_refresh')).toBe('');
  });

  test('It explains that the demo is not available', async () => {
    vi.mocked(startDemo).mockRejectedValue(new ApiError('DEMO_NOT_AVAILABLE', 404));

    const state = await demoAction();

    expect(state.message).toBe(messageFor('DEMO_NOT_AVAILABLE'));
    expect(store.set).not.toHaveBeenCalled();
  });
});
