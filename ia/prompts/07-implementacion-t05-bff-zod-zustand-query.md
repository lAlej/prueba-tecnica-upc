# Prompt 07 — Implementación de T-05 (BFF HttpOnly, Zod, Zustand y TanStack Query)

## Prompts del candidato

1. > "Perfecto, haz commit y push y continua con T-05"
2. > "1. FormEvent esta deprecado. 2. Usemos zod para validacion de forms y zustand para persistencia de datos. 3. Creo que los endpoints se podrian manejar de una mejor manera usando react query/tanstack (Esto solo duda, primero aclarame). 4. Crea un comando para correr el front y el backend desde root sin entrar a sus respectivas carpetas."
3. > "Si, agrega y usa react query en los endpoints que se crearon ahorita y se usara en los siguientes que vengan"

## Resultado obtenido

- Implementación de capa BFF en Next.js (`/api/auth/login`, `/api/auth/logout`, `/api/auth/me`, `/api/proxy/[...path]`) gestionando el JWT exclusivamente en una cookie `HttpOnly` + `SameSite=Lax`.
- Mejoras aplicadas por revisión del candidato:
  - Reemplazo de `FormEvent` (deprecado en React 19) por `ComponentProps<'form'>['onSubmit']`.
  - Validación declarativa con `zod` (`src/schemas/auth.schema.ts`).
  - Separación clara de estado: `zustand` (`useAuthStore`) para estado cliente en UI (sin persistir tokens en `localStorage`) y `@tanstack/react-query` (`QueryProvider`, `useLoginMutation`, `useLogoutMutation` con `queryClient.clear()` al cerrar sesión) para estado de servidor y mutaciones.
  - Creación de `package.json` raíz y `scripts/dev.mjs` para levantar API y Frontend en paralelo (`pnpm dev`) y ejecutar `lint`, `build`, `test` y `seed` desde la raíz.
