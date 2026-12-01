# Catálogo de Productos UPC

Aplicación full-stack construida con **NestJS**, **Next.js** y **PostgreSQL** (con **Prisma**) para cargar un catálogo desde CSV, exponer una API REST segura con JWT y RBAC (`admin` y `manager`), y administrarlo desde un Dashboard web.

---

## Stack y estructura

- **Backend:** Node.js + NestJS 12 + TypeScript + Prisma 6 + Jest (`:3000`)
- **Frontend:** Next.js 16 (App Router) + React 19 + Tailwind CSS + TanStack Query + React Hook Form + Zod + Zustand (`:3001`)
- **Base de datos:** PostgreSQL 16 vía Docker Compose (`:5432`) + Adminer opcional (`:8080`)
- **Extras implementados:**
  - **HU-E1:** Suite de pruebas unitarias con Jest (`pnpm test`)
  - **HU-E2:** Monitoreo `GET /health` (API + `SELECT 1` a PostgreSQL) usado como `healthcheck` en `docker-compose.yml`
  - **HU-E3:** Selección dependiente **Categoría → SubCategoría** en formulario y filtros

```text
prueba-tecnica-upc/
├── backend/              # API REST NestJS + Prisma + Seed CLI + Jest + Dockerfile
├── frontend/             # Dashboard Next.js + capa BFF HttpOnly + Dockerfile
├── data/
│   └── productos.csv     # CSV de entrada (ruta configurable con CSV_PATH o argumento CLI)
├── ia/                   # Documentación obligatoria del uso de IA (prompts, planes y criterio)
├── scripts/dev.mjs       # Runner para levantar API y Frontend en paralelo desde la raíz
├── docker-compose.yml    # db, api (healthcheck /health), frontend y adminer opcional
├── .env.example          # Plantilla de variables de entorno (sin secretos en Git)
├── package.json          # Scripts centralizados desde la raíz
└── README.md
```

---

## Requisitos previos

- Node.js 20.19+ / 22.9+ y `pnpm`
- Docker Desktop (o Docker Engine + Compose v2)

---

## Variables de entorno

Por seguridad **no se incluye el archivo `.env` en el repositorio público** (está ignorado en `.gitignore`). Copia la plantilla antes de iniciar:

```bash
cp .env.example .env
```

Variables principales en `.env.example`:

| Variable | Descripción | Valor por defecto |
|---|---|---|
| `POSTGRES_DB` / `POSTGRES_USER` / `POSTGRES_PASSWORD` / `POSTGRES_PORT` | Configuración de PostgreSQL en Docker | `productos_upc` / `prueba` / `prueba123` / `5432` |
| `DATABASE_URL` | Cadena de conexión PostgreSQL para NestJS/Prisma | `postgresql://prueba:prueba123@localhost:5432/productos_upc` |
| `PORT` | Puerto de la API NestJS | `3000` |
| `CORS_ORIGIN` | Origen permitido en CORS (separados por coma si hay varios) | `http://localhost:3001` |
| `JWT_SECRET` | Secreto HMAC-SHA256 (vive **solo en el backend**) | `cambia-este-secreto...` |
| `JWT_EXPIRES_IN` | Tiempo de expiración del token JWT | `1h` |
| `CSV_PATH` | Ruta al CSV para la carga inicial | `../data/productos.csv` |
| `NEXT_PUBLIC_API_URL` | URL base de la API para el BFF en local | `http://localhost:3000` |
| `COOKIE_SECURE` | Activar flag `Secure` en cookies (usar `true` detrás de HTTPS) | `false` |

---

## Opción A · Levantar en desarrollo local

Todos los comandos se ejecutan desde la **raíz del repositorio**:

```bash
# 1. Crear variables de entorno locales
cp .env.example .env

# 2. Levantar PostgreSQL y verificar estado (healthy)
pnpm db:up
docker compose ps

# 3. Instalar dependencias de backend y frontend
pnpm install:all

# 4. Generar cliente Prisma y aplicar migraciones
pnpm prisma:generate
pnpm --dir backend prisma:migrate:deploy

# 5. Ejecutar la carga inicial idempotente (CSV + usuarios)
pnpm seed

# 6. Levantar Backend (:3000) y Frontend (:3001) en paralelo
pnpm dev
```

