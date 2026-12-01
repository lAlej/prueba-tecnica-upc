import { cookies } from 'next/headers';
import { cache } from 'react';
import type { ApiErrorPayload, AuthUser } from '@/types/auth';

export const SESSION_COOKIE_NAME = 'upc_session';
export const SESSION_MAX_AGE_SECONDS = 60 * 60; // 1h, alineado con JWT_EXPIRES_IN

export function getApiBaseUrl(): string {
  const raw =
    process.env.API_URL ??
    process.env.NEXT_PUBLIC_API_URL ??
    'http://localhost:3000';
  return raw.replace(/\/+$/, '');
}

export function getSessionCookieOptions() {
  const isSecure =
    process.env.COOKIE_SECURE !== undefined
      ? process.env.COOKIE_SECURE === 'true'
      : process.env.NODE_ENV === 'production';

  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: isSecure,
    path: '/',
    maxAge: SESSION_MAX_AGE_SECONDS,
  };
}

export function getClearSessionCookieOptions() {
  return {
    ...getSessionCookieOptions(),
    maxAge: 0,
  };
}

export async function getServerSessionToken(): Promise<string | null> {
  const cookieStore = await cookies();
  return cookieStore.get(SESSION_COOKIE_NAME)?.value ?? null;
}

export const getServerCurrentUser = cache(
  async (): Promise<AuthUser | null> => {
    const token = await getServerSessionToken();
    if (!token) {
      return null;
    }

    try {
      const response = await fetch(`${getApiBaseUrl()}/auth/me`, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
        },
        cache: 'no-store',
      });

      if (!response.ok) {
        return null;
      }

      return (await response.json()) as AuthUser;
    } catch {
      return null;
    }
  },
);

export function formatApiErrorMessage(
  payload: ApiErrorPayload | null,
  fallback: string,
): string {
  if (!payload?.message) {
    return fallback;
  }
  if (Array.isArray(payload.message)) {
    return payload.message.join(' ');
  }
  return payload.message;
}
