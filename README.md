# Backline

[![CI](https://github.com/Lithuniel/backline/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/Lithuniel/backline/actions/workflows/ci.yml)

# Backline

(aquí va tu línea actual de la insignia del CI, sin cambios)

Inventario de equipo musical (guitarras y bajos al principio) para que un músico tenga registrado
marca, modelo, número de serie, fotos y documentos de sus instrumentos, y, como capa opcional posterior,
pueda preparar una reclamación al seguro si ocurre un robo, una pérdida o un incendio.

> Estado: **en desarrollo** (versión 0.1, MVP).

## Pila tecnológica

Java 25 · Spring Boot 4.1.3 · Spring Data JPA · Spring Security · MySQL 8.4 · Flyway · Maven ·
JUnit 5 · Testcontainers · ArchUnit · Docker Compose · GitHub Actions.

## Requisitos

- JDK 25 con `JAVA_HOME` apuntando a él.
- Docker Desktop en marcha.
- No hace falta instalar Maven: el proyecto trae Maven Wrapper (`mvnw`).

## Arrancar en local

Todos los comandos, desde `backend/`:

1. Copia `.env.example` a `.env`, cambia las contraseñas y genera un `JWT_SECRET` propio. Si el puerto 3306
   está ocupado, cambia `DB_PORT` (por ejemplo, a 3309). Docker Compose y Spring Boot leen el mismo `.env`.
2. Levanta la base de datos: `docker compose up -d`
3. Arranca la aplicación: `./mvnw spring-boot:run` (en Windows, `.\mvnw spring-boot:run`)
4. Comprueba que funciona: `http://localhost:8080/actuator/health` debe responder `{"status":"UP"}`.

| Variable                        | Uso                                                                                                             |
| ------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| `DB_HOST`, `DB_PORT`, `DB_NAME` | Dónde está MySQL                                                                                                |
| `DB_USER`, `DB_PASSWORD`        | Usuario de la aplicación                                                                                        |
| `DB_ROOT_PASSWORD`              | Usuario root del contenedor (solo Docker Compose)                                                               |
| `JWT_SECRET`                    | Secreto para firmar los tokens (HS256), de al menos 32 caracteres. Obligatorio: sin él la aplicación no arranca |
| `JWT_ACCESS_TTL`                | Duración del token de acceso (por defecto `15m`)                                                                |
| `JWT_REFRESH_TTL`               | Duración del refresh token (por defecto `14d`)                                                                  |
| `CORS_ALLOWED_ORIGIN`           | Origen permitido del frontend (por defecto `http://localhost:3000`)                                             |

Para generar un secreto en PowerShell:
`$b = New-Object byte[] 48; [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($b); [Convert]::ToBase64String($b)`

En producción no hay `.env`: se definen como variables de entorno, que tienen prioridad.

## Pruebas

Desde `backend/`: `./mvnw verify`

- Las pruebas con perfil `test` usan H2 en memoria y no necesitan Docker.
- Las clases que extienden `AbstractMySqlIntegrationTest` usan MySQL real con Testcontainers
  (un único contenedor compartido) y se omiten si Docker no está disponible.

## Integración continua

GitHub Actions ejecuta `./mvnw verify` con JDK 25 en cada push y en cada pull request contra `main`,
incluidas las pruebas con Testcontainers. Si algo falla, los informes de las pruebas quedan como artefacto
de la ejecución. `main` solo admite cambios por pull request con el CI en verde.

## Autenticación

- `POST /api/v1/auth/register`: crea la cuenta (email único sin distinguir mayúsculas, contraseña de 8 a 72 caracteres).
- `POST /api/v1/auth/login`: devuelve un token de acceso JWT de corta duración y un refresh token.
- `POST /api/v1/auth/refresh`: cambia un refresh token por un par nuevo. Cada refresh token sirve una sola vez;
  si se reutiliza uno ya cambiado, se cierran todas las sesiones del usuario.
- `POST /api/v1/auth/logout`: revoca la sesión de ese refresh token.

El resto de la API exige `Authorization: Bearer <token>`. Los errores siguen RFC 9457 (`ProblemDetail`)
con un campo `code` estable: `VALIDATION_ERROR` (400), `EMAIL_ALREADY_REGISTERED` (409),
`INVALID_CREDENTIALS`, `INVALID_REFRESH_TOKEN` y `UNAUTHENTICATED` (401).

### Seguridad

- Contraseñas con hash adaptativo (BCrypt) y refresh tokens guardados solo como hash SHA-256.
- El login responde igual y tarda lo mismo con un email inexistente que con una contraseña incorrecta.
- Ningún secreto (contraseña, token o hash) aparece en logs ni en respuestas; un test lo vigila.
- Los intentos de login fallidos se registran con el email enmascarado (`j***@dominio`).

## Estructura

Un paquete por funcionalidad (`com.backline.<funcionalidad>`) y, dentro, capas:
`web` (controladores; DTO en `web.dto`) → `service` (excepciones de negocio en `service.exception`) →
`repository`, con `domain` (entidades y enums) aparte. `ArchitectureTest` vigila estas reglas,
incluida la ubicación de DTO y excepciones.

## Estructura del repositorio

- `backend/`: API en Spring Boot.
- `.github/workflows/`: integración continua.
