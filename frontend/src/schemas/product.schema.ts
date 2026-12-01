import { z } from 'zod';

export const productSchema = z.object({
  upcCode: z
    .string()
    .trim()
    .min(1, 'El código UPC es obligatorio.')
    .regex(
      /^\d{12}$/,
      'El código UPC debe tener exactamente 12 dígitos numéricos.',
    ),
  upcDescription: z
    .string()
    .trim()
    .min(1, 'La descripción del producto es obligatoria.')
    .max(255, 'La descripción no puede superar los 255 caracteres.'),
  categoryCode: z
    .string()
    .trim()
    .min(1, 'Debes seleccionar una categoría.'),
  subCategoryCode: z
    .string()
    .trim()
    .min(1, 'Debes seleccionar una subcategoría.'),
});

export type ProductFormValues = z.infer<typeof productSchema>;
