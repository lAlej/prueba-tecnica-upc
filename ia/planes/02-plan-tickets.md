# Plan 02 — Desglose de Historias de Usuario en Tickets

Este documento divide todas las historias de usuario de la prueba —obligatorias (`HU-01` a `HU-04`) y opcionales (`HU-E1` a `HU-E3`)— en **8 tickets medianos y manejables**, ordenados por dependencia técnica para facilitar entregas incrementales y commits limpios.

---

## Mapa de trazabilidad

| Ticket | Título | HUs cubiertas | Prioridad | Dependencias |
|---|---|---|---|---|
| **T-01** | Modelo de datos, migraciones y configuración base del Backend | HU-01 | Obligatoria | — |
| **T-02** | Cargador idempotente del CSV y seed de usuarios | HU-01 | Obligatoria | T-01 |
| **T-03** | Autenticación JWT segura y control de roles (RBAC) | HU-03, HU-04 | Obligatoria | T-01, T-02 |
| **T-04** | API REST de Productos, Categorías y SubCategorías | HU-02, HU-04, HU-E3 | Obligatoria + Extra | T-01, T-03 |
| **T-05** | Base del Frontend, capa BFF con cookie `HttpOnly` y Login/Logout | HU-03, HU-04 | Obligatoria | T-03 |
| **T-06** | Pantallas de Catálogo, Detalle, CRUD de Productos y selector dependiente | HU-02, HU-04, HU-E3 | Obligatoria + Extra | T-04, T-05 |
| **T-07** | Pruebas unitarias automatizadas con Jest | HU-E1 | Extra | T-02, T-03, T-04 |
| **T-08** | Endpoint `/health`, Dockerización completa y documentación final | HU-E2 + Entregables | Extra + Entrega | T-04, T-06, T-07 |

---

## T-01 · Modelo de datos, migraciones y configuración base del Backend

**Historias asociadas:** `HU-01`  
**Prioridad:** Obligatoria

### Alcance
- Configurar variables de entorno tipadas/validadas en `backend/` (`@nestjs/config`), lectura de `.env` y validación al arranque (fallar rápido si falta `DATABASE_URL` o `JWT_SECRET`).
- Configurar conexión a PostgreSQL con ORM y sistema de **migraciones reproducibles** (`migration:run`).
- Diseñar e implementar el esquema físico de base de datos:
  - `categories`: `id`, `code` (`VARCHAR`, `UNIQUE`), `name` (`VARCHAR`), timestamps.
  - `subcategories`: `id`, `code` (`VARCHAR`, `UNIQUE`), `name` (`VARCHAR`), `category_id` (FK a `categories.id`, índice).
  - `products`: `id` (autoincremental/UUID propio, no el `Id` del CSV), `upc_code` (`VARCHAR(12)`, `UNIQUE`, índice), `upc_description` (`VARCHAR`), `subcategory_id` (FK a `subcategories.id`, índice), `date_added` (`TIMESTAMPTZ`), `updated_date` (`TIMESTAMPTZ`), `added_by` (`VARCHAR`), `modified_by` (`VARCHAR`).
  - `users`: `id`, `email` (`VARCHAR`, `UNIQUE`), `password_hash` (`VARCHAR`), `role` (`admin` | `manager`), timestamps.
- Configurar `ValidationPipe` global (`whitelist: true`, `forbidNonWhitelisted: true`, `transform: true`), CORS restringido a `CORS_ORIGIN` y un filtro global de excepciones que registre errores técnicos internamente (con `requestId`) y responda mensajes seguros al cliente.

### Criterios de aceptación
- Las migraciones crean todas las tablas, llaves foráneas, restricciones `UNIQUE` e índices en una BD limpia de PostgreSQL levantada con `docker-compose.yml`.
- Desde una `Category` se pueden consultar sus `SubCategories`; desde una `SubCategory`, su `Category` padre y sus `Products`; cada `Product` pertenece exactamente a una `SubCategory`.
- `upc_code` preserva ceros a la izquierda (tipo texto `VARCHAR(12)`).
- Ante un error inesperado `500`, la respuesta HTTP no expone stack traces ni detalles internos de SQL, pero el log del servidor sí registra el detalle asociado a un `requestId`.
- CORS solo acepta el origen configurado en `CORS_ORIGIN`.

