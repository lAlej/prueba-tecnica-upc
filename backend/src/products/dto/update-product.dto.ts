import { CreateProductDto } from './create-product.dto';

// Regla de negocio: upcCode, categoryCode y subCategoryCode son obligatorios también al editar
export class UpdateProductDto extends CreateProductDto {}
