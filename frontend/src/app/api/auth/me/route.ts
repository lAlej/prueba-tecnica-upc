import { NextResponse } from 'next/server';
import {
  getApiBaseUrl,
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

    if (!backendRes.ok) {
      const res = NextResponse.json(
        { message: 'Sesión expirada o inválida.' },
        { status: 401 },
      );
      res.cookies.set(SESSION_COOKIE_NAME, '', {
        httpOnly: true,
        sameSite: 'lax',
        secure: process.env.NODE_ENV === 'production',
        path: '/',
        maxAge: 0,
      });
      return res;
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
