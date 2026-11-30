import { getServerCurrentUser } from '@/lib/server-api';

export default async function ProductsPage() {
  const user = await getServerCurrentUser();

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <h1 className="text-xl font-semibold text-slate-900">
        Catálogo de Productos
      </h1>
      <p className="mt-2 text-sm text-slate-600">
        Sesión activa como <span className="font-medium">{user?.email}</span>{' '}
        (rol <span className="font-medium">{user?.role}</span>). En T-06 se
        integrará el listado paginado, filtros, detalle y CRUD completo.
      </p>
    </section>
  );
}