### Información a tener en cuenta
- **Desvío documentado frente al PDF:** Se descarta guardar `UpcCode` como campo numérico porque en `data/productos.csv` existe `010433218194` (línea 24) que perdería el cero inicial y colisionaría con `10433218194` (línea 32).
- No usar el `Id` del CSV como clave primaria porque el CSV contiene `Id` duplicados para productos distintos (`Id 50` en líneas 59 y 96).
- Todas las columnas de fecha deben almacenarse con zona horaria (`TIMESTAMPTZ` en UTC) y serializarse en ISO 8601 UTC (`YYYY-MM-DDTHH:mm:ssZ`).

---

## T-02 · Cargador idempotente del CSV y seed de usuarios iniciales

**Historias asociadas:** `HU-01`  
**Prioridad:** Obligatoria

### Alcance
- Implementar un comando CLI ejecutable e idempotente (ej. `pnpm --dir backend seed`) que acepte la ruta del CSV por variable de entorno (`CSV_PATH`) o argumento CLI, con `../data/productos.csv` por defecto.
- Parsear el archivo con un parser compatible con RFC 4180 (ej. `csv-parse`) para manejar correctamente comas dentro de comillas y comillas escapadas.
- Implementar capa de normalización y validación fila por fila:
  - **Normalizaciones seguras:** `trim()` en todos los campos (corrige `Id 107` con espacios), normalización a mayúsculas de `CategoryCode` y `SubCategoryCode` (corrige `Id 108` `lac`/`lac-yog`).
  - **Validaciones estrictas (rechazo con motivo explícito):**
    - Conteo exacto de columnas (`Id 118` tiene 10 columnas por coma sin comillas).
    - Campos obligatorios no vacíos: `UpcDescription` (`Id 111`), `UpcCode`, `CategoryCode` (`Id 113`), `SubCategoryCode` (`Id 114`).
    - Formato de `UpcCode`: exactamente 12 dígitos numéricos (rechaza `Id 103` de 11 dígitos, `Id 104` `4.24E+11`, `Id 105` `32871O122691`) y validación de dígito verificador UPC-A (detecta `Id 106` `600133890832` — documentar si se rechaza o se marca con advertencia).
    - Unicidad de `UpcCode` dentro del propio CSV y frente a la BD (rechaza/omite `Id 101` duplicado de `Id 9` y la fila repetida `Id 2`).
    - Consistencia jerárquica `SubCategoryCode` ↔ `CategoryCode` (rechaza `Id 112` donde `BEB` se cruza con `LAC-LEC`).
    - Fechas válidas en UTC ISO 8601 (rechaza `Id 115` `2026-02-30` e `Id 116` `15/03/2026 10:00`) y coherencia temporal `UpdatedDate >= DateAdded` (rechaza `Id 117`).
- Insertar Categorías, SubCategorías y Productos de forma idempotente (sin duplicar registros en ejecuciones repetidas).
- Crear de forma idempotente los usuarios iniciales `admin@prueba.local` (`Admin123!`, rol `admin`) y `manager@prueba.local` (`Manager123!`, rol `manager`) almacenando contraseñas hasheadas con `bcrypt`.
- Imprimir un resumen claro al finalizar: total de filas leídas, categorías/subcategorías/productos insertados vs omitidos, y listado detallado de filas rechazadas con número de línea y motivo.

### Criterios de aceptación
- Ejecutar el comando una primera vez carga los registros válidos, crea ambos usuarios y muestra el resumen completo (categorías, subcategorías, productos y rechazos).
- Ejecutar el comando una segunda o tercera vez no duplica categorías, subcategorías, productos ni usuarios.
- Las contraseñas en la tabla `users` están hasheadas con `bcrypt` (nunca en texto plano).
- Las filas con comillas válidas (`Id 109`, `Id 110`), cero a la izquierda (`Id 102`), espacios (`Id 107`) y minúsculas (`Id 108`) se cargan correctamente tras normalizarse; las filas corruptas se rechazan sin abortar toda la carga y se reportan con claridad.

### Información a tener en cuenta
- **Desvíos documentados frente al PDF:**
  - Se ejecuta como script CLI y no como `POST /load` público sin autenticación para evitar exposición de cargas masivas sin autorización.
  - Aunque el PDF dice *"cargar todas las filas tal como vienen"*, el CSV contiene 20 anomalías intencionales que violan las propias reglas de negocio del PDF (UPC único, pertenencia Categoría-SubCategoría, fechas ISO 8601, campos obligatorios). La estrategia correcta es: normalizar lo recuperable, rechazar lo corrupto y entregar un reporte auditable por línea.
  - Verificar política elegida para `Id 106` (UPC-A check digit) y `Id 50` (segundo `Id 50` con UPC válido distinto `641395376723`: al no depender del `Id` del CSV como PK, este registro sí es válido si su UPC y demás campos lo son).

