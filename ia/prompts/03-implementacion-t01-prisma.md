# Prompt 03 — Implementación de T-01 (Prisma, migraciones y base del Backend)

## Prompts del candidato

1. > "Si, haz un commit y push de la planificacion de los tickets. Cuando termines, arranca con T-01, usaremos Prisma"
2. > "Por que se necesita el @map en los schemas?

## Resultado obtenido

- Instalación y configuración de Prisma 6 (`schema.prisma`), migración inicial `20261130204442_init` aplicada en PostgreSQL y generación de Prisma Client.
- Configuración base de NestJS: `PrismaModule`, validación fail-fast de variables de entorno (`env.validation.ts`), CORS restringido a `CORS_ORIGIN`, `ValidationPipe` estricto y filtro global seguro de excepciones (`all-exceptions.filter.ts`) con `requestId` y mapeo de errores Prisma (`P2002` → `409`, `P2025` → `404`).
- Revisión técnica por parte del candidato del propósito de `@map`/`@@map` (convención `camelCase` en TS vs `snake_case` en PostgreSQL).
