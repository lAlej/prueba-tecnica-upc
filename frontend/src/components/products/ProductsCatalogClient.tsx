'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import {
  useCategoriesQuery,
  useProductsQuery,
  useSubCategoriesQuery,
} from '@/hooks/use-catalog';
import { ClientApiError } from '@/lib/client-api';
import {
  type PageSizeOption,
  useCatalogPreferencesStore,
} from '@/stores/catalog-preferences.store';
import type { AuthUser } from '@/types/auth';
import type { Product } from '@/types/catalog';
import { CatalogFilters } from './CatalogFilters';
import { DeleteProductDialog } from './DeleteProductDialog';
import { Pagination } from './Pagination';
import { ProductModal, type ProductModalMode } from './ProductModal';

interface ProductsCatalogClientProps {
  user: AuthUser;
}

export function ProductsCatalogClient({ user }: ProductsCatalogClientProps) {
  const router = useRouter();
  const isAdmin = user.role === 'admin';

  const pageSize = useCatalogPreferencesStore((state) => state.pageSize);
  const setPageSize = useCatalogPreferencesStore((state) => state.setPageSize);

  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [categoryCode, setCategoryCode] = useState('');
  const [subCategoryCode, setSubCategoryCode] = useState('');

  const [modalState, setModalState] = useState<{
    open: boolean;
    mode: ProductModalMode;
    product: Product | null;
  }>({ open: false, mode: 'view', product: null });
  const [productToDelete, setProductToDelete] = useState<Product | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    const trimmed = searchInput.trim();
    if (trimmed === debouncedSearch) return;
    const timer = setTimeout(() => {
      setDebouncedSearch(trimmed);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput, debouncedSearch]);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = setTimeout(() => setToastMessage(null), 4000);
    return () => clearTimeout(timer);
  }, [toastMessage]);

  const categoriesQuery = useCategoriesQuery();
  const subCategoriesQuery = useSubCategoriesQuery(categoryCode);

  const productsQuery = useProductsQuery({
    page,
    limit: pageSize,
    search: debouncedSearch || undefined,
    categoryCode: categoryCode || undefined,
    subCategoryCode: subCategoryCode || undefined,
  });

  useEffect(() => {
    if (
      productsQuery.error instanceof ClientApiError &&
      productsQuery.error.status === 401
    ) {
      router.replace('/login');
      router.refresh();
    }
  }, [productsQuery.error, router]);

  function openModal(mode: ProductModalMode, product: Product | null = null) {
    setModalState({ open: true, mode, product });
  }

  function closeModal() {
    setModalState({ open: false, mode: 'view', product: null });
  }

  function handleCategoryChange(nextCategory: string) {
    setCategoryCode(nextCategory);
    setSubCategoryCode('');
    setPage(1);
  }

  function handleClearFilters() {
    setSearchInput('');
    setDebouncedSearch('');
    setCategoryCode('');
    setSubCategoryCode('');
    setPage(1);
  }

  function handlePageSizeChange(nextSize: PageSizeOption) {
    setPageSize(nextSize);
    setPage(1);
  }

  const hasActiveFilters = Boolean(
    debouncedSearch || categoryCode || subCategoryCode,
  );
  const products = productsQuery.data?.data ?? [];
  const meta = productsQuery.data?.meta;

  const listErrorMessage =
    productsQuery.error instanceof ClientApiError
      ? productsQuery.error.message
      : productsQuery.error
        ? 'No fue posible cargar el catálogo de productos.'
        : null;

  return (
    <div className="space-y-6">
      {/* Encabezado */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Productos
            </h1>
            {meta && (
              <span className="inline-flex items-center rounded-full bg-slate-200/80 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                {meta.total} {meta.total === 1 ? 'registro' : 'registros'}
              </span>
            )}
          </div>
          <p className="mt-1 text-sm text-slate-600">
            {isAdmin
              ? 'Administra el catálogo de productos identificados por código UPC.'
              : 'Consulta el catálogo de productos en modo solo lectura.'}
          </p>
        </div>

        {isAdmin && (
          <Button onClick={() => openModal('create')} className="py-2.5">
            + Nuevo producto
          </Button>
        )}
      </div>

      {toastMessage && (
        <Alert
          variant="success"
          message={toastMessage}
          onClose={() => setToastMessage(null)}
        />
      )}

      <CatalogFilters
        searchInput={searchInput}
        categoryCode={categoryCode}
        subCategoryCode={subCategoryCode}
        pageSize={pageSize}
        hasActiveFilters={hasActiveFilters}
        categories={categoriesQuery.data}
        subCategories={subCategoriesQuery.data}
        loadingSubCategories={subCategoriesQuery.isLoading}
        onSearchChange={setSearchInput}
        onCategoryChange={handleCategoryChange}
        onSubCategoryChange={(val) => {
          setSubCategoryCode(val);
          setPage(1);
        }}
        onPageSizeChange={handlePageSizeChange}
        onClearFilters={handleClearFilters}
      />

      {/* Tabla */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        {listErrorMessage ? (
          <div className="space-y-3 p-8 text-center">
            <p className="text-sm font-medium text-red-700">
              {listErrorMessage}
            </p>
            <Button variant="secondary" onClick={() => productsQuery.refetch()}>
              Reintentar
            </Button>
          </div>
        ) : productsQuery.isLoading ? (
          <div className="space-y-3 p-6">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="h-10 w-full animate-pulse rounded-lg bg-slate-100"
              />
            ))}
          </div>
        ) : products.length === 0 ? (
          <div className="space-y-3 p-10 text-center">
            <p className="text-sm font-medium text-slate-800">
              No se encontraron productos con los criterios actuales.
            </p>
            {hasActiveFilters && (
              <Button variant="secondary" onClick={handleClearFilters}>
                Limpiar filtros
              </Button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th scope="col" className="px-4 py-3.5">
                    Descripción (UpcDescription)
                  </th>
                  <th scope="col" className="px-4 py-3.5">
                    UpcCode
                  </th>
                  <th scope="col" className="px-4 py-3.5">
                    Categoría
                  </th>
                  <th scope="col" className="px-4 py-3.5">
                    SubCategoría
                  </th>
                  <th scope="col" className="px-4 py-3.5">
                    Fecha alta (UTC)
                  </th>
                  <th scope="col" className="px-4 py-3.5">
                    Modificación (UTC)
                  </th>
                  <th scope="col" className="px-4 py-3.5 text-right">
                    Acciones
                  </th>
                </tr>
              </thead>
              <tbody
                className={`divide-y divide-slate-100 bg-white ${
                  productsQuery.isFetching ? 'opacity-70' : ''
                }`}
              >
                {products.map((product) => (
                  <tr
                    key={product.id}
                    className="transition hover:bg-slate-50/80"
                  >
                    <td className="max-w-xs px-4 py-3.5 font-medium text-slate-900">
                      <button
                        type="button"
                        onClick={() => openModal('view', product)}
                        className="text-left hover:text-slate-600 hover:underline"
                      >
                        {product.upcDescription}
                      </button>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 font-mono text-xs font-semibold text-slate-800">
                      {product.upcCode}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5">
                      <span className="inline-flex items-center rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
                        {product.categoryName}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-xs text-slate-600">
                      {product.subCategoryName}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 font-mono text-xs text-slate-600">
                      {product.dateAdded}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 font-mono text-xs text-slate-600">
                      {product.updatedDate}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => openModal('view', product)}
                        >
                          Ver
                        </Button>
                        {isAdmin && (
                          <>
                            <Button
                              variant="secondary"
                              size="sm"
                              onClick={() => openModal('edit', product)}
                            >
                              Editar
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setProductToDelete(product)}
                            >
                              Eliminar
                            </Button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {meta && (
          <Pagination
            page={meta.page}
            totalPages={meta.totalPages}
            total={meta.total}
            onPageChange={setPage}
          />
        )}
      </section>

      {/* Modal unificado (ver / crear / editar) */}
      {modalState.open && (
        <ProductModal
          key={`${modalState.mode}-${modalState.product?.id ?? 'new'}`}
          initialMode={modalState.mode}
          product={modalState.product}
          isAdmin={isAdmin}
          onClose={closeModal}
          onSuccess={(message) => setToastMessage(message)}
        />
      )}

      {isAdmin && productToDelete && (
        <DeleteProductDialog
          key={productToDelete.id}
          product={productToDelete}
          onClose={() => setProductToDelete(null)}
          onSuccess={(message) => {
            if (products.length === 1 && page > 1) {
              setPage((prev) => Math.max(1, prev - 1));
            }
            setToastMessage(message);
          }}
        />
      )}
    </div>
  );
}
