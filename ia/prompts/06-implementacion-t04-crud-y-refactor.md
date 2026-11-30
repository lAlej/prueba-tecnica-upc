# Prompt 06 — Implementación de T-04 (API REST de Productos/Categorías y refactor SRP/DRY)

## Prompts del candidato

1. > "haz commit y push de T-03 y sigue con T-04"
2. > "Se esta tomando en cuenta el no repetir codigo y tenerlo todo separado por responsabilidad? Esta bien tener esos interfaces en el archivo o esas funciones ahi en vez de separarlas? Haz un mini refactor para separar regla de negocio del resto de codigo. Tanto en productos como en el resto de los endpoints"

## Resultado obtenido

- Implementación de `CategoriesModule` (solo lectura: `GET /categories`, `GET /categories/:categoryCode/subcategories`) y `ProductsModule` (`GET /products` paginado/filtrado en PostgreSQL, `GET /products/:id`, `POST /products`, `PUT`/`PATCH /products/:id`, `DELETE /products/:id`) con pruebas unitarias en Jest.
- Refactor SRP/DRY aplicado por revisión del candidato en todos los módulos del backend:
  - Extracción de utilidades compartidas: `common/utils/date.util.ts` (`formatUtcIso`) y `common/utils/dto-transforms.util.ts` (`trimString`, `trimUpperString`, `trimLowerString`), eliminando duplicación en DTOs.
  - Separación de contratos de respuesta en `interfaces/` (`auth-responses`, `category-responses`, `product-responses`) y del mapeo Prisma → API en `products/mappers/product.mapper.ts`, dejando los servicios dedicados exclusivamente a reglas de negocio.