---

## T-03 · Autenticación JWT segura y control de roles (RBAC)

**Historias asociadas:** `HU-03`, `HU-04`  
**Prioridad:** Obligatoria

### Alcance
- Implementar el módulo `auth` en NestJS con `@nestjs/jwt` y `bcrypt`:
  - `POST /auth/login`: recibe `{ username, password }` en el body JSON, valida contra `users` (comparando hash con `bcrypt`) y retorna `{ accessToken, user: { email, role } }`.
  - `GET /auth/me`: protegido con JWT, devuelve los datos del usuario autenticado (`sub`, `email`, `role`).
- Firmar tokens con `HMAC-SHA256` (`HS256`) usando exclusivamente `JWT_SECRET` del entorno del servidor y expiración `JWT_EXPIRES_IN` (ej. `1h`).
- Implementar `JwtAuthGuard` que extraiga el token del header `Authorization: Bearer <token>` (y opcionalmente de cookie si aplica) y rechace con `401 Unauthorized` cuando falte, esté expirado o sea inválido.
- Implementar decorador `@Roles(...)` y `RolesGuard` que devuelva `403 Forbidden` cuando el usuario autenticado no tenga permiso para la operación.
- Configurar **rate limiting** con `@nestjs/throttler`: `ThrottlerGuard` global (`100 req/min` por IP) y límite estricto en `POST /auth/login` (`10 intentos/min` por IP) para mitigar ataques de fuerza bruta.

### Criterios de aceptación
- `POST /auth/login` con credenciales válidas (`admin@prueba.local` o `manager@prueba.local`) retorna `200` con un JWT `HS256` que incluye `sub`, `email`, `role` y `exp`.
- `POST /auth/login` con usuario inexistente o contraseña incorrecta retorna `401` con el mismo mensaje genérico (`Credenciales inválidas`).
- Cualquier endpoint protegido sin token o con token inválido/expirado retorna `401`.
- Un usuario con rol `manager` que intente llamar un endpoint restringido a `admin` recibe `403`.
- La API ignora por completo cualquier header `X-Jwt-Secret` que envíe un cliente.
- Superar el límite de intentos en `POST /auth/login` (o en endpoints generales) responde `429 Too Many Requests`.

### Información a tener en cuenta
- **Desvíos documentados frente al PDF:**
  - `POST /auth/login` con body JSON en lugar de `GET /auth/login?username=...&password=...`.
  - `JWT_SECRET` solo en el servidor (nunca desde el frontend ni en `X-Jwt-Secret`).
  - Token con expiración (`JWT_EXPIRES_IN`) en lugar de token sin caducidad.
  - Sin enumeración de usuarios en errores de login.
  - Token siempre por header `Authorization: Bearer`, nunca dentro del body JSON de productos.

---

## T-04 · API REST de Productos, Categorías y SubCategorías

**Historias asociadas:** `HU-02`, `HU-04`, `HU-E3`  
**Prioridad:** Obligatoria (+ soporte backend para extra `HU-E3`)

### Alcance
- **Módulo `categories` (solo lectura, roles `admin` y `manager`):**
  - `GET /categories`: lista todas las categorías ordenadas por código.
  - `GET /categories/:categoryCode/subcategories`: lista las subcategorías pertenecientes a una categoría (`404` si la categoría no existe).
- **Módulo `products`:**
  - `GET /products` (`admin`, `manager`): lista productos con soporte de paginación (`page`, `limit`), búsqueda (`search` por descripción o `upcCode`) y filtros (`categoryCode`, `subCategoryCode`), devolviendo `{ data, meta: { total, page, limit, totalPages } }`.
  - `GET /products/:id` (`admin`, `manager`): devuelve detalle completo del producto incluyendo `categoryCode`, `subCategoryCode` y auditoría; `404` si no existe.
  - `POST /products` (`admin`): crea un producto validando DTO, unicidad de `upcCode` (`409 Conflict`) y pertenencia de `subCategoryCode` a `categoryCode` (`400 Bad Request`).
  - `PATCH /products/:id` y `PUT /products/:id` (`admin`): actualiza un producto manteniendo todas las validaciones de obligatoriedad, unicidad de `upcCode` (excluyendo el propio producto) y consistencia de categoría/subcategoría; `404` si no existe.
  - `DELETE /products/:id` (`admin`): elimina un producto existente (`200`/`204`); `404` si no existe.
