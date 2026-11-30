# Uso de Inteligencia Artificial en la Prueba Técnica

Este directorio documenta de forma transparente cómo se utilizó la IA durante el desarrollo del proyecto, qué herramientas se emplearon, qué propuestas se aceptaron, cuáles se modificaron y qué requisitos problemáticos del enunciado se decidieron corregir con criterio de ingeniería.

## Herramientas utilizadas

- **Antigravity (Google DeepMind / Gemini):** Asistente agéntico utilizado para análisis de requerimientos, auditoría de seguridad sobre la especificación, inspección del CSV de entrada, planificación de arquitectura, generación asistida de código, pruebas y documentación.

## Flujo de trabajo con IA

1. **Lectura y auditoría crítica del enunciado y datos (`prompts/01-analisis-inicial.md`):** Antes de escribir código se revisaron todas las historias de usuario, el esquema de autenticación, los endpoints propuestos y las 120 filas de `data/productos.csv`.
2. **Detección de antipatrones y definición de decisiones (`planes/01-hallazgos-y-arquitectura.md`):** Se identificaron vulnerabilidades de seguridad y antipatrones de diseño incluidos en la especificación (por ejemplo, `GET /auth/login` con credenciales en query string, `X-Jwt-Secret` desde el frontend, contraseñas en texto plano, `GET` para eliminar, `UpcCode` como numérico, `.env` versionado en git, etc.) y se acordó corregirlos aplicando estándares de la industria.
3. **Desglose en tickets manejables (`prompts/02-desglose-tickets.md`, `planes/02-plan-tickets.md`):** Se dividieron todas las historias obligatorias (`HU-01` a `HU-04`) y opcionales (`HU-E1` a `HU-E3`) en 8 tickets medianos con alcance, criterios de aceptación y notas técnicas.
4. **Implementación incremental:** Trabajo por tickets con revisión humana y commits atómicos siguiendo Conventional Commits.

## Estructura de esta carpeta

- `prompts/`:
  - `01-analisis-inicial.md`: Lectura del enunciado, auditoría inicial y creación de la estructura base.
  - `02-desglose-tickets.md`: Planificación y división de las historias de usuario en tickets.
  - `03-implementacion-t01-prisma.md`: Elección de Prisma, implementación de T-01 y revisión técnica de decisiones clave.
  - `04-implementacion-t02-seed.md`: Implementación del cargador CSV idempotente (T-02), política de advertencias y revisión técnica.
  - `05-implementacion-t03-auth-y-rate-limit.md`: Autenticación JWT, RBAC, revisión de Guards/Reflector y adición de rate limiting por iniciativa del candidato.
  - `06-implementacion-t04-crud-y-refactor.md`: API REST de Productos y Categorías (T-04) y refactor SRP/DRY de interfaces, mappers y utilidades.
- `planes/`:
  - `01-hallazgos-y-arquitectura.md`: Auditoría de vulnerabilidades/antipatrones del enunciado y anomalías de `data/productos.csv`.
  - `02-plan-tickets.md`: Desglose de todas las historias de usuario (`HU-01` a `HU-04` y `HU-E1` a `HU-E3`) en tickets medianos con alcance, criterios de aceptación y notas técnicas.

## Registro de revisión (aceptado / modificado / descartado)

