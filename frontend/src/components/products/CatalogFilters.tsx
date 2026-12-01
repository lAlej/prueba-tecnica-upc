'use client';

import { Button } from '@/components/ui/Button';
import { fieldControlClass } from '@/components/ui/FormField';
import type { PageSizeOption } from '@/stores/catalog-preferences.store';
import type { Category, SubCategory } from '@/types/catalog';

interface CatalogFiltersProps {
  searchInput: string;
  categoryCode: string;
  subCategoryCode: string;
  pageSize: PageSizeOption;
  hasActiveFilters: boolean;
  categories?: Category[];
  subCategories?: SubCategory[];
  loadingSubCategories: boolean;
  onSearchChange: (value: string) => void;
  onCategoryChange: (value: string) => void;
  onSubCategoryChange: (value: string) => void;
  onPageSizeChange: (value: PageSizeOption) => void;
  onClearFilters: () => void;
}

export function CatalogFilters({
  searchInput,
  categoryCode,
  subCategoryCode,
  pageSize,
  hasActiveFilters,
  categories,
  subCategories,
  loadingSubCategories,
  onSearchChange,
  onCategoryChange,
  onSubCategoryChange,
  onPageSizeChange,
  onClearFilters,
}: CatalogFiltersProps) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
      <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
        <div className="md:col-span-5">
          <label htmlFor="catalog-search" className="sr-only">
            Buscar por descripción o código UPC
          </label>
          <input
            id="catalog-search"
            type="search"
            value={searchInput}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Buscar por descripción o código UPC..."
            className={`${fieldControlClass} py-2`}
          />
        </div>

        <div className="md:col-span-3">
          <label htmlFor="filter-category" className="sr-only">
            Filtrar por categoría
          </label>
          <select
            id="filter-category"
            value={categoryCode}
            onChange={(e) => onCategoryChange(e.target.value)}
            className={`${fieldControlClass} py-2`}
          >
            <option value="">Todas las categorías</option>
            {categories?.map((cat) => (
              <option key={cat.code} value={cat.code}>
                {cat.name}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-3">
          <label htmlFor="filter-subcategory" className="sr-only">
            Filtrar por subcategoría
          </label>
          <select
            id="filter-subcategory"
            value={subCategoryCode}
            onChange={(e) => onSubCategoryChange(e.target.value)}
            disabled={!categoryCode || loadingSubCategories}
            className={`${fieldControlClass} py-2`}
          >
            <option value="">
              {!categoryCode
                ? 'Subcategoría (elige categoría)'
                : loadingSubCategories
                  ? 'Cargando...'
                  : 'Todas las subcategorías'}
            </option>
            {subCategories?.map((sub) => (
              <option key={sub.code} value={sub.code}>
                {sub.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center justify-end md:col-span-1">
          {hasActiveFilters ? (
            <Button
              variant="secondary"
              size="sm"
              fullWidth
              onClick={onClearFilters}
              className="py-2"
            >
              Limpiar
            </Button>
          ) : (
            <select
              aria-label="Filas por página"
              value={pageSize}
              onChange={(e) =>
                onPageSizeChange(Number(e.target.value) as PageSizeOption)
              }
              className={`${fieldControlClass} px-2 py-2 text-xs font-medium`}
            >
              <option value={10}>10</option>
              <option value={20}>20</option>
              <option value={50}>50</option>
            </select>
          )}
        </div>
      </div>
    </section>
  );
}
