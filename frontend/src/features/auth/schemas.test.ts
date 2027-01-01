import { describe, expect, test } from 'vitest';
import {
  confirmRegistrationSchema,
  fieldErrorsOf,
  loginSchema,
  registerSchema,
} from '@/features/auth/schemas';
import { texts } from '@/shared/messages/texts';

function errorsOfRegister(input: Record<string, unknown>) {
  const result = registerSchema.safeParse(input);
  return result.success ? {} : fieldErrorsOf(result.error);
}

function errorsOfConfirm(input: Record<string, unknown>) {
  const result = confirmRegistrationSchema.safeParse(input);
  return result.success ? {} : fieldErrorsOf(result.error);
}

const valid = { email: 'ana@example.com' };
const validConfirm = { password: 'secret-123', displayName: 'Ana' };

describe('registerSchema', () => {
  test('It accepts a valid form and trims the email', () => {
    expect(registerSchema.parse({ email: '  ana@example.com ' })).toEqual(valid);
  });

  test('It requires the email', () => {
    expect(errorsOfRegister({ email: '' })).toEqual({ email: texts.validation.required });
  });

  test('It treats a missing form field as empty', () => {
    expect(errorsOfRegister({ email: null })).toEqual({ email: texts.validation.required });
  });

  test('It rejects a malformed email', () => {
    expect(errorsOfRegister({ email: 'ana@' })).toEqual({ email: texts.validation.email });
  });

  test('It rejects an email longer than 254 characters', () => {
    const email = `${'a'.repeat(243)}@example.com`;

    expect(errorsOfRegister({ email })).toEqual({ email: texts.validation.tooLong });
  });
});

describe('confirmRegistrationSchema', () => {
  test('It accepts a valid form and trims the name', () => {
    const result = confirmRegistrationSchema.parse({ ...validConfirm, displayName: ' Ana ' });

    expect(result).toEqual(validConfirm);
  });

  test('It does not trim the password', () => {
    expect(
      confirmRegistrationSchema.parse({ ...validConfirm, password: ' secret-123 ' }).password,
    ).toBe(' secret-123 ');
  });

  test('It requires every field', () => {
    expect(errorsOfConfirm({ password: '', displayName: '   ' })).toEqual({
      password: texts.validation.passwordTooShort,
      displayName: texts.validation.required,
    });
  });

  test('It treats missing form fields as empty', () => {
    expect(errorsOfConfirm({ password: null, displayName: null })).toEqual({
      password: texts.validation.passwordTooShort,
      displayName: texts.validation.required,
    });
  });

  test('It rejects a password shorter than 8 characters', () => {
    expect(errorsOfConfirm({ ...validConfirm, password: 'short' })).toEqual({
      password: texts.validation.passwordTooShort,
    });
  });

  test('It rejects a password over 72 bytes even with fewer characters', () => {
    expect(errorsOfConfirm({ ...validConfirm, password: 'ñ'.repeat(37) })).toEqual({
      password: texts.validation.passwordTooLong,
    });
  });

  test('It accepts a password of exactly 72 bytes', () => {
    expect(errorsOfConfirm({ ...validConfirm, password: 'ñ'.repeat(36) })).toEqual({});
  });

  test('It rejects a name longer than 100 characters', () => {
    expect(errorsOfConfirm({ ...validConfirm, displayName: 'a'.repeat(101) })).toEqual({
      displayName: texts.validation.tooLong,
    });
  });
});

describe('loginSchema', () => {
  test('It accepts any non-empty password', () => {
    expect(loginSchema.safeParse({ email: 'ana@example.com', password: 'x' }).success).toBe(true);
  });

  test('It requires email and password', () => {
    const result = loginSchema.safeParse({ email: '', password: '' });

    expect(result.success ? {} : fieldErrorsOf(result.error)).toEqual({
      email: texts.validation.required,
      password: texts.validation.required,
    });
  });
});
