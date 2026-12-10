# Backline

[![CI](https://github.com/Lithuniel/backline/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/Lithuniel/backline/actions/workflows/ci.yml)

Inventario de equipo musical (guitarras y bajos al principio) para que un músico tenga registrado
marca, modelo, número de serie, fotos y documentos de sus instrumentos, y, como capa opcional posterior,
pueda preparar una reclamación al seguro si ocurre un robo, una pérdida o un incendio.

> Estado: **en desarrollo** (versión 0.1, MVP). Proyecto personal de portfolio.

## Pila tecnológica
Java 25 · Spring Boot 4.1.3 · Spring Data JPA · Spring Security · MySQL 8.4 · Flyway · Maven ·
JUnit 5 · Testcontainers · ArchUnit · Docker Compose · GitHub Actions.

## Requisitos
- JDK 25 con `JAVA_HOME` apuntando a él.
- Docker Desktop en marcha.
- No hace falta instalar Maven: el proyecto trae Maven Wrapper (`mvnw`).

## Arrancar en local
Todos los comandos, desde `backend/`:
1. Copia `.env.example` a `.env` y cambia las contraseñas. Si el puerto 3306 está ocupado, cambia `DB_PORT`
   (por ejemplo, a 3309). Docker Compose y Spring Boot leen el mismo `.env`.
2. Levanta la base de datos: `docker compose up -d`
3. Arranca la aplicación: `./mvnw spring-boot:run` (en Windows, `.\mvnw spring-boot:run`)
4. Comprueba que funciona: <http://localhost:8080/actuator/health> debe responder `{"status":"UP"}`.

| Variable | Uso |
|---|---|
| `DB_HOST`, `DB_PORT`, `DB_NAME` | Dónde está MySQL |
| `DB_USER`, `DB_PASSWORD` | Usuario de la aplicación |
| `DB_ROOT_PASSWORD` | Usuario root del contenedor (solo Docker Compose) |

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

## Estructura
Un paquete por funcionalidad (`com.backline.<funcionalidad>`) y, dentro, capas:
`web` (controladores y DTO) → `service` → `repository`, con `domain` (entidades y enums) aparte.
`ArchitectureTest` vigila estas reglas.

## Estructura del repositorio
- `backend/`: API en Spring Boot.
- `.github/workflows/`: integración continua.