- Frontend: `http://localhost:3001`
- API: `http://localhost:3000`
- Healthcheck: `http://localhost:3000/health`
- Adminer (opcional): `docker compose --profile tools up -d` → `http://localhost:8080`

---

## Opción B · Levantar todo el stack con Docker Compose

```bash
# 1. Crear .env desde la plantilla
cp .env.example .env

# 2. Construir y levantar db, api (aplica migraciones al arrancar) y frontend
docker compose up --build -d

# 3. Verificar que db y api estén (healthy)
docker compose ps

# 4. Ejecutar la carga inicial del CSV y usuarios dentro del contenedor api
docker compose exec api pnpm seed:prod
```

---

## Carga inicial desde CSV (idempotente)

```bash
# Usando la ruta por defecto (CSV_PATH o ../data/productos.csv)
pnpm seed

# O especificando un archivo CSV distinto por argumento
pnpm --dir backend seed ../data/productos.csv
```

El cargador utiliza `csv-parse` (RFC 4180), puede ejecutarse múltiples veces sin duplicar registros y genera un reporte auditable por línea sobre las 120 filas de `data/productos.csv`:
- **5 categorías**, **17 subcategorías**, **107 productos** y **2 usuarios** (contraseñas hasheadas con `bcryptjs`).
- **4 filas cargadas con advertencia:** `Id 106` (dígito verificador UPC-A inválido), `Id 107` (espacios recortados en `UpcCode`), `Id 108` (códigos en minúscula normalizados a mayúsculas) e `Id 50` (`Id` de origen duplicado con UPC válido único, cargado con ID autogenerado).
- **13 filas rechazadas con motivo explícito:** UPC duplicados (`Id 101`, `Id 2` repetida), UPC corruptos (`Id 103` 11 dígitos, `Id 104` notación científica, `Id 105` letra `O`), campos obligatorios vacíos (`Id 111`, `Id 113`, `Id 114`), jerarquía incoherente (`Id 112` `BEB`/`LAC-LEC`), fechas inválidas o incoherentes (`Id 115` `2026-02-30`, `Id 116` no ISO 8601, `Id 117` `UpdatedDate < DateAdded`) y columnas rotas (`Id 118` coma sin comillas).

---

## Credenciales de prueba y ejemplos de API

| Usuario | Contraseña | Rol | Permisos |
|---|---|---|---|
| `admin@prueba.local` | `Admin123!` | `admin` | Consultar, crear, editar y eliminar productos |
| `manager@prueba.local` | `Manager123!` | `manager` | Solo consultar (`GET`) |

### Ejemplo de login (`POST /auth/login`)

```bash
curl -s -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"admin@prueba.local","password":"Admin123!"}'
```

Respuesta:
```json
{
  "accessToken": "<jwt-hs256-con-expiracion>",
  "user": { "id": 1, "email": "admin@prueba.local", "role": "admin" }
}
```

### Consultar productos y healthcheck

```bash
# Listar productos (paginado y filtrable)
curl -s "http://localhost:3000/products?page=1&limit=10&categoryCode=BEB" \
  -H "Authorization: Bearer <accessToken>"

# Crear producto (solo admin; manager recibe 403)
curl -s -X POST http://localhost:3000/products \
  -H "Authorization: Bearer <accessToken>" \
  -H "Content-Type: application/json" \
  -d '{"upcCode":"012345678905","upcDescription":"Agua Test 500ml","categoryCode":"BEB","subCategoryCode":"BEB-AGU"}'

# Estado de salud (público, exento de rate limit)
curl -s http://localhost:3000/health
```

### Endpoints principales

| Método | Ruta | Token | Roles | Descripción |
|---|---|---|---|---|
| `POST` | `/auth/login` | No | — | Inicia sesión (rate limit estricto: 10 req/min) |
| `GET` | `/auth/me` | Sí (`Bearer`) | `admin`, `manager` | Perfil de sesión actual |
| `GET` | `/products` | Sí (`Bearer`) | `admin`, `manager` | Lista paginada con `search`, `categoryCode`, `subCategoryCode` |
| `GET` | `/products/:id` | Sí (`Bearer`) | `admin`, `manager` | Detalle de producto (`404` si no existe) |
| `POST` | `/products` | Sí (`Bearer`) | `admin` | Crea producto (`400` validación/jerarquía, `409` UPC duplicado) |
| `PUT` / `PATCH` | `/products/:id` | Sí (`Bearer`) | `admin` | Actualiza producto conservando `dateAdded`/`addedBy` |
| `DELETE` | `/products/:id` | Sí (`Bearer`) | `admin` | Elimina producto (`404` si no existe) |
| `GET` | `/categories` | Sí (`Bearer`) | `admin`, `manager` | Lista categorías (solo lectura) |
| `GET` | `/categories/:categoryCode/subcategories` | Sí (`Bearer`) | `admin`, `manager` | Lista subcategorías de una categoría (`HU-E3`) |
| `GET` | `/health` | No | — | Salud de API y conexión a PostgreSQL (`HU-E2`) |

