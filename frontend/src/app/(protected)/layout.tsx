import { redirect } from 'next/navigation';
import type { ReactNode } from 'react';
import { AuthHydrator } from '@/components/AuthHydrator';
import { DashboardShell } from '@/components/layout/DashboardShell';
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
    <>
      <AuthHydrator user={user} />
      <DashboardShell user={user}>{children}</DashboardShell>
    </>
  );
}