| Etapa | Qué se aceptó | Qué se modificó | Qué se descartó y por qué |
|---|---|---|---|
| Análisis y estructura inicial | Estructura en un solo repositorio con `backend/` (NestJS), `frontend/` (Next.js), `data/`, `ia/` y `pnpm` como gestor de paquetes. Se conserva `data/productos.csv` en el repo con ruta configurable para facilitar la evaluación. | Se unificó la base inicial en un solo commit raíz (`first commit`) y se configuró `.env.example` sin incluir `.env` en git ni `NEXT_PUBLIC_JWT_SECRET`. | Se descartó implementar los antipatrones literales de la especificación (login por `GET`, secreto JWT desde el front, contraseñas en texto plano, `GET` destructivo, `UpcCode` numérico, etc.) por constituir vulnerabilidades críticas y bugs de integridad de datos. |
| Planificación por tickets | División en 8 tickets medianos (`T-01` a `T-08`) cubriendo obligatorias y extras con trazabilidad y orden de dependencias. | Se consolidaron en un único documento estructurado (`02-plan-tickets.md`) y se decidió registrar en `ia/prompts/` únicamente los prompts clave. | Se descartó fragmentar en micro-tickets demasiado pequeños para mantener commits incrementales significativos y manejables dentro del tiempo de la prueba. |
| T-01 Modelo, migraciones y base Backend | Esquema Prisma (`categories`, `subcategories`, `products`, `users`), `PrismaModule`, `ConfigModule` con validación de entorno, `ValidationPipe` global, CORS restringido y `AllExceptionsFilter` seguro con `requestId`. | Se fijó Prisma 6 (`^6.19.0`) con `allowBuilds` en `backend/pnpm-workspace.yaml` para compatibilidad limpia con NestJS CJS, Jest y `pnpm` v12; `upc_code` tipado como `VARCHAR(12) UNIQUE` y `updated_date` sin `@updatedAt` automático para preservar fechas históricas del CSV. | Se descartó `UpcCode` numérico, CORS abierto (`*`) y la exposición de stack traces/errores técnicos en respuestas `500`. |
| T-02 Cargador CSV y seed de usuarios | Parser RFC 4180 (`csv-parse`), validación estricta con reporte por línea, carga idempotente de 5 categorías, 17 subcategorías, 107 productos y 2 usuarios hasheados con `bcryptjs`, con ruta `CSV_PATH` configurable. | Por decisión del candidato, anomalías recuperables/blandas como dígito verificador UPC-A inválido (`Id 106`), espacios en UPC (`Id 107`), minúsculas (`Id 108`) e `Id` de origen duplicado con UPC único (`Id 50`) se cargan emitiendo advertencia auditable en el reporte; solo se rechazan las 13 filas corruptas o duplicadas por UPC. | Se descartó exponer `POST /load` público sin autenticación, almacenar contraseñas en texto plano para soporte y abortar toda la carga por filas malformadas. |
| T-03 Autenticación JWT, RBAC y Rate Limiting | Módulo `auth` con `POST /auth/login`, `GET /auth/me`, JWT `HS256` firmado exclusivamente con `JWT_SECRET` del servidor y expiración `JWT_EXPIRES_IN`, `JwtAuthGuard`, `RolesGuard`, decoradores `@Roles`/`@CurrentUser`, rate limiting (`@nestjs/throttler`) y pruebas Jest. | Se implementó `JwtAuthGuard` directo con `@nestjs/jwt` validando `algorithms: ['HS256']`; por iniciativa del candidato se agregó `ThrottlerGuard` global (`100 req/min`) y límite estricto en `/auth/login` (`10 intentos/min`, `429`), actualizando los tickets T-03, T-04 y T-08. | Se descartó `GET /auth/login` con credenciales en query string, header `X-Jwt-Secret` desde el cliente, tokens sin expiración, mensajes diferenciados que permitan enumeración de usuarios y aceptar el token dentro del body JSON. |
| T-04 API REST de Productos y Categorías | Módulos `categories` (solo lectura: `GET /categories` y `GET /categories/:categoryCode/subcategories`) y `products` (`GET` paginado/filtrado, `GET /:id`, `POST`, `PUT`/`PATCH`, `DELETE`), validación de jerarquía y unicidad (`409`), auditoría UTC asignada en backend y pruebas Jest. | Por revisión del candidato se aplicó un refactor SRP/DRY separando interfaces (`interfaces/*-responses.interface.ts`), mapeo Prisma→API (`products/mappers/product.mapper.ts`) y utilidades compartidas (`common/utils/date.util.ts`, `dto-transforms.util.ts`) para dejar los servicios enfocados solo en reglas de negocio. | Se descartó `GET /products/:id/delete`, la validación de UPC duplicado en el frontend, confiar en campos de auditoría provenientes del formulario, y mantener mezclados en los servicios el código de DTOs/transformaciones, interfaces y mappers que no pertenecen a las reglas de negocio (violación de SRP/DRY). |
