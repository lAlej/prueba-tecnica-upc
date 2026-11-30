# Prompt 01 — Lectura del enunciado y análisis inicial

## Prompts del candidato

1. > "Lee el pdf de esta carpeta, es una prueba tecnica"
2. > "Crea una carpeta dentro de esta que se llame prueba-tecnica-upc y crea la estrucutra inicial del proyecto con las carpetas y archivos correspondientes, incluyendo el productos.csv. Ya esta instalado nest cli. Usa pnpm"

## Resultado obtenido

- Lectura completa de `PruebaTecnica_Productos_UPC.pdf`, `README.md`, `docker-compose.yml`, `.env.example` y `data/productos.csv`.
- Identificación de 16 antipatrones / vulnerabilidades en la especificación y 20 filas anómalas dentro de `data/productos.csv`.
- Definición de estructura de repositorio único (`backend/`, `frontend/`, `data/`, `ia/`) con `pnpm` y decisión fundamentada de mantener `data/productos.csv` con ruta configurable para facilitar la ejecución por parte del evaluador sin hardcodear la fuente.