- **Auditoría controlada por el backend:**
  - En `POST`: `dateAdded` y `updatedDate` se fijan a `new Date()` UTC; `addedBy` y `modifiedBy` se toman del usuario autenticado (`req.user.email`).
  - En `PATCH`/`PUT`: se preservan `dateAdded` y `addedBy` originales; `updatedDate` se actualiza a `new Date()` UTC y `modifiedBy` al usuario autenticado.
- Todas las respuestas devuelven fechas en formato UTC ISO 8601 (`YYYY-MM-DDTHH:mm:ssZ`) y el campo `upcDescription`.

### Criterios de aceptación
- `admin` puede ejecutar `GET`, `POST`, `PATCH`/`PUT` y `DELETE` sobre `/products`.
- `manager` puede ejecutar `GET /products`, `GET /products/:id`, `GET /categories` y `GET /categories/:categoryCode/subcategories`, y recibe `403` en `POST`, `PATCH`/`PUT` y `DELETE`.
- Crear o editar sin `upcCode`, `categoryCode` o `subCategoryCode` retorna `400` indicando los campos faltantes.
- Crear o editar con un `upcCode` ya existente en otro producto retorna `409` con mensaje claro.
- Crear o editar con una `subCategoryCode` que no pertenece a `categoryCode` retorna `400`.
- Consultar, editar o eliminar un `id` inexistente retorna `404`.
- Cualquier intento de enviar `dateAdded`, `addedBy`, `updatedDate` o `modifiedBy` desde el cliente es rechazado o ignorado a favor de los valores generados por el servidor.

### Información a tener en cuenta
- **Desvíos documentados frente al PDF:**
  - Eliminación mediante `DELETE /products/:id` en lugar de `GET /products/:id/delete`.
  - Validación de `upcCode` único en BD + API (`409`) en lugar de descargar todo el catálogo al frontend.
  - Paginación y filtros en `GET /products` en lugar de retornar sin límite toda la tabla.
  - Auditoría calculada en el backend en lugar de confiar en valores enviados desde el formulario.
- Todos los endpoints de `products` y `categories` heredan automáticamente el rate limiting global (`ThrottlerGuard`, `100 req/min` por IP) configurado en `AppModule` en T-03.

---

## T-05 · Base del Frontend, capa BFF con cookie `HttpOnly` y Login/Logout

**Historias asociadas:** `HU-03`, `HU-04`  
**Prioridad:** Obligatoria

### Alcance
- Implementar capa **BFF (Backend-for-Frontend)** mediante Route Handlers de Next.js (`src/app/api/`):
  - `POST /api/auth/login`: reenvía credenciales a `POST ${API_URL}/auth/login`, guarda el `accessToken` en una cookie `HttpOnly`, `SameSite=Lax`, `Path=/` (y `Secure` en producción) y devuelve al cliente solo `{ user: { email, role } }` sin exponer el token al JavaScript del navegador.
  - `POST /api/auth/logout`: elimina la cookie de sesión.
  - `GET /api/auth/me`: lee la cookie y valida la sesión contra `GET ${API_URL}/auth/me`.
  - Proxy autenticado `/api/proxy/[...path]`: lee la cookie `HttpOnly` en el servidor de Next.js, adjunta `Authorization: Bearer <token>` hacia la API NestJS y reenvía la respuesta y códigos HTTP (`400`, `401`, `403`, `404`, `409`).
- Implementar protección de rutas (redirección a `/login` si no hay sesión activa o si el token expiró y devuelve `401`).
- Construir pantalla `/login` limpia, accesible y responsiva con formulario de email y contraseña, estado de carga y mensajes de error claros.
- Construir layout autenticado con cabecera mostrando el usuario actual, insignia visual de rol (`admin` o `manager`) y botón **Cerrar sesión**.