---

## Pruebas automatizadas y calidad de código

```bash
# Pruebas unitarias con Jest (HU-E1)
pnpm test

# Lint en backend (oxlint --type-aware) y frontend (eslint)
pnpm lint

# Compilación de backend y frontend
pnpm build
```

---

## Supuestos y decisiones técnicas

Al auditar la especificación y `data/productos.csv` se detectaron vulnerabilidades de seguridad, antipatrones REST/rendimiento y datos corruptos que se corrigieron de forma intencional y fundamentada (el análisis completo se documenta en [`ia/planes/01-hallazgos-y-arquitectura.md`](./ia/planes/01-hallazgos-y-arquitectura.md)):

1. **Login por `POST /auth/login` (body JSON) en lugar de `GET` con credenciales en query string:** evita exponer contraseñas en historial, proxies y logs HTTP.
2. **`JWT_SECRET` exclusivamente en el backend (sin header `X-Jwt-Secret` ni `NEXT_PUBLIC_JWT_SECRET`):** confiar en un secreto enviado por el cliente permite forjar tokens `admin` arbitrarios.
3. **JWT con expiración (`JWT_EXPIRES_IN=1h`) y algoritmo `HS256` estricto:** mitiga el impacto de tokens comprometidos.
4. **Contraseñas hasheadas con `bcryptjs`:** nunca se almacenan contraseñas en texto plano en PostgreSQL; ante olvidos corresponde un flujo de restablecimiento, no lectura directa.
5. **Sin enumeración de usuarios:** el login responde el mismo `401 Credenciales inválidas.` tanto si el usuario no existe como si falla la contraseña.
6. **Sesión en cookie `HttpOnly` vía capa BFF en Next.js (en lugar de `localStorage` y `token` en el body):** protege el JWT ante XSS y mantiene el estándar HTTP `Authorization: Bearer` entre el BFF y la API.
7. **Rate limiting (`@nestjs/throttler`):** límite global de `100 req/min` por IP y límite estricto de `10 req/min` en `POST /auth/login` (`429 Too Many Requests`), excluyendo `/health` con `@SkipThrottle()`.
8. **CORS restringido a `CORS_ORIGIN`:** evita aceptar cualquier origen (`*`).
9. **`.env` fuera de Git:** solo se versiona `.env.example` para no filtrar secretos en un repositorio público.
10. **`DELETE /products/:id` en lugar de `GET /products/:id/delete`:** respeta la semántica HTTP y evita mutaciones destructivas vía `GET`.
11. **`UpcCode` almacenado como `VARCHAR(12) UNIQUE` (no numérico):** preserva ceros a la izquierda (ej. `010433218194`, `Id 102`) y evita colisiones de integridad.
12. **Unicidad de `upcCode` en BD + API (`409 Conflict`) y paginación SQL:** elimina la descarga completa del catálogo al frontend y evita condiciones de carrera.
13. **Auditoría (`dateAdded`, `updatedDate`, `addedBy`, `modifiedBy`) controlada por el backend en UTC ISO 8601:** rechaza con `400` cualquier intento del cliente de enviar estos campos (`forbidNonWhitelisted: true`).
14. **Manejo seguro de errores `500`:** los detalles técnicos y stack traces se registran únicamente en logs del servidor con un `requestId`; el cliente recibe un mensaje genérico con ese `requestId`.
15. **Carga inicial como CLI (`pnpm seed`) en lugar de `POST /load` público:** evita exponer cargas masivas sin autenticación y permite configurar la ruta del CSV.
16. **Calidad de datos del CSV:** normalización segura de espacios y mayúsculas, carga con advertencia auditable de casos recuperables (como `Id 106` por dígito verificador UPC-A) y rechazo documentado de las 13 filas corruptas o duplicadas por UPC.
