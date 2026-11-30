import { Prisma } from '@prisma/client';
import { formatUtcIso } from '../../common/utils/date.util';
import { ProductResponse } from '../interfaces/product-responses.interface';

export const PRODUCT_INCLUDE = {
  subCategory: {
    select: {
      code: true,
      name: true,
      category: {
        select: {
          code: true,
          name: true,
        },
      },
    },
  },
} satisfies Prisma.ProductInclude;

export type ProductWithRelations = Prisma.ProductGetPayload<{
  include: typeof PRODUCT_INCLUDE;
}>;

export function toProductResponse(
  product: ProductWithRelations,
): ProductResponse {
  return {
    id: product.id,
    upcCode: product.upcCode,
    upcDescription: product.upcDescription,
    categoryCode: product.subCategory.category.code,
    categoryName: product.subCategory.category.name,
    subCategoryCode: product.subCategory.code,
    subCategoryName: product.subCategory.name,
    dateAdded: formatUtcIso(product.dateAdded),
    updatedDate: formatUtcIso(product.updatedDate),
    addedBy: product.addedBy,
    modifiedBy: product.modifiedBy,
  };
}
