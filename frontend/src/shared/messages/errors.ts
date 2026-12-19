const errorMessages = {
  INVALID_CREDENTIALS: 'El correo o la contraseña no son correctos.',
  EMAIL_ALREADY_REGISTERED: 'Ya existe una cuenta con ese correo.',
  VALIDATION_ERROR: 'Revisa los campos marcados.',
  UNAUTHENTICATED: 'Tu sesión ha caducado. Vuelve a entrar.',
  NETWORK_ERROR: 'No se ha podido conectar con el servidor. Inténtalo de nuevo.',
  INTERNAL_ERROR: 'Algo ha fallado en el servidor. Inténtalo más tarde.',
} as const satisfies Record<string, string>;

export type KnownErrorCode = keyof typeof errorMessages;

export const DEFAULT_ERROR_MESSAGE = 'Algo ha ido mal. Inténtalo de nuevo.';

export function messageFor(code: string): string {
  return Object.hasOwn(errorMessages, code)
    ? errorMessages[code as KnownErrorCode]
    : DEFAULT_ERROR_MESSAGE;
}
