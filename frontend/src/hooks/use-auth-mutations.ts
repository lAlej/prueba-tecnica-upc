'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { clientApiFetch } from '@/lib/client-api';
import type { LoginFormValues } from '@/schemas/auth.schema';
import { useAuthStore } from '@/stores/auth.store';
import type { AuthUser } from '@/types/auth';

export function useLoginMutation() {
  const router = useRouter();
  const setUser = useAuthStore((state) => state.setUser);

  return useMutation({
    mutationFn: (credentials: LoginFormValues) =>
      clientApiFetch<{ user: AuthUser }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify(credentials),
      }),
    onSuccess: (response) => {
      setUser(response.user);
      router.replace('/products');
      router.refresh();
    },
  });
}

export function useLogoutMutation() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const clearUser = useAuthStore((state) => state.clearUser);

  return useMutation({
    mutationFn: () =>
      clientApiFetch<{ ok: boolean }>('/api/auth/logout', {
        method: 'POST',
      }),
    onSettled: () => {
      clearUser();
      // Limpia toda la caché de consultas al cerrar sesión para evitar fugas entre roles
      queryClient.clear();
      router.replace('/login');
      router.refresh();
    },
  });
}
