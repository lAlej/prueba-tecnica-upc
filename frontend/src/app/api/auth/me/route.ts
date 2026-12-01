import { NextResponse } from 'next/server';
import {
  getApiBaseUrl,
  getClearSessionCookieOptions,
  getServerSessionToken,
  SESSION_COOKIE_NAME,
} from '@/lib/server-api';
import type { AuthUser } from '@/types/auth';

export async function GET() {
  const token = await getServerSessionToken();
  if (!token) {
    return NextResponse.json({ message: 'No autenticado.' }, { status: 401 });
  }

  try {
    const backendRes = await fetch(`${getApiBaseUrl()}/auth/me`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
      },
      cache: 'no-store',
    });

    if (backendRes.status === 401) {
      const res = NextResponse.json(
        { message: 'Sesión expirada o inválida.' },
        { status: 401 },
      );
      res.cookies.set(SESSION_COOKIE_NAME, '', getClearSessionCookieOptions());
      return res;
    }

    if (!backendRes.ok) {
      return NextResponse.json(
        { message: 'No fue posible validar la sesión temporalmente.' },
        { status: backendRes.status },
      );
    }

    const user = (await backendRes.json()) as AuthUser;
    return NextResponse.json({ user }, { status: 200 });
  } catch {
    return NextResponse.json(
      { message: 'No fue posible validar la sesión con la API.' },
      { status: 502 },
    );
  }
}
