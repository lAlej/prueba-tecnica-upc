'use client';

interface AlertProps {
  variant: 'error' | 'success';
  message: string;
  onClose?: () => void;
}

const VARIANT_CLASSES = {
  error: 'border-red-200 bg-red-50 text-red-700',
  success: 'border-emerald-200 bg-emerald-50 text-emerald-800',
};

export function Alert({ variant, message, onClose }: AlertProps) {
  return (
    <div
      role={variant === 'error' ? 'alert' : 'status'}
      className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm ${VARIANT_CLASSES[variant]}`}
    >
      <span>{message}</span>
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar aviso"
          className="shrink-0 opacity-70 transition hover:opacity-100"
        >
          ✕
        </button>
      )}
    </div>
  );
}
