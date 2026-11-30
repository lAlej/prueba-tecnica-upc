# Plan 01 — Auditoría de hallazgos, decisiones de ingeniería y estructura inicial

## 1. Antipatrones y vulnerabilidades detectadas en la especificación

Al revisar el enunciado se detectaron requisitos que violan buenas prácticas de seguridad (OWASP), estándares HTTP/REST, integridad de datos y rendimiento. Se decidió corregirlos y documentar cada decisión:

| # | Requisito en el PDF | Riesgo / Problema | Decisión adoptada |
|---|---|---|---|
| 1 | `GET /auth/login?username=...&password=...` | Expone credenciales en URLs, logs de proxies/servidores e historial del navegador. | Usar `POST /auth/login` enviando credenciales en el body JSON. |
| 2 | Header `X-Jwt-Secret` enviado desde el Front (`NEXT_PUBLIC_JWT_SECRET`) | Vulnerabilidad crítica: expone el secreto en el cliente y permite que cualquiera forje tokens `admin` con un secreto arbitrario. | Mantener `JWT_SECRET` exclusivamente en el backend (`.env` del servidor). |
| 3 | Token JWT sin expiración | Un token comprometido da acceso indefinido (además `.env.example` define `JWT_EXPIRES_IN=1h`). | Configurar expiración del JWT mediante `JWT_EXPIRES_IN` (ej. `1h`). |
| 4 | Contraseñas legibles en texto plano en la BD | Violación grave de seguridad; cualquier brecha de BD compromete todas las cuentas. | Almacenar contraseñas hasheadas con `bcrypt` (salt aleatorio). |
| 5 | Mensaje de login diferenciando usuario inexistente vs contraseña incorrecta | Permite enumeración de cuentas válidas. | Devolver `401 Unauthorized` con mensaje genérico (`Credenciales inválidas`). |
| 6 | Token en `localStorage` | Expuesto a robo ante vulnerabilidades XSS. | Usar almacenamiento seguro mediante cookies `HttpOnly` (o capa BFF en Next.js) evitando exposición directa del token en JS del cliente. |
| 7 | Token enviado en el `body` (`campo token`) para crear/editar/eliminar | Mezcla concerns de autenticación con el payload de dominio y rompe el estándar HTTP. | Enviar siempre el JWT por header `Authorization: Bearer <token>` (o cookie `HttpOnly`). |
| 8 | CORS abierto a cualquier origen (`*`) | Expone la API a orígenes no autorizados. | Restringir CORS a los orígenes definidos en `CORS_ORIGIN` (ej. `http://localhost:3001`). |
| 9 | Incluir `.env` en el repositorio público | Filtra credenciales y secretos en historial público de Git. | Versionar únicamente `.env.example` e ignorar `.env` en `.gitignore`. |
| 10 | `GET /products/:id/delete` para eliminar | `GET` debe ser seguro y sin efectos secundarios; vulnerable a CSRF y prefetching. | Usar `DELETE /products/:id`. |
| 11 | Guardar `UpcCode` como campo numérico | Pierde ceros a la izquierda (ej. `010433218194` en la fila 24 del CSV) y provoca colisión con `10433218194` (fila 32). | Almacenar `upc_code` como `VARCHAR(12)` con restricción `UNIQUE` e índice B-tree. |
| 12 | Validar `upcCode` duplicado trayendo todos los productos al Front | No escala y sufre condiciones de carrera (race conditions). | Validar unicidad en PostgreSQL (`UNIQUE`) y en el servicio de NestJS devolviendo `409 Conflict`. |
| 13 | Enviar `DateAdded`, `AddedBy`, `UpdatedDate` y `ModifiedBy` desde el Front | Permite suplantación de usuario y falsificación de fechas de auditoría. | Generar fechas UTC ISO 8601 y tomar `addedBy`/`modifiedBy` desde el usuario autenticado en el JWT en el backend. |
| 14 | Retornar el mensaje técnico completo de errores inesperados al cliente | Filtra detalles internos (esquema SQL, stack traces, rutas). | Registrar el detalle completo solo en logs del servidor con un `requestId` y retornar un error `500` genérico al cliente. |
| 15 | `POST /load` sin autenticación | Permite disparar cargas masivas sin autorización (riesgo de DoS/abuso). | Implementar la carga inicial como comando CLI idempotente (`pnpm --filter backend seed` / script en `backend`). |
| 16 | Listado sin paginación ("todos los productos") | Degrada rendimiento de BD, red y DOM al crecer el catálogo. | Implementar paginación y filtros en `GET /products` con soporte limpio en el Front. |

