'use client';

import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { useDeleteProductMutation } from '@/hooks/use-catalog';
import { ClientApiError } from '@/lib/client-api';
import type { Product } from '@/types/catalog';

interface DeleteProductDialogProps {
  product: Product;
  onClose: () => void;
  onSuccess: (message: string) => void;
}

export function DeleteProductDialog({
  product,
  onClose,
  onSuccess,
}: DeleteProductDialogProps) {
  const deleteMutation = useDeleteProductMutation();

  const errorMessage = deleteMutation.error
    ? deleteMutation.error instanceof ClientApiError
      ? deleteMutation.error.message
      : 'No fue posible eliminar el producto.'
    : null;

  function handleSafeClose() {
    if (!deleteMutation.isPending) {
      onClose();
    }
  }

  async function handleConfirm() {
    try {
      await deleteMutation.mutateAsync(product.id);
      onSuccess(`Producto "${product.upcDescription}" eliminado.`);
      onClose();
    } catch {
      // El error se muestra en <Alert>
    }
  }

  return (
    <Modal
      title="¿Eliminar producto?"
      maxWidth="md"
      role="alertdialog"
      onClose={handleSafeClose}
      footer={
        <>
          <Button
            variant="secondary"
            onClick={handleSafeClose}
            disabled={deleteMutation.isPending}
          >
            Cancelar
          </Button>
          <Button
            variant="danger"
            onClick={handleConfirm}
            disabled={deleteMutation.isPending}
          >
            {deleteMutation.isPending ? 'Eliminando...' : 'Sí, eliminar'}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <p className="text-sm text-slate-600">
          Esta acción eliminará permanentemente{' '}
          <span className="font-semibold text-slate-900">
            {product.upcDescription}
          </span>{' '}
          (UPC <span className="font-mono">{product.upcCode}</span>) del
          catálogo.
        </p>

        {errorMessage && <Alert variant="error" message={errorMessage} />}
      </div>
    </Modal>
  );
}
