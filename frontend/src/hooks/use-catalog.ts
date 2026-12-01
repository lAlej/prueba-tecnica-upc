'use client';

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { clientApiFetch } from '@/lib/client-api';
import type {
  Category,
  DeleteProductResponse,
  PaginatedProducts,
  Product,
  ProductPayload,
  ProductQueryParams,
  SubCategory,
} from '@/types/catalog';

export const catalogKeys = {
  categories: ['categories'] as const,
  subCategories: (categoryCode: string) =>
    ['categories', categoryCode, 'subcategories'] as const,
  productsRoot: ['products'] as const,
  productsList: (params: ProductQueryParams) =>
    ['products', 'list', params] as const,
  productDetail: (id: number) => ['products', 'detail', id] as const,
};

function buildProductsQueryString(params: ProductQueryParams): string {
  const sp = new URLSearchParams();
  sp.set('page', String(params.page));
  sp.set('limit', String(params.limit));
  if (params.search?.trim()) {
    sp.set('search', params.search.trim());
  }
  if (params.categoryCode) {
    sp.set('categoryCode', params.categoryCode);
  }
  if (params.subCategoryCode) {
    sp.set('subCategoryCode', params.subCategoryCode);
  }
  return sp.toString();
}

export function useCategoriesQuery() {
  return useQuery({
    queryKey: catalogKeys.categories,
    queryFn: () => clientApiFetch<Category[]>('/api/proxy/categories'),
    staleTime: 5 * 60_000,
  });
}

export function useSubCategoriesQuery(categoryCode: string) {
  return useQuery({
    queryKey: catalogKeys.subCategories(categoryCode),
    queryFn: () =>
      clientApiFetch<SubCategory[]>(
        `/api/proxy/categories/${encodeURIComponent(categoryCode)}/subcategories`,
      ),
    enabled: Boolean(categoryCode),
    staleTime: 5 * 60_000,
  });
}

export function useProductsQuery(params: ProductQueryParams) {
  return useQuery({
    queryKey: catalogKeys.productsList(params),
    queryFn: () =>
      clientApiFetch<PaginatedProducts>(
        `/api/proxy/products?${buildProductsQueryString(params)}`,
      ),
    placeholderData: keepPreviousData,
  });
}

export function useProductDetailQuery(id: number | null) {
  return useQuery({
    queryKey: catalogKeys.productDetail(id ?? 0),
    queryFn: () => clientApiFetch<Product>(`/api/proxy/products/${id}`),
    enabled: id !== null && Number.isInteger(id) && id > 0,
  });
}

export function useCreateProductMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: ProductPayload) =>
      clientApiFetch<Product>('/api/proxy/products', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: catalogKeys.productsRoot,
      });
    },
  });
}

export function useUpdateProductMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: ProductPayload }) =>
      clientApiFetch<Product>(`/api/proxy/products/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }),
    onSuccess: async (_data, variables) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: catalogKeys.productsRoot }),
        queryClient.invalidateQueries({
          queryKey: catalogKeys.productDetail(variables.id),
        }),
      ]);
    },
  });
}

export function useDeleteProductMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number) =>
      clientApiFetch<DeleteProductResponse>(`/api/proxy/products/${id}`, {
        method: 'DELETE',
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: catalogKeys.productsRoot,
      });
    },
  });
}
