import { redirect } from 'next/navigation';
import type { ReactNode } from 'react';
import { AuthHydrator } from '@/components/AuthHydrator';
import { Navbar } from '@/components/Navbar';
import { getServerCurrentUser } from '@/lib/server-api';

export default async function ProtectedLayout({
  children,
}: {
  children: ReactNode;
}) {
  const user = await getServerCurrentUser();
  if (!user) {
    redirect('/login');
  }

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <AuthHydrator user={user} />
      <Navbar user={user} />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
        {children}
      </main>
    </div>
  );
}
