'use server';

import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { ApiError } from '@/shared/api/problem';
import { messageFor } from '@/shared/messages/errors';
import { texts } from '@/shared/messages/texts';
import { safeNextPath } from '@/shared/navigation/safe-path';
import {
  confirmRegistration,
  forgotPassword,
  login,
  logout,
  register,
  resetPassword,
  startDemo,
} from './auth-api';
import {
  confirmRegistrationSchema,
  type FieldErrors,
  fieldErrorsOf,
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
} from './schemas';
import { clearSession, readRefreshToken, writeDemoSession, writeSession } from './session-cookies';

export type AuthFormState = {
  done?: boolean;
  message?: string;
  fieldErrors?: FieldErrors;
  values?: { email?: string; displayName?: string };
};

const LOGIN_PATH = '/login';
const LINK_TOKEN_MAX_LENGTH = 100;

function text(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === 'string' ? value : '';
}

function failure(error: unknown, values: AuthFormState['values']): AuthFormState {
  if (!(error instanceof ApiError)) {
    throw error;
  }
  const fieldErrors = Object.fromEntries(
    Object.keys(error.fieldErrors).map((field) => [field, texts.validation.invalid]),
  );
  return { message: messageFor(error.code), fieldErrors, values };
}

export async function loginAction(
  _previous: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const values = { email: text(formData, 'email') };
  const parsed = loginSchema.safeParse({
    email: formData.get('email'),
    password: formData.get('password'),
  });
  if (!parsed.success) {
    return { fieldErrors: fieldErrorsOf(parsed.error), values };
  }

  try {
    writeSession(await cookies(), await login(parsed.data));
  } catch (error) {
    return failure(error, values);
  }
  redirect(safeNextPath(formData.get('next')));
}

export async function registerAction(
  _previous: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const values = { email: text(formData, 'email') };
  const parsed = registerSchema.safeParse({ email: formData.get('email') });
  if (!parsed.success) {
    return { fieldErrors: fieldErrorsOf(parsed.error), values };
  }

  try {
    await register(parsed.data);
  } catch (error) {
    return failure(error, values);
  }
  return { done: true };
}

export async function confirmRegistrationAction(
  _previous: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const token = text(formData, 'token');
  if (!token || token.length > LINK_TOKEN_MAX_LENGTH) {
    return { message: messageFor('INVALID_TOKEN') };
  }
  const values = { displayName: text(formData, 'displayName') };
  const parsed = confirmRegistrationSchema.safeParse({
    password: formData.get('password'),
    displayName: formData.get('displayName'),
  });
  if (!parsed.success) {
    return { fieldErrors: fieldErrorsOf(parsed.error), values };
  }

  const next = formData.get('next');
  let tokens: Awaited<ReturnType<typeof confirmRegistration>>;
  try {
    tokens = await confirmRegistration({ token, ...parsed.data });
  } catch (error) {
    return failure(error, values);
  }
  writeSession(await cookies(), tokens);
  redirect(safeNextPath(next));
}

export async function forgotPasswordAction(
  _previous: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const values = { email: text(formData, 'email') };
  const parsed = forgotPasswordSchema.safeParse({ email: formData.get('email') });
  if (!parsed.success) {
    return { fieldErrors: fieldErrorsOf(parsed.error), values };
  }

  try {
    await forgotPassword(parsed.data);
  } catch (error) {
    return failure(error, values);
  }
  return { done: true };
}

export async function resetPasswordAction(
  _previous: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const token = text(formData, 'token');
  if (!token || token.length > LINK_TOKEN_MAX_LENGTH) {
    return { message: messageFor('INVALID_TOKEN') };
  }
  const parsed = resetPasswordSchema.safeParse({ newPassword: formData.get('newPassword') });
  if (!parsed.success) {
    return { fieldErrors: fieldErrorsOf(parsed.error) };
  }

  try {
    await resetPassword({ token, newPassword: parsed.data.newPassword });
  } catch (error) {
    return failure(error, undefined);
  }
  clearSession(await cookies());
  return { done: true };
}

export async function demoAction(): Promise<AuthFormState> {
  const store = await cookies();
  const oldRefreshToken = readRefreshToken(store);
  try {
    writeDemoSession(store, await startDemo());
  } catch (error) {
    return failure(error, undefined);
  }
  if (oldRefreshToken) {
    await logout(oldRefreshToken).catch(() => undefined);
  }
  redirect('/');
}

export async function logoutAction(): Promise<void> {
  const store = await cookies();
  const refreshToken = readRefreshToken(store);
  if (refreshToken) {
    await logout(refreshToken).catch(() => undefined);
  }
  clearSession(store);
  redirect(LOGIN_PATH);
}
