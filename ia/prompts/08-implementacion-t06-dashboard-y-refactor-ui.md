# Prompt 08 — Implementación de T-06 (Dashboard con Sidebar, ProductModal unificado y refactor UI)

## Prompts del candidato

1. > "Perfecto, commit y push y continua con T-06"
2. > "1. No veo necesario tener el modal de detalles y tambien la vista de detalles. Dejemos solo el modal. 2. Haz que el dashboard se vea mas dashboard. Sidebar con las opciones a navegar (Productos) y a su lado la tabla de productos. 3. Que haya solo un modal para ver y editar. Si no tiene permisos para editar que no pueda. 4. Por que se necesita los 4 useState si usamos zod? 5. Se podria componetizar para no estar repitiendo tanto codigo en los componentes"

## Resultado obtenido

- Diseño de Dashboard con `DashboardShell` (sidebar fija con navegación **Productos**, tarjeta de usuario/rol y botón de cierre de sesión, más drawer responsivo en móvil).
- Eliminación de la vista duplicada `/products/[id]` y consolidación de ver/crear/editar en un único `ProductModal` con control de solo lectura para rol `manager` y transición directa `ver -> editar` para `admin`.
- Integración de `react-hook-form` + `@hookform/resolvers/zod` en `LoginForm` y `ProductModal`, eliminando múltiples `useState` manuales por campo y conectando los esquemas Zod directamente a los formularios.
- Componetización reutilizable en `src/components/ui/` (`Modal`, `Button`, `FormField`, `Alert`) y extracción de `CatalogFilters` y `Pagination`.
