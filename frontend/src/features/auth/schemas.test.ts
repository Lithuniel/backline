import { describe, expect, test } from 'vitest';
import { fieldErrorsOf, loginSchema, registerSchema } from '@/features/auth/schemas';
import { texts } from '@/shared/messages/texts';

function errorsOfRegister(input: Record<string, unknown>) {
  const result = registerSchema.safeParse(input);
  return result.success ? {} : fieldErrorsOf(result.error);
}

const valid = { email: 'ana@example.com', password: 'secret-123', displayName: 'Ana' };

describe('registerSchema', () => {
  test('It accepts a valid form and trims email and name', () => {
    const result = registerSchema.parse({
      ...valid,
      email: '  ana@example.com ',
      displayName: ' Ana ',
    });

    expect(result).toEqual(valid);
  });

  test('It does not trim the password', () => {
    expect(registerSchema.parse({ ...valid, password: ' secret-123 ' }).password).toBe(
      ' secret-123 ',
    );
  });

  test('It requires every field', () => {
    expect(errorsOfRegister({ email: '', password: '', displayName: '   ' })).toEqual({
      email: texts.validation.required,
      password: texts.validation.passwordTooShort,
      displayName: texts.validation.required,
    });
  });

  test('It treats missing form fields as empty', () => {
    expect(errorsOfRegister({ email: null, password: null, displayName: null })).toEqual({
      email: texts.validation.required,
      password: texts.validation.passwordTooShort,
      displayName: texts.validation.required,
    });
  });

  test('It rejects a malformed email', () => {
    expect(errorsOfRegister({ ...valid, email: 'ana@' })).toEqual({
      email: texts.validation.email,
    });
  });

  test('It rejects an email longer than 254 characters', () => {
    const email = `${'a'.repeat(243)}@example.com`;

    expect(errorsOfRegister({ ...valid, email })).toEqual({ email: texts.validation.tooLong });
  });

  test('It rejects a password shorter than 8 characters', () => {
    expect(errorsOfRegister({ ...valid, password: 'short' })).toEqual({
      password: texts.validation.passwordTooShort,
    });
  });

  test('It rejects a password over 72 bytes even with fewer characters', () => {
    expect(errorsOfRegister({ ...valid, password: 'ñ'.repeat(37) })).toEqual({
      password: texts.validation.passwordTooLong,
    });
  });

  test('It accepts a password of exactly 72 bytes', () => {
    expect(errorsOfRegister({ ...valid, password: 'ñ'.repeat(36) })).toEqual({});
  });

  test('It rejects a name longer than 100 characters', () => {
    expect(errorsOfRegister({ ...valid, displayName: 'a'.repeat(101) })).toEqual({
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