### Criterios de aceptación
- Al iniciar sesión con `admin@prueba.local` o `manager@prueba.local`, se crea la cookie `HttpOnly` y se redirige al catálogo (`/products`).
- La sesión se mantiene tras recargar la página (`F5`) sin guardar el JWT en `localStorage` ni exponer `JWT_SECRET` al navegador.
- Con credenciales inválidas se muestra un error claro sin recargar la página.
- Al hacer clic en **Cerrar sesión**, se borra la cookie y el usuario vuelve a `/login`; intentar volver a `/products` redirige nuevamente a `/login`.
- El frontend nunca envía `X-Jwt-Secret` ni el campo `token` en el body de peticiones.

### Información a tener en cuenta
- **Desvío documentado frente al PDF:** Se reemplaza `localStorage` por cookie `HttpOnly` administrada por Route Handlers de Next.js para mitigar el robo de tokens ante XSS, manteniendo exactamente la experiencia esperada (persistencia entre recargas y logout inmediato).
- Usar `API_URL` (server-side, ej. `http://localhost:3000` o `http://api:3000` dentro de Docker) para que el BFF funcione tanto en desarrollo local como dentro de Docker Compose.

---

## T-06 · Pantallas de Catálogo, Detalle, CRUD de Productos y selector dependiente

**Historias asociadas:** `HU-02`, `HU-04`, `HU-E3`  
**Prioridad:** Obligatoria + Extra (`HU-E3`)

### Alcance
- **Pantalla principal `/products`:**
  - Tabla con columnas: `UpcDescription`, `UpcCode`, `Categoría`, `SubCategoría`, `Fecha de alta` y `Fecha de modificación` (mostradas en formato claro basado en UTC ISO 8601).
  - Buscador por descripción/UPC, filtros por categoría/subcategoría y controles de paginación.
  - Estados vacíos, de carga y de error bien resueltos.
- **Vista de detalle del producto:**
  - Modal o vista `/products/[id]` mostrando toda la información del producto (incluyendo `AddedBy`, `ModifiedBy`, `DateAdded` y `UpdatedDate`), y mensaje claro si el ID no existe (`404`).
- **Formulario de creación y edición (solo rol `admin`):**
  - Campos: `UpcDescription`, `UpcCode` (12 dígitos), `CategoryCode` y `SubCategoryCode`.
  - **Selección dependiente Categoría → SubCategoría (`HU-E3`):** al seleccionar o cambiar una categoría, consulta `GET /categories/:categoryCode/subcategories`, actualiza la lista de subcategorías y limpia la subcategoría seleccionada previamente.
  - Validación en cliente de campos obligatorios y formato de UPC, más despliegue claro de errores devueltos por la API (`400`, `409` UPC duplicado, `403`).
  - Confirmación visual (toast/alerta) y refresco automático del listado al guardar.
- **Eliminación (solo rol `admin`):**
  - Diálogo de confirmación antes de llamar a `DELETE /products/:id`; al confirmar, desaparece del listado y se muestra confirmación.
- **Experiencia diferenciada para rol `manager` (`HU-04`):**
  - Puede ver listado, buscar, filtrar y abrir detalle de cualquier producto.
  - No ve botones ni acciones de **Nuevo producto**, **Editar** ni **Eliminar** (y si intenta acceder por URL a crear/editar, se bloquea con mensaje informativo).

### Criterios de aceptación
- `admin` puede listar, ver detalle, crear, editar y eliminar productos con confirmación y actualización inmediata de la tabla.
- `manager` puede listar y ver detalle, pero no visualiza opciones de creación, edición ni eliminación.
- Al cambiar la Categoría en el formulario, las SubCategorías se recargan dinámicamente y la selección previa se limpia (`HU-E3`).
- Si se intenta crear un producto sin campos obligatorios o con un `upcCode` duplicado, no se guarda y se muestra un mensaje claro sin perder lo escrito en el formulario.
- El formulario nunca envía `dateAdded`, `addedBy`, `updatedDate` ni `modifiedBy`.

### Información a tener en cuenta
- No hacer una petición `GET /products` completa desde el formulario para verificar UPC duplicado; apoyarse en la respuesta `409 Conflict` del backend.
- Mantener la UI limpia, legible y usable en escritorio y móvil con Tailwind CSS.

---

## T-07 · Extra HU-E1: Pruebas unitarias automatizadas con Jest

**Historias asociadas:** `HU-E1`  
**Prioridad:** Extra

