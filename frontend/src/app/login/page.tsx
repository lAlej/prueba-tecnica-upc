import { redirect } from 'next/navigation';
import { LoginForm } from '@/components/LoginForm';
import { getServerCurrentUser } from '@/lib/server-api';

export default async function LoginPage() {
  const currentUser = await getServerCurrentUser();
  if (currentUser) {
    redirect('/products');
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-100 px-4 py-12">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-slate-900 text-base font-bold tracking-tight text-white shadow-sm">
            UPC
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Catálogo de Productos UPC
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            Inicia sesión para consultar y administrar el catálogo
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <LoginForm />
        </div>
      </div>
    </div>
  );
}
