import { redirect } from 'next/navigation';
import { getServerCurrentUser } from '@/lib/server-api';

export default async function HomePage() {
  const user = await getServerCurrentUser();
  if (user) {
    redirect('/products');
  }
  redirect('/login');
}
