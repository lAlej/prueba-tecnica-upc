# Prompt 04 — Implementación de T-02 (Cargador CSV idempotente y seed de usuarios)

## Prompts del candidato

1. > "Continua con T-02. Para ese tipo de casos, como la fila Id 106, que se cargue con advertencia"
2. > "Para que sirve calculateUpcACheckDigit y por que solo hasta 11? Por que se necesita parseStrictIsoUtcDate? Por que se necesita esta validacion trimmedCategoryCode !== '' && trimmedCategoryCode !== categoryCode?"
3. > "Y por que es necesario hacer el catalog-names? Que pasa si el dia de mañana necesito agregar mas? Ese parseo deberia de hacerse en el front?"

## Resultado obtenido

- Implementación del parser RFC 4180 y validador (`backend/src/seed/csv-validator.ts`), cargador idempotente + seed de usuarios con `bcryptjs` (`seed.service.ts`, `seed.ts`) y pruebas unitarias (`csv-validator.spec.ts`).
- Política validada con el candidato: las filas con defectos blandos o normalizables (`Id 106` dígito verificador UPC-A, `Id 107` espacios, `Id 108` minúsculas, `Id 50` ID de origen duplicado con UPC único) se cargan con advertencia auditable; solo se rechazan las 13 filas corruptas o duplicadas por UPC.
- Decisión arquitectónica revisada: mantener `catalog-names.ts` en el seed con fallback automático al `code` para almacenar nombres legibles en PostgreSQL como única fuente de verdad (en lugar de acoplar un diccionario de negocio en el frontend).