## 2. Anomalías detectadas en `data/productos.csv`

El archivo contiene **120 filas de datos** (100 registros limpios `Id` 1–100 y 20 filas problemáticas):

1. **Línea 11 (`Id 101`):** `UpcCode` duplicado (`731135748917`, ya presente en `Id 9`).
2. **Línea 17 (`Id 2`):** Fila completamente duplicada de la línea 3.
3. **Línea 24 (`Id 102`):** `UpcCode` con cero a la izquierda (`010433218194`). **Válido** si se almacena como texto.
4. **Línea 32 (`Id 103`):** `UpcCode` con solo 11 dígitos (`10433218194`).
5. **Línea 39 (`Id 104`):** `UpcCode` corrupto en notación científica (`4.24E+11`).
6. **Línea 45 (`Id 105`):** `UpcCode` con letra `O` en vez de cero (`32871O122691`).
7. **Línea 49 (`Id 106`):** `UpcCode` de 12 dígitos (`600133890832`) con dígito verificador UPC-A inválido.
8. **Línea 54 (`Id 107`):** `UpcCode` con espacios al inicio y final (` 863794026546 `) — normalizable con `trim()`.
9. **Línea 62 (`Id 108`):** `CategoryCode` y `SubCategoryCode` en minúsculas (`lac`, `lac-yog`) — normalizable a mayúsculas.
10. **Línea 67 (`Id 109`):** Coma interna en descripción entre comillas (`"Galletas de Avena, Pasas y Miel 300g"`) — requiere parser CSV RFC 4180.
11. **Línea 72 (`Id 110`):** Comillas dobles escapadas (`"Agua ""Premium"" Alcalina 600ml"`) — requiere parser CSV RFC 4180.
12. **Línea 76 (`Id 111`):** `UpcDescription` vacío.
13. **Línea 81 (`Id 112`):** Inconsistencia jerárquica (`CategoryCode = BEB` con `SubCategoryCode = LAC-LEC`).
14. **Línea 86 (`Id 113`):** `CategoryCode` vacío (`LIM-PAP` presente).
15. **Línea 91 (`Id 114`):** `SubCategoryCode` vacío (`SNK` presente).
16. **Línea 96 (`Id 50`):** `Id` de origen duplicado (ya existe otro producto con `Id 50` en línea 59, pero diferente `UpcCode` `641395376723`) — valida que la PK no debe depender del `Id` del CSV.
17. **Línea 101 (`Id 115`):** Fecha inválida (`2026-02-30T10:00:00Z`).
18. **Línea 106 (`Id 116`):** Formato de fecha no ISO 8601 (`15/03/2026 10:00`).
19. **Línea 111 (`Id 117`):** `UpdatedDate` (`2026-01-05`) anterior a `DateAdded` (`2026-06-20`).
20. **Línea 116 (`Id 118`):** Coma sin comillas en la descripción (`Cereal Maíz Azucarado 500g, Pack 2`) que produce 10 columnas en vez de 9.

## 3. Estructura del repositorio

Repositorio único con proyectos separados para backend y frontend:
- `backend/`: NestJS + TypeScript (`pnpm`)
- `frontend/`: Next.js (App Router) + TypeScript + Tailwind CSS (`pnpm`)
- `data/`: `productos.csv` original (ruta configurable vía variable de entorno / argumento CLI)
- `ia/`: Documentación obligatoria del uso de IA
- `docker-compose.yml`: PostgreSQL 16 (+ Adminer opcional; se extenderá con servicios y healthcheck `/health` para HU-E2)
