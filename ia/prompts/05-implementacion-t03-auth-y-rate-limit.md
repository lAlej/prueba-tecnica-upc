# Prompt 05 — Implementación de T-03 (Autenticación JWT, RBAC y Rate Limiting)

## Prompts del candidato

1. > "Haz commit y push para cerrar T-02 y sigue con T-03"
2. > "Los endpoints ya creados, y los que estan por crear, tienen seguridad de rate limit? Agrega la regla de rate limit a los endpoints existentes, agregalos en los tickets que falta y actualiza ia/"

## Resultado obtenido

- Implementación del módulo `auth` (`POST /auth/login`, `GET /auth/me`, JWT `HS256` con secreto exclusivo del servidor y expiración `JWT_EXPIRES_IN`, `JwtAuthGuard`, `RolesGuard`, decoradores `@Roles` y `@CurrentUser`) y sus pruebas unitarias en Jest.
- Por iniciativa del candidato se agregó **rate limiting** con `@nestjs/throttler`:
  - `ThrottlerGuard` global (`100 req/min` por IP) cubriendo automáticamente los endpoints existentes y futuros (`products`, `categories`).
  - Límite estricto en `POST /auth/login` (`10 intentos/min` por IP) devolviendo `429 Too Many Requests` ante intentos de fuerza bruta.
  - Actualización de [`ia/planes/02-plan-tickets.md`](../planes/02-plan-tickets.md) para reflejar rate limiting en T-03, T-04 y `@SkipThrottle()` en `GET /health` (T-08).
- Corrección detectada en prueba en vivo: `@Type(() => Number)` en `PORT` dentro de `env.validation.ts` para convertir correctamente strings de `process.env`.
