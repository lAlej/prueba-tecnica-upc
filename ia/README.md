# Uso de Inteligencia Artificial en la Prueba Técnica

Este directorio documenta de forma transparente cómo se utilizó la IA durante el desarrollo del proyecto, qué herramientas se emplearon, qué propuestas se aceptaron, cuáles se modificaron y qué requisitos problemáticos del enunciado se decidieron corregir con criterio de ingeniería.

## Herramientas utilizadas

- **Antigravity (Google DeepMind / Gemini):** Asistente agéntico utilizado para análisis de requerimientos, auditoría de seguridad sobre la especificación, inspección del CSV de entrada, planificación de arquitectura, generación asistida de código, pruebas y documentación.

## Flujo de trabajo con IA

1. **Lectura y auditoría crítica del enunciado y datos (`prompts/01-analisis-inicial.md`):** Antes de escribir código se revisaron todas las historias de usuario, el esquema de autenticación, los endpoints propuestos y las 120 filas de `data/productos.csv`.
2. **Detección de antipatrones y definición de decisiones (`planes/01-hallazgos-y-arquitectura.md`):** Se identificaron vulnerabilidades de seguridad y antipatrones de diseño incluidos en la especificación (por ejemplo, `GET /auth/login` con credenciales en query string, `X-Jwt-Secret` desde el frontend, contraseñas en texto plano, `GET` para eliminar, `UpcCode` como numérico, `.env` versionado en git, etc.) y se acordó corregirlos aplicando estándares de la industria.
3. **Implementación incremental:** Trabajo por etapas con revisión humana y commits atómicos siguiendo Conventional Commits.

## Estructura de esta carpeta

- `prompts/`: Prompts clave utilizados en cada etapa.
- `planes/`: Análisis de hallazgos, decisiones técnicas y plan de arquitectura.

## Registro de revisión (aceptado / modificado / descartado)

| Etapa | Qué se aceptó | Qué se modificó | Qué se descartó y por qué |
|---|---|---|---|
| Análisis y estructura inicial | Estructura en un solo repositorio con `backend/` (NestJS), `frontend/` (Next.js), `data/`, `ia/` y `pnpm` como gestor de paquetes. Se conserva `data/productos.csv` en el repo con ruta configurable para facilitar la evaluación. | Se definió `.env.example` completo sin incluir `.env` en git, y sin variables `NEXT_PUBLIC_JWT_SECRET`. | Se descartó implementar los antipatrones literales de la especificación (login por `GET`, secreto JWT desde el front, contraseñas en texto plano, `GET` destructivo, `UpcCode` numérico, etc.) por constituir vulnerabilidades críticas y bugs de integridad de datos. |
