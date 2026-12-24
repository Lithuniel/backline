# Backline

[![CI](https://github.com/Lithuniel/backline/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/Lithuniel/backline/actions/workflows/ci.yml)

> Estado: **en desarrollo** (versión 0.1, MVP).

Aplicación web para que un músico registre su equipo (guitarras y bajos primero).

## Pila tecnológica

- Java 25, Spring Boot 4.2
- Spring Security (servidor de recursos OAuth2, JWT HS256)
- Spring Data JPA, MySQL 8.4, Flyway
- JUnit 5, MockMvc, Testcontainers, ArchUnit
- Frontend: Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, zod
- Pruebas del frontend: Vitest, Testing Library y Playwright

## Requisitos

- JDK 25
- Maven (o el wrapper incluido)
- Docker (MySQL en local y pruebas de integración)
- Node.js 26 (LTS) con npm

## Arrancar en local

1. Copia `backend/.env.example` a `backend/.env` y rellena los valores.
2. Levanta MySQL con Docker.
3. Arranca el backend desde `backend/`.
4. Copia `frontend/.env.example` a `frontend/.env.local`.
5. Desde `frontend/`: `npm ci` y después `npm run dev`. La aplicación queda en <http://localhost:3000>.

### Variables de entorno

| Variable                        | Descripción                                        | Ejemplo                 |
| ------------------------------- | -------------------------------------------------- | ----------------------- |
| `DB_SSL_MODE`                   | Cifrado con MySQL (`REQUIRED`, `VERIFY_IDENTITY`…) | `REQUIRED`              |
| `JWT_SECRET`                    | Clave HS256, mínimo 32 bytes en Base64             | (generada, ver abajo)   |
| `JWT_ACCESS_TTL`                | Duración del access token                          | `15m`                   |
| `JWT_REFRESH_TTL`               | Duración del refresh token                         | `14d`                   |
| `CORS_ALLOWED_ORIGIN`           | Origen permitido del frontend                      | `http://localhost:3000` |
| `STORAGE_PATH`                  | Carpeta de fotos y documentos                      | `../data/storage`       |
| `PHOTOS_MAX_PER_EQUIPMENT`      | Fotos máximas por equipo                           | `15`                    |
| `PHOTOS_MAX_SIZE_BYTES`         | Tamaño máximo de una foto, en bytes (Máximo 10 MB) | `10485760`              |
| `PHOTOS_MAX_CONCURRENT_UPLOADS` | Fotos que se procesan a la vez                     | `2`                     |
| `EQUIPMENT_MAX_PER_USER`        | Equipos máximos por usuario                        | `200`                   |
| `REGISTER_MAX_PER_HOUR`         | Registros máximos por hora, en total               | `30`                    |

Generar `JWT_SECRET` en PowerShell:

    $b = New-Object byte[] 48; [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($b); [Convert]::ToBase64String($b)

El archivo `.env` no se sube al repositorio.

`STORAGE_PATH` es obligatoria: sin ella el backend no arranca. La ruta es relativa a `backend/`, así que `../data/storage` guarda los archivos en `data/storage` en la raíz del proyecto, que no se sube al repositorio.

#### Frontend

| Variable                | Descripción                                                                         | Por defecto             |
| ----------------------- | ----------------------------------------------------------------------------------- | ----------------------- |
| `BACKEND_URL`           | URL del backend. Solo la usa el servidor de Next.js: nunca llega al navegador       | `http://localhost:8080` |
| `SESSION_COOKIE_SECURE` | Cookies de sesión con `Secure` y prefijo `__Host-`. `false` solo en local sin HTTPS | `true`                  |

El archivo `.env.local` no se sube al repositorio.

`BACKEND_URL` es obligatoria en producción: sin ella, las llamadas al backend fallan en lugar de ir a `localhost`.

## Pruebas

    mvn verify

Las pruebas de migraciones y restricciones se ejecutan contra MySQL con Testcontainers. Sin Docker se omiten.

En `frontend/`:

    npm run lint
    npm run typecheck
    npm test
    npm run build
    npx playwright install chromium
    npm run e2e

`npm run e2e` arranca la build de producción contra un backend falso (`e2e/fake-backend.mjs`), así que no necesita Java ni MySQL.

## Integración continua

GitHub Actions ejecuta en cada push y pull request `mvn verify` (trabajo `build`) y, en el frontend, lint, formato, tipos, pruebas, `next build` y Playwright (trabajo `frontend`).

## Autenticación

| Método | Ruta                    | Respuesta                        |
| ------ | ----------------------- | -------------------------------- |
| POST   | `/api/v1/auth/register` | 201 con el usuario               |
| POST   | `/api/v1/auth/login`    | 200 con los tokens               |
| POST   | `/api/v1/auth/refresh`  | 200 con tokens nuevos (rotación) |
| POST   | `/api/v1/auth/logout`   | 204                              |

La contraseña tiene de 8 caracteres a 72 bytes (UTF-8). Los errores siguen RFC 9457 (ProblemDetail) con un `code` estable.

### Sesión en el navegador

El navegador nunca habla con el backend. La parte de servidor de Next.js hace de intermediaria (BFF): guarda los tokens en dos cookies `httpOnly`, `Secure` y `SameSite=Lax` y los añade a cada llamada. JavaScript no puede leer los tokens. El access token se renueva solo en `proxy.ts` cuando caduca, con una única renovación aunque lleguen varias peticiones a la vez. Las peticiones que cambian datos solo se aceptan desde el propio origen.

### Seguridad

- Contraseñas con BCrypt; refresh tokens guardados como hash SHA-256.
- Rotación de refresh tokens por familia, con detección de reutilización.
- Misma respuesta y mismo tiempo si el email no existe.
- Ningún secreto en logs ni respuestas, comprobado con un test.
- Los logins fallidos se registran con el email enmascarado.
- Límite de 5 intentos de login por email cada 15 minutos, exista o no la cuenta, y tope global de registros por hora (429 con `Retry-After`).
- Tope de fotos procesadas a la vez y de equipos por usuario.
- HSTS en todas las páginas.

## Estructura

Paquete por funcionalidad bajo `com.backline`, con capas `web` → `service` → `repository` y `domain`. Los DTO van en `web.dto` y las excepciones de negocio en `service.exception`. ArchUnit hace cumplir estas reglas.

En el frontend, `app/` solo contiene las rutas; cada funcionalidad vive en `features/<nombre>` y lo común en `shared/` (cliente del backend, mensajes, navegación y componentes). ESLint impide que `shared` dependa de `features`.

## Estructura del repositorio

    backend/    API Spring Boot
    frontend/   Next.js

## License

Copyright (c) 2026 Jorge Cidre Fernández. All rights reserved.
This code is published for viewing only. See [LICENSE](LICENSE).
