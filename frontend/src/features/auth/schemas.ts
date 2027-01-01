import { z } from 'zod';
import { texts } from '@/shared/messages/texts';

const EMAIL_MAX_LENGTH = 254;
const PASSWORD_MIN_LENGTH = 8;
const PASSWORD_MAX_BYTES = 72;
const DISPLAY_NAME_MAX_LENGTH = 100;

const formText = z.preprocess((value) => value ?? '', z.string());

const email = formText
  .pipe(z.string().trim().min(1, texts.validation.required))
  .pipe(z.string().max(EMAIL_MAX_LENGTH, texts.validation.tooLong))
  .pipe(z.email(texts.validation.email));

function fitsInBcrypt(value: string): boolean {
  return new TextEncoder().encode(value).length <= PASSWORD_MAX_BYTES;
}

const newPassword = formText
  .pipe(z.string().min(PASSWORD_MIN_LENGTH, texts.validation.passwordTooShort))
  .refine(fitsInBcrypt, texts.validation.passwordTooLong);

export const loginSchema = z.object({
  email,
  password: formText
    .pipe(z.string().min(1, texts.validation.required))
    .refine(fitsInBcrypt, texts.validation.passwordTooLong),
});

export const registerSchema = z.object({ email });

const displayName = formText
  .pipe(z.string().trim().min(1, texts.validation.required))
  .pipe(z.string().max(DISPLAY_NAME_MAX_LENGTH, texts.validation.tooLong));

export const confirmRegistrationSchema = z.object({
  password: newPassword,
  displayName,
});

export const forgotPasswordSchema = z.object({ email });

export const resetPasswordSchema = z.object({ newPassword });

export type FieldErrors = Partial<Record<string, string>>;

export function fieldErrorsOf(error: z.ZodError): FieldErrors {
  const flattened = z.flattenError(error).fieldErrors as Record<string, string[] | undefined>;
  const result: FieldErrors = {};
  for (const [field, messages] of Object.entries(flattened)) {
    if (messages?.[0]) {
      result[field] = messages[0];
    }
  }
  return result;
}
