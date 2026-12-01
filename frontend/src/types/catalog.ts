export interface Category {
  id: number;
  code: string;
  name: string;
}

export interface SubCategory {
  id: number;
  code: string;
  name: string;
  categoryCode: string;
}

export interface Product {
  id: number;
  upcCode: string;
  upcDescription: string;
  categoryCode: string;
  categoryName: string;
  subCategoryCode: string;
  subCategoryName: string;
  dateAdded: string;
  updatedDate: string;
  addedBy: string;
  modifiedBy: string;
}

export interface PaginatedProducts {
  data: Product[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export interface ProductQueryParams {
  page: number;
  limit: number;
  search?: string;
  categoryCode?: string;
  subCategoryCode?: string;
}

export interface ProductPayload {
  upcCode: string;
  upcDescription: string;
  categoryCode: string;
  subCategoryCode: string;
}

export interface DeleteProductResponse {
  deleted: true;
  id: number;
}
