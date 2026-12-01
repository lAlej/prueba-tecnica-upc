'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { type ReactNode, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { useLogoutMutation } from '@/hooks/use-auth-mutations';
import type { AuthUser } from '@/types/auth';

interface DashboardShellProps {
  user: AuthUser;
  children: ReactNode;
}

const NAV_ITEMS = [
  {
    href: '/products',
    label: 'Productos',
    description: 'Catálogo UPC',
  },
] as const;

export function DashboardShell({ user, children }: DashboardShellProps) {
  const pathname = usePathname();
  const logoutMutation = useLogoutMutation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isAdmin = user.role === 'admin';

  const sidebarContent = (
    <div className="flex h-full flex-col bg-slate-900 text-slate-100">
      {/* Marca */}
      <div className="flex h-16 items-center gap-3 border-b border-slate-800 px-5">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white text-sm font-bold tracking-tight text-slate-900">
          UPC
        </div>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-white">
            Catálogo UPC
          </p>
          <p className="truncate text-xs text-slate-400">
            Panel de administración
          </p>
        </div>
      </div>

      {/* Navegación */}
      <nav aria-label="Navegación principal" className="flex-1 px-3 py-5">
        <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          Navegación
        </p>
        <ul className="mt-2 space-y-1">
          {NAV_ITEMS.map((item) => {
            const isActive = pathname.startsWith(item.href);
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                    isActive
                      ? 'bg-slate-800 text-white shadow-xs'
                      : 'text-slate-300 hover:bg-slate-800/60 hover:text-white'
                  }`}
                >
                  <svg
                    className="h-4 w-4 shrink-0 text-slate-300"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" />
                    <path d="m3.3 7 8.7 5 8.7-5" />
                    <path d="M12 22V12" />
                  </svg>
                  <span className="truncate">{item.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Usuario y Logout */}
      <div className="border-t border-slate-800 p-4">
        <div className="rounded-xl bg-slate-800/70 p-3">
          <p className="truncate text-sm font-medium text-white">
            {user.email}
          </p>
          <span
            className={`mt-1.5 inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${
              isAdmin
                ? 'bg-emerald-500/15 text-emerald-300 ring-1 ring-inset ring-emerald-400/30'
                : 'bg-amber-500/15 text-amber-300 ring-1 ring-inset ring-amber-400/30'
            }`}
          >
            {isAdmin ? 'Admin · Acceso total' : 'Manager · Solo lectura'}
          </span>

          <Button
            variant="secondary"
            size="sm"
            fullWidth
            disabled={logoutMutation.isPending}
            onClick={() => logoutMutation.mutate()}
            className="mt-3 border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800 hover:text-white"
          >
            {logoutMutation.isPending ? 'Saliendo...' : 'Cerrar sesión'}
          </Button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-slate-50">
      {/* Sidebar fijo en escritorio */}
      <aside className="hidden w-64 shrink-0 lg:fixed lg:inset-y-0 lg:left-0 lg:block">
        {sidebarContent}
      </aside>

      {/* Drawer móvil */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 w-64 max-w-[80vw] shrink-0 shadow-xl">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Contenido principal */}
      <div className="flex min-w-0 flex-1 flex-col lg:pl-64">
        {/* Topbar compacta en móvil */}
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-slate-200 bg-white px-4 lg:hidden">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Abrir menú"
              className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              ☰
            </button>
            <span className="text-sm font-semibold text-slate-900">
              Catálogo UPC
            </span>
          </div>
          <span
            className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${
              isAdmin
                ? 'bg-emerald-50 text-emerald-700'
                : 'bg-amber-50 text-amber-800'
            }`}
          >
            {isAdmin ? 'Admin' : 'Manager'}
          </span>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}
