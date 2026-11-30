import { NextResponse } from 'next/server';
import {
  formatApiErrorMessage,
  getApiBaseUrl,
  getSessionCookieOptions,
  SESSION_COOKIE_NAME,
} from '@/lib/server-api';
import type { ApiErrorPayload, AuthUser } from '@/types/auth';

interface BackendLoginResponse {
  accessToken: string;
  user: AuthUser;
}

export async function POST(request: Request) {
  let body: { username?: string; password?: string };
  try {
    body = (await request.json()) as { username?: string; password?: string };
  } catch {
    return NextResponse.json(
      { message: 'Solicitud inválida.' },
      { status: 400 },
    );
  }

  try {
    const backendRes = await fetch(`${getApiBaseUrl()}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: body.username ?? '',
        password: body.password ?? '',
      }),
      cache: 'no-store',
    });

    const data = (await backendRes.json().catch(() => null)) as
      | BackendLoginResponse
      | ApiErrorPayload
      | null;

    if (!backendRes.ok || !data || !('accessToken' in data)) {
      const errorMessage = formatApiErrorMessage(
        data as ApiErrorPayload | null,
        'Credenciales inválidas.',
      );
      return NextResponse.json(
        { message: errorMessage },
        { status: backendRes.status || 401 },
      );
    }

    const response = NextResponse.json(
      { user: data.user },
      { status: 200 },
    );

    // El JWT se guarda únicamente en cookie HttpOnly (inaccesible desde JS del cliente)
    response.cookies.set(
      SESSION_COOKIE_NAME,
      data.accessToken,
      getSessionCookieOptions(),
    );

    return response;
  } catch {
    return NextResponse.json(
      { message: 'No fue posible conectar con la API de autenticación.' },
      { status: 502 },
    );
  }
}
