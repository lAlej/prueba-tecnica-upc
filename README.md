# Catálogo de Productos UPC

Aplicación full-stack construida con **NestJS**, **Next.js** y **PostgreSQL** para cargar, consultar y administrar un catálogo de productos identificados por código UPC, con autenticación JWT y control de acceso basado en roles (`admin` y `manager`).

## Estructura del proyecto

```text
prueba-tecnica-upc/
├── backend/              # API REST en NestJS (puerto 3000)
├── frontend/             # Aplicación web en Next.js (puerto 3001)
├── data/
│   └── productos.csv     # Archivo CSV de entrada para la carga inicial
├── ia/                   # Documentación del uso de IA (prompts, planes y decisiones)
├── docker-compose.yml    # PostgreSQL 16 (+ Adminer opcional)
├── .env.example          # Plantilla de variables de entorno
└── README.md
```

## Requisitos previos

- Node.js 20+ y `pnpm`
- Docker Desktop (o Docker Engine + Compose v2)

## Configuración inicial

1. Copiar las variables de entorno de ejemplo:
   ```bash
   cp .env.example .env
   ```
2. Levantar PostgreSQL:
   ```bash
   docker compose up -d
   docker compose ps
   ```

> La guía completa de migraciones, carga inicial del CSV, ejecución de API/Frontend, pruebas y credenciales se irá completando a medida que avancen los módulos.

## Supuestos y decisiones técnicas

Durante el análisis de la especificación y de `data/productos.csv` se identificaron malas prácticas de seguridad, diseño de API y datos sucios que se corrigieron de forma intencional y fundamentada. El detalle completo de hallazgos y decisiones se documenta en [`ia/planes/01-hallazgos-y-arquitectura.md`](./ia/planes/01-hallazgos-y-arquitectura.md) y se resumirá en esta sección al completar la implementación.
