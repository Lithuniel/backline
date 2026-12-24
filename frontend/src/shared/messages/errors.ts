const errorMessages = {
  INVALID_CREDENTIALS: 'El correo o la contraseña no son correctos.',
  EMAIL_ALREADY_REGISTERED: 'Ya existe una cuenta con ese correo.',
  VALIDATION_ERROR: 'Revisa los campos marcados.',
  UNAUTHENTICATED: 'Tu sesión ha caducado. Vuelve a entrar.',
  NETWORK_ERROR: 'No se ha podido conectar con el servidor. Inténtalo de nuevo.',
  INTERNAL_ERROR: 'Algo ha fallado en el servidor. Inténtalo más tarde.',
  EQUIPMENT_NOT_FOUND: 'Este equipo no existe o no es tuyo.',
  VERSION_CONFLICT:
    'Los datos de este equipo se han actualizado en otra sesión. Revísalos antes de volver a intentarlo.',
  INVALID_STATUS_TRANSITION: 'Este equipo no puede pasar a ese estado.',
  INVALID_EQUIPMENT_DETAILS: 'Datos inválidos para este tipo de equipo.',
  TOO_MANY_ATTEMPTS: 'Demasiados intentos. Espera un rato y vuelve a probar.',
  SERVER_BUSY: 'El servidor está ocupado. Inténtalo en unos segundos.',
  EQUIPMENT_LIMIT_REACHED: 'Has llegado al máximo de equipos de tu cuenta.',
} as const satisfies Record<string, string>;

export type KnownErrorCode = keyof typeof errorMessages;

export const DEFAULT_ERROR_MESSAGE = 'Algo ha ido mal. Inténtalo de nuevo.';

export function messageFor(code: string): string {
  return Object.hasOwn(errorMessages, code)
    ? errorMessages[code as KnownErrorCode]
    : DEFAULT_ERROR_MESSAGE;
}
