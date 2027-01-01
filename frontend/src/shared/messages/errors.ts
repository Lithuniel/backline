const errorMessages = {
  INVALID_CREDENTIALS: 'El correo o la contraseña no son correctos.',
  EMAIL_ALREADY_REGISTERED: 'Ya existe una cuenta con ese correo.',
  INVALID_TOKEN: 'El enlace no es válido o ha caducado. Pide uno nuevo.',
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
  FILE_TOO_LARGE: 'La foto pesa demasiado. El máximo es 10 MB.',
  IMAGE_TOO_LARGE: 'La foto tiene demasiados píxeles. Prueba con una más pequeña.',
  UNSUPPORTED_IMAGE: 'Formato no admitido. Sube una foto JPEG o PNG.',
  PHOTO_LIMIT_REACHED: 'Este equipo ya tiene 15 fotos, el máximo permitido.',
  PHOTO_NOT_FOUND: 'Esta foto no existe o no es tuya.',
  INVALID_PHOTO_ORDER: 'Las fotos han cambiado en otra sesión. Recarga la página.',
  DEMO_READ_ONLY: 'La demo es de solo lectura: no se pueden guardar cambios.',
  DEMO_NOT_AVAILABLE: 'La demo no está disponible ahora mismo.',
} as const satisfies Record<string, string>;

export type KnownErrorCode = keyof typeof errorMessages;

export const DEFAULT_ERROR_MESSAGE = 'Algo ha ido mal. Inténtalo de nuevo.';

export function messageFor(code: string): string {
  return Object.hasOwn(errorMessages, code)
    ? errorMessages[code as KnownErrorCode]
    : DEFAULT_ERROR_MESSAGE;
}
