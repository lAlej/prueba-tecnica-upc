import { redirect } from 'next/navigation';
import { ProductsCatalogClient } from '@/components/products/ProductsCatalogClient';
import { getServerCurrentUser } from '@/lib/server-api';

export default async function ProductsPage() {
  const user = await getServerCurrentUser();
  if (!user) {
    redirect('/login');
  }

  return <ProductsCatalogClient user={user} />;
}