### Alcance
- Escribir pruebas unitarias completas con **Jest** en `backend/` (sin depender de una base de datos viva, usando mocks tipados de repositorios/servicios):
  - **Productos (`products.service.spec.ts`):**
    - Creación exitosa asignando auditoría en UTC y usuario autenticado.
    - Rechazo por campos obligatorios / validación DTO.
    - Rechazo (`409 Conflict`) ante `upcCode` duplicado al crear y al editar.
    - Rechazo (`400 Bad Request`) cuando `subCategoryCode` no pertenece a `categoryCode`.
    - Manejo de `404 Not Found` al consultar, editar o eliminar un ID inexistente.
  - **Autenticación y roles (`auth.service.spec.ts`, `roles.guard.spec.ts`):**
    - Login exitoso con contraseña hasheada (`bcrypt`) y emisión de JWT con `role` y expiración.
    - Login fallido con usuario inexistente y con contraseña incorrecta devolviendo el mismo `401` genérico.
    - `RolesGuard` permitiendo `admin` en mutaciones y devolviendo `403` para `manager`.
  - **Validador / cargador CSV (`csv-loader.spec.ts`):**
    - Conservación de cero inicial (`010433218194`), `trim` de espacios, normalización de mayúsculas y manejo de comillas/comas RFC 4180.
    - Rechazo de filas con 11 dígitos, notación científica, letra `O`, fechas inválidas, `updatedDate < dateAdded` e inconsistencia categoría/subcategoría.

### Criterios de aceptación
- Todas las pruebas se ejecutan con un solo comando documentado (`pnpm --dir backend test`) y pasan al 100%.
- Cubren como mínimo campos obligatorios, UPC único, login y permisos por rol, además del parseo/validación del CSV.

### Información a tener en cuenta
- El proyecto `backend/` ya fue inicializado con `--type cjs` y `jest.config.ts` funcionando en verde para alinearse exactamente con el requisito de Jest en `HU-E1`.

---

## T-08 · Extra HU-E2: Monitoreo de salud (`/health`), Dockerización completa y documentación final

**Historias asociadas:** `HU-E2` + Entregables finales  
**Prioridad:** Extra + Cierre de entrega

### Alcance
- **Endpoint `GET /health` en NestJS (público):**
  - Decorado con `@SkipThrottle()` para que los healthchecks periódicos de Docker nunca queden bloqueados por el rate limiting global.
  - Verifica estado del proceso API y ejecuta una consulta ligera (`SELECT 1`) contra PostgreSQL.
  - Devuelve `200 OK` con `{ status: 'ok', database: 'up', timestamp }` si la BD responde, o `503 Service Unavailable` con `{ status: 'error', database: 'down', timestamp }` si falla.
- **Dockerización completa:**
  - Crear `backend/Dockerfile` y `frontend/Dockerfile` (multi-stage con `pnpm`).
  - Extender `docker-compose.yml` conservando el servicio `db` (y `adminer` con perfil `tools`) y agregando `api` (con `healthcheck` consultando `http://localhost:3000/health`) y `frontend` (dependiendo de `api` en estado `healthy`).
  - Mantener compatibilidad tanto para levantar todo el stack (`docker compose up --build`) como solo PostgreSQL (`docker compose up -d db`) para desarrollo local.
- **Documentación final:**
  - Completar `README.md` con: pasos exactos para levantar BD, API y Front (en local y en Docker), comando de migraciones y carga inicial del CSV, comando de pruebas Jest, variables de entorno (referenciando `.env.example` y explicando por qué `.env` no se sube al repo), credenciales de prueba, ejemplo `curl` de login y sección completa de **Supuestos y decisiones**.
  - Actualizar `ia/README.md` con el resumen final de qué se aceptó, modificó y descartó en todas las etapas.

### Criterios de aceptación
- `GET http://localhost:3000/health` responde `200` con estado de API y PostgreSQL cuando la BD está arriba, y `503` si la BD no está accesible.
- En `docker compose ps`, tanto `db` como `api` aparecen con estado `(healthy)`.
- Un evaluador puede clonar el repositorio, copiar `.env.example` a `.env`, levantar todo y ejecutar la carga inicial y pruebas siguiendo únicamente el `README.md`.
- No existe ningún archivo `.env` con secretos trackeado en Git.

### Información a tener en cuenta
- El `healthcheck` de `api` en `docker-compose.yml` debe usar una herramienta disponible en la imagen base (por ejemplo, `node -e "fetch('http://localhost:3000/health').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"`) para evitar depender de `curl`/`wget` en imágenes Alpine.
