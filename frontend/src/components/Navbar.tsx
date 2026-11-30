'use client';

import { useLogoutMutation } from '@/hooks/use-auth-mutations';
import type { AuthUser } from '@/types/auth';

interface NavbarProps {
  user: AuthUser;
}

export function Navbar({ user }: NavbarProps) {
  const logoutMutation = useLogoutMutation();
  const isAdmin = user.role === 'admin';

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-900 text-sm font-bold tracking-tight text-white">
            UPC
          </div>
          <div>
            <p className="text-sm font-semibold text-slate-900">
              Catálogo de Productos
            </p>
            <p className="text-xs text-slate-500">
              Gestión y consulta por código UPC
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 sm:gap-4">
          <div className="hidden text-right sm:block">
            <p className="text-sm font-medium text-slate-800">{user.email}</p>
            <span
              className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${
                isAdmin
                  ? 'bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/20'
                  : 'bg-amber-50 text-amber-800 ring-1 ring-inset ring-amber-600/20'
              }`}
            >
              {isAdmin ? 'Admin · Acceso total' : 'Manager · Solo lectura'}
            </span>
          </div>

          <span
            className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium sm:hidden ${
              isAdmin
                ? 'bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/20'
                : 'bg-amber-50 text-amber-800 ring-1 ring-inset ring-amber-600/20'
            }`}
          >
            {isAdmin ? 'Admin' : 'Manager'}
          </span>

          <button
            type="button"
            onClick={() => logoutMutation.mutate()}
            disabled={logoutMutation.isPending}
            className="inline-flex items-center rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {logoutMutation.isPending ? 'Saliendo...' : 'Cerrar sesión'}
          </button>
        </div>
      </div>
    </header>
  );
}
