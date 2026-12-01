'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { FormField, fieldControlClass } from '@/components/ui/FormField';
import { Modal } from '@/components/ui/Modal';
import {
  useCategoriesQuery,
  useCreateProductMutation,
  useProductDetailQuery,
  useSubCategoriesQuery,
  useUpdateProductMutation,
} from '@/hooks/use-catalog';
import { ClientApiError } from '@/lib/client-api';
import {
  type ProductFormValues,
  productSchema,
} from '@/schemas/product.schema';
import type { Product } from '@/types/catalog';

export type ProductModalMode = 'create' | 'view' | 'edit';

interface ProductModalProps {
  initialMode: ProductModalMode;
  product?: Product | null;
  isAdmin: boolean;
  onClose: () => void;
  onSuccess: (message: string) => void;
}

export function ProductModal({
  initialMode,
  product,
  isAdmin,
  onClose,
  onSuccess,
}: ProductModalProps) {
  const effectiveInitialMode: ProductModalMode =
    !isAdmin && initialMode !== 'view' ? 'view' : initialMode;

  const [mode, setMode] = useState<ProductModalMode>(effectiveInitialMode);
  const isReadOnly = mode === 'view' || !isAdmin;
  const isCreate = mode === 'create';

  // Consulta en vivo GET /products/:id para mostrar detalle actualizado y manejar 404
  const detailQuery = useProductDetailQuery(
    !isCreate && product ? product.id : null,
  );
  const displayProduct = detailQuery.data ?? product ?? null;

  const {
    register,
    handleSubmit,
    control,
    setValue,
    reset,
    formState: { errors, isDirty },
  } = useForm<ProductFormValues>({
    resolver: zodResolver(productSchema),
    defaultValues: {
      upcCode: product?.upcCode ?? '',
      upcDescription: product?.upcDescription ?? '',
      categoryCode: product?.categoryCode ?? '',
      subCategoryCode: product?.subCategoryCode ?? '',
    },
  });

  // Sincroniza el formulario si GET /products/:id trae datos más frescos y el usuario no ha editado
  useEffect(() => {
    if (detailQuery.data && !isDirty) {
      reset({
        upcCode: detailQuery.data.upcCode,
        upcDescription: detailQuery.data.upcDescription,
        categoryCode: detailQuery.data.categoryCode,
        subCategoryCode: detailQuery.data.subCategoryCode,
      });
    }
  }, [detailQuery.data, isDirty, reset]);

  const selectedCategoryCode = useWatch({ control, name: 'categoryCode' });
  const categoriesQuery = useCategoriesQuery();
  // HU-E3: subcategorías dependientes de la categoría elegida
  const subCategoriesQuery = useSubCategoriesQuery(selectedCategoryCode ?? '');

  const createMutation = useCreateProductMutation();
  const updateMutation = useUpdateProductMutation();
  const activeMutation = isCreate ? createMutation : updateMutation;

  const detailError =
    detailQuery.error instanceof ClientApiError
      ? detailQuery.error.message
      : detailQuery.error
        ? 'No fue posible cargar el detalle del producto.'
        : null;

  const mutationError = activeMutation.error
    ? activeMutation.error instanceof ClientApiError
      ? activeMutation.error.message
      : 'No fue posible guardar el producto.'
    : null;

  function handleSafeClose() {
    if (!activeMutation.isPending) {
      onClose();
    }
  }

  const onSubmit = async (values: ProductFormValues) => {
    if (!isAdmin) return;
    activeMutation.reset();

    try {
      if (isCreate) {
        await createMutation.mutateAsync(values);
        onSuccess('Producto registrado correctamente.');
      } else if (displayProduct) {
        await updateMutation.mutateAsync({
          id: displayProduct.id,
          payload: values,
        });
        onSuccess('Producto actualizado correctamente.');
      }
      onClose();
    } catch {
      // El mensaje se muestra en <Alert> mediante activeMutation.error
    }
  };

  function handleCancelEdit() {
    activeMutation.reset();
    if (displayProduct) {
      reset({
        upcCode: displayProduct.upcCode,
        upcDescription: displayProduct.upcDescription,
        categoryCode: displayProduct.categoryCode,
        subCategoryCode: displayProduct.subCategoryCode,
      });
    }
    if (effectiveInitialMode === 'view') {
      setMode('view');
    } else {
      onClose();
    }
  }

  const title = isCreate
    ? 'Nuevo producto'
    : mode === 'edit'
      ? 'Editar producto'
      : 'Detalle del producto';

  const subtitle =
    !isCreate && displayProduct ? `ID #${displayProduct.id}` : undefined;

  const footer = isReadOnly ? (
    <>
      <Button key="btn-close" variant="secondary" onClick={handleSafeClose}>
        Cerrar
      </Button>
      {isAdmin && displayProduct && !detailError && (
        <Button
          key="btn-enable-edit"
          type="button"
          onClick={(e) => {
            e.preventDefault();
            setMode('edit');
          }}
        >
          Editar producto
        </Button>
      )}
    </>
  ) : (
    <>
      <Button
        key="btn-cancel-edit"
        variant="secondary"
        onClick={handleCancelEdit}
        disabled={activeMutation.isPending}
      >
        Cancelar
      </Button>
      <Button
        key="btn-save-product"
        type="submit"
        form="product-modal-form"
        disabled={activeMutation.isPending}
      >
        {activeMutation.isPending
          ? 'Guardando...'
          : isCreate
            ? 'Crear producto'
            : 'Guardar cambios'}
      </Button>
    </>
  );

  return (
    <Modal
      title={title}
      subtitle={subtitle}
      maxWidth="xl"
      onClose={handleSafeClose}
      footer={footer}
    >
      <form
        id="product-modal-form"
        onSubmit={handleSubmit(onSubmit)}
        className="space-y-4"
        noValidate
      >
        {detailError && <Alert variant="error" message={detailError} />}
        {mutationError && <Alert variant="error" message={mutationError} />}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField
            id="upcCode"
            label="Código UPC (12 dígitos)"
            required={!isReadOnly}
            error={errors.upcCode?.message}
          >
            <input
              id="upcCode"
              type="text"
              inputMode="numeric"
              maxLength={12}
              disabled={isReadOnly}
              placeholder="Ej. 010433218194"
              aria-invalid={Boolean(errors.upcCode)}
              className={`${fieldControlClass} font-mono placeholder:font-sans`}
              {...register('upcCode')}
            />
          </FormField>

          <FormField
            id="upcDescription"
            label="Descripción (UpcDescription)"
            required={!isReadOnly}
            error={errors.upcDescription?.message}
          >
            <input
              id="upcDescription"
              type="text"
              maxLength={255}
              disabled={isReadOnly}
              placeholder="Ej. Agua Mineral 1.5L"
              aria-invalid={Boolean(errors.upcDescription)}
              className={fieldControlClass}
              {...register('upcDescription')}
            />
          </FormField>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField
            id="categoryCode"
            label="Categoría"
            required={!isReadOnly}
            error={errors.categoryCode?.message}
          >
            <Controller
              control={control}
              name="categoryCode"
              render={({ field }) => (
                <select
                  id="categoryCode"
                  name={field.name}
                  ref={field.ref}
                  value={field.value}
                  onBlur={field.onBlur}
                  onChange={(e) => {
                    field.onChange(e.target.value);
                    // HU-E3: al cambiar la categoría se limpia la subcategoría seleccionada
                    setValue('subCategoryCode', '', { shouldValidate: false });
                  }}
                  disabled={isReadOnly || categoriesQuery.isLoading}
                  aria-invalid={Boolean(errors.categoryCode)}
                  className={fieldControlClass}
                >
                  <option value="">
                    {categoriesQuery.isLoading
                      ? 'Cargando categorías...'
                      : 'Selecciona una categoría'}
                  </option>
                  {categoriesQuery.data?.map((cat) => (
                    <option key={cat.code} value={cat.code}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              )}
            />
          </FormField>

          <FormField
            id="subCategoryCode"
            label="SubCategoría"
            required={!isReadOnly}
            error={errors.subCategoryCode?.message}
          >
            <Controller
              control={control}
              name="subCategoryCode"
              render={({ field }) => (
                <select
                  id="subCategoryCode"
                  name={field.name}
                  ref={field.ref}
                  value={field.value}
                  onBlur={field.onBlur}
                  onChange={(e) => field.onChange(e.target.value)}
                  disabled={
                    isReadOnly ||
                    !selectedCategoryCode ||
                    subCategoriesQuery.isLoading
                  }
                  aria-invalid={Boolean(errors.subCategoryCode)}
                  className={fieldControlClass}
                >
                  <option value="">
                    {!selectedCategoryCode
                      ? 'Primero elige una categoría'
                      : subCategoriesQuery.isLoading
                        ? 'Cargando subcategorías...'
                        : 'Selecciona una subcategoría'}
                  </option>
                  {subCategoriesQuery.data?.map((sub) => (
                    <option key={sub.code} value={sub.code}>
                      {sub.name}
                    </option>
                  ))}
                </select>
              )}
            />
          </FormField>
        </div>

        {/* Metadatos de auditoría (solo lectura, siempre calculados por el backend) */}
        {!isCreate && displayProduct && (
          <dl className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs sm:grid-cols-2">
            <div>
              <dt className="font-medium text-slate-500">
                Fecha de alta (UTC)
              </dt>
              <dd className="mt-0.5 font-mono text-slate-800">
                {displayProduct.dateAdded}
              </dd>
            </div>
            <div>
              <dt className="font-medium text-slate-500">
                Última modificación (UTC)
              </dt>
              <dd className="mt-0.5 font-mono text-slate-800">
                {displayProduct.updatedDate}
              </dd>
            </div>
            <div>
              <dt className="font-medium text-slate-500">Registrado por</dt>
              <dd className="mt-0.5 text-slate-800">
                {displayProduct.addedBy}
              </dd>
            </div>
            <div>
              <dt className="font-medium text-slate-500">Modificado por</dt>
              <dd className="mt-0.5 text-slate-800">
                {displayProduct.modifiedBy}
              </dd>
            </div>
          </dl>
        )}

        {!isReadOnly && (
          <p className="text-xs text-slate-500">
            Las fechas de auditoría (UTC ISO 8601) y el usuario responsable se
            registran automáticamente en el servidor.
          </p>
        )}
      </form>
    </Modal>
  );
}
