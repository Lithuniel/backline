# Backline

[![CI](https://github.com/Lithuniel/backline/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/Lithuniel/backline/actions/workflows/ci.yml)

> Estado: **en desarrollo** (versión 0.1, MVP).

Aplicación web para que un músico registre su equipo (guitarras y bajos primero).

**[Ver la demo](https://backlineapp.es)**: pulsa «Ver la demo» en la pantalla de entrada. No hace falta registrarse; los datos son de muestra y de solo lectura.

<p>
  <img src="docs/images/login.jpg" alt="Pantalla de entrada en el móvil, con el botón de la demo" width="240">
  <img src="docs/images/equipment-list.jpg" alt="Lista de guitarras con foto, marca y modelo" width="240">
  <img src="docs/images/equipment-detail.jpg" alt="Ficha de una guitarra en modo oscuro" width="240">
</p>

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

Crear una cuenta necesita recibir un correo, así que en local hace falta un servidor de correo de pruebas (por ejemplo Mailpit) apuntado en `MAIL_HOST`/`MAIL_PORT` del `.env`; sin eso, el registro no se puede terminar.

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
| `REGISTER_MAX_PER_HOUR`         | Correos de registro máximos por hora para un mismo correo | `30`             |
| `REGISTER_MAX_PER_IP`           | Registros máximos por hora desde una dirección     | `5`                     |
| `REGISTER_MAILS_MAX_PER_DAY`    | Correos de registro enviados al día, en total      | `90`                    |
| `REGISTRATION_TTL`              | Duración del enlace para terminar de crear la cuenta | `24h`                 |
| `CONFIRM_MAX_PER_IP`            | Enlaces de registro probados por hora desde una dirección | `20`             |
| `LOGIN_MAX_PER_IP`              | Inicios de sesión por dirección cada 15 minutos    | `30`                    |
| `DEMO_MAX_PER_IP`               | Entradas a la demo por hora desde una dirección    | `20`                    |
| `EXCHANGE_RATES_ENABLED`        | Descarga los cambios de moneda del BCE             | `true`                  |
| `DEMO_ENABLED`                  | Carga los datos de muestra y abre la demo          | `false`                 |
| `DEMO_SESSION_TTL`              | Duración de una sesión de la demo                  | `2h`                    |
| `PUBLIC_URL`                    | Dirección de la web en los enlaces de los correos  | `http://localhost:3000` |
| `PASSWORD_RESET_TTL`            | Duración del enlace para cambiar la contraseña     | `1h`                    |
| `FORGOT_MAX_PER_IP`             | Enlaces pedidos por hora desde una dirección       | `10`                    |
| `RESET_MAX_PER_IP`              | Cambios intentados por hora desde una dirección    | `20`                    |
| `RESET_MAILS_MAX_PER_DAY`       | Enlaces enviados al día, en total                  | `90`                    |
| `MAIL_HOST`                     | Servidor SMTP. Vacío: no se envían correos         | (vacío)                 |
| `MAIL_PORT`                     | Puerto SMTP, con STARTTLS obligatorio              | `587`                   |
| `MAIL_USERNAME`                 | Usuario SMTP                                       | (vacío)                 |
| `MAIL_PASSWORD`                 | Contraseña SMTP                                    | (vacío)                 |
| `MAIL_FROM`                     | Remitente. Obligatorio si hay `MAIL_HOST`          | (vacío)                 |

Generar `JWT_SECRET` en PowerShell:

    $b = New-Object byte[] 48; [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($b); [Convert]::ToBase64String($b)

El archivo `.env` no se sube al repositorio.

`STORAGE_PATH` es obligatoria: sin ella el backend no arranca. La ruta es relativa a `backend/`, así que `../data/storage` guarda los archivos en `data/storage` en la raíz del proyecto, que no se sube al repositorio.

#### Frontend

| Variable                | Descripción                                                                         | Por defecto             |
| ----------------------- | ----------------------------------------------------------------------------------- | ----------------------- |
| `BACKEND_URL`           | URL del backend. Solo la usa el servidor de Next.js: nunca llega al navegador       | `http://localhost:8080` |
| `SESSION_COOKIE_SECURE` | Cookies de sesión con `Secure` y prefijo `__Host-`. `false` solo en local sin HTTPS | `true`                  |
| `DEMO_ENABLED`          | Muestra el botón «Ver la demo». Necesita `DEMO_ENABLED=true` también en el backend  | `false`                 |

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

En los pull requests a `main` y al fusionar, el trabajo `images` construye las dos imágenes de Docker, las arranca juntas con MySQL, comprueba que la demo funciona y busca vulnerabilidades altas o críticas con arreglo disponible. En `main`, el trabajo `publish` sube esas mismas imágenes a GitHub Container Registry con las etiquetas `sha-<commit>` y `main`.

## Despliegue

`deploy/compose.yaml` arranca en producción MySQL, el backend y el frontend con las imágenes publicadas. No publica ningún puerto: delante va un proxy inverso con HTTPS que envía el tráfico al frontend (puerto 3000). MySQL y el backend solo son accesibles desde la red interna.

| Variable                | Descripción                                                        |
| ----------------------- | ------------------------------------------------------------------ |
| `IMAGE_TAG`             | Versión que se despliega, con la etiqueta `sha-<commit>`           |
| `DB_PASSWORD`           | Contraseña del usuario de la aplicación en MySQL                   |
| `DB_ROOT_PASSWORD`      | Contraseña de administración de MySQL                              |
| `JWT_SECRET`            | Clave HS256, mínimo 32 bytes en Base64                             |
| `PUBLIC_URL`            | Dirección pública de la aplicación, con `https://` y sin `/` final |
| `REGISTER_MAX_PER_HOUR` | Registros máximos por hora, en total                               |

Todas son obligatorias: si falta alguna, el despliegue no arranca. `REGISTER_MAX_PER_IP`, `LOGIN_MAX_PER_IP`, `DEMO_MAX_PER_IP`, `RESET_MAILS_MAX_PER_DAY`, `EXCHANGE_RATES_ENABLED` y las variables `MAIL_*` son opcionales; sin `MAIL_HOST` no se envían correos. Para volver a una versión anterior se cambia `IMAGE_TAG` y se despliega de nuevo; las migraciones de la base de datos no se deshacen.

Para publicar una versión nueva:

1. Fusiona el cambio en `main` y espera a que termine el CI, que publica las imágenes.
2. Pon en `IMAGE_TAG` el valor `sha-<commit>`, con el identificador completo del commit.
3. Vuelve a desplegar `deploy/compose.yaml`. Las migraciones se aplican al arrancar el backend.
4. Comprueba que la web se abre y que se puede entrar en la demo.

### Copias de seguridad

`deploy/backup` contiene la copia nocturna, que se instala en el servidor con systemd. Vuelca MySQL, guarda el volcado y las fotos con [restic](https://restic.net) en un almacenamiento externo compatible con S3 y comprueba el resultado. Los datos salen del servidor ya cifrados, y se conservan 7 copias diarias y 4 semanales.

| Archivo                   | Destino en el servidor                                        |
| ------------------------- | ------------------------------------------------------------- |
| `backup.sh`               | `/usr/local/sbin/backline-backup`, ejecutable                 |
| `backline-backup.service` | `/etc/systemd/system/`                                        |
| `backline-backup.timer`   | `/etc/systemd/system/`                                        |
| `backup.env.example`      | `/etc/backline/backup.env`, con los valores reales y modo 600 |

La contraseña de cifrado va en `/etc/backline/restic-password` (modo 600) y debe guardarse también fuera del servidor: sin ella las copias no se pueden abrir. `HEALTHCHECK_URL` es opcional y avisa a un servicio de monitorización si una copia falla o no llega.

```bash
systemctl enable --now backline-backup.timer
systemctl start backline-backup.service
journalctl -u backline-backup.service
```

## Autenticación

| Método | Ruta                           | Respuesta                        |
| ------ | ------------------------------ | -------------------------------- |
| POST   | `/api/v1/auth/register`        | 202, exista o no la cuenta       |
| POST   | `/api/v1/auth/register/confirm`| 201 con los tokens               |
| POST   | `/api/v1/auth/login`           | 200 con los tokens               |
| POST   | `/api/v1/auth/refresh`         | 200 con tokens nuevos (rotación) |
| POST   | `/api/v1/auth/logout`          | 204                              |
| POST   | `/api/v1/auth/demo`            | 200 con un token de solo lectura |
| POST   | `/api/v1/auth/password/forgot` | 202, exista o no la cuenta       |
| POST   | `/api/v1/auth/password/reset`  | 204                              |

La contraseña tiene de 8 caracteres a 72 bytes (UTF-8). Los errores siguen RFC 9457 (ProblemDetail) con un `code` estable.

El registro es en dos pasos, para que nadie pueda reservar la cuenta de otra persona con su propio correo: `/register` solo pide el correo y siempre responde 202, exista ya la cuenta o no. Si el correo es nuevo, se envía un enlace de un solo uso (`REGISTRATION_TTL`, 24 horas por defecto) con el que `/register/confirm` crea la cuenta (con la contraseña y el nombre elegidos en ese momento) y abre sesión. Si el correo ya tiene cuenta, se envía un aviso en vez de un enlace. No se guarda nada de la cuenta hasta que se confirma el enlace; el correo pendiente se borra solo al caducar.

El registro, el inicio de sesión, la demo y la recuperación de la contraseña tienen un límite de intentos por dirección IP; al superarlo responden `429 TOO_MANY_ATTEMPTS` con `Retry-After`. El frontend toma la dirección que añade el proxy inverso y la envía al backend en `X-Client-IP`. Por eso el backend no queda accesible desde fuera. Las direcciones solo se guardan en memoria.

### Recuperar la contraseña

`forgot` envía un enlace de un solo uso que caduca en una hora; pedir otro no anula el anterior, pero al usar uno se anulan todos. El token va en el fragmento del enlace (`#token=`), que el navegador no envía al servidor, y en la base de datos solo se guarda su hash. `reset` cambia la contraseña, anula todos los refresh tokens y avisa por correo; un access token ya emitido vale hasta que caduca (`JWT_ACCESS_TTL`).

Los correos salen por SMTP en segundo plano, con hilos, cola y tiempos limitados. Si el proveedor falla, ese correo se pierde y el resto de la aplicación sigue funcionando.

### Sesión en el navegador

El navegador nunca habla con el backend. La parte de servidor de Next.js hace de intermediaria (BFF): guarda los tokens en dos cookies `httpOnly`, `Secure` y `SameSite=Lax` y los añade a cada llamada. JavaScript no puede leer los tokens. El access token se renueva solo en `proxy.ts` cuando caduca, con una única renovación aunque lleguen varias peticiones a la vez. Las peticiones que cambian datos solo se aceptan desde el propio origen.

### Modo claro y oscuro

Sin elección previa, la interfaz sigue el modo del sistema. El interruptor de la cabecera lo cambia y lo recuerda un año en la cookie `bl_theme` de ese navegador, también en la demo; las pantallas de entrada y registro no lo muestran, pero respetan el modo elegido. El servidor la lee antes de responder, así que la página llega ya con el modo elegido y no parpadea al cargar.

### Demo

Con `DEMO_ENABLED=true` en el backend y en el frontend, la pantalla de entrada muestra «Ver la demo»: entra sin registro en una cuenta de muestra. El token de la demo es de solo lectura y no se renueva; el backend rechaza cualquier escritura con 403 y `DEMO_READ_ONLY`. La cuenta no tiene contraseña conocida y su correo no se puede registrar. Los datos salen de `backend/src/main/resources/demo` y se cargan al arrancar, sin duplicarse; si cambian, el siguiente arranque sustituye los anteriores.

### Página principal y cambios de moneda

`GET /api/v1/dashboard?currency=EUR` resume lo pagado por los instrumentos en posesión: total, por tipo y por año de compra. Acepta 18 monedas y devuelve los importes como texto, para no perder precisión.

Cada compra se convierte con el cambio de referencia del Banco Central Europeo de su día, o el último anterior si ese día no hubo. Si no hay fecha, o la compra es anterior al primer cambio publicado, se usa el más cercano y la respuesta lo cuenta aparte. El primer arranque descarga el histórico desde 1999; después se buscan los días nuevos cada seis horas. Si el BCE no responde, la aplicación sigue con los cambios guardados.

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
    deploy/     Docker Compose de producción

## License

Copyright (c) 2026 Jorge Cidre Fernández. All rights reserved.
This code is published for viewing only. See [LICENSE](LICENSE).
