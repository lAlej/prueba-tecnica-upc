export interface CategoryResponse {
  id: number;
  code: string;
  name: string;
}

export interface SubCategoryResponse {
  id: number;
  code: string;
  name: string;
  categoryCode: string;
}
