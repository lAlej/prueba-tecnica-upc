'use client';

import { useEffect } from 'react';
import { useAuthStore } from '@/stores/auth.store';
import type { AuthUser } from '@/types/auth';

interface AuthHydratorProps {
  user: AuthUser;
}

export function AuthHydrator({ user }: AuthHydratorProps) {
  const setUser = useAuthStore((state) => state.setUser);

  useEffect(() => {
    setUser(user);
  }, [setUser, user]);

  return null;
}
