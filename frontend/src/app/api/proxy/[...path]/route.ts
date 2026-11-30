import { NextRequest, NextResponse } from 'next/server';
import {
  getApiBaseUrl,
  getServerSessionToken,
  SESSION_COOKIE_NAME,
} from '@/lib/server-api';

const ALLOWED_ROOT_SEGMENTS = new Set(['products', 'categories']);

async function handleProxy(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> },
) {
  const { path } = await context.params;
  if (!path || path.length === 0 || !ALLOWED_ROOT_SEGMENTS.has(path[0])) {
    return NextResponse.json(
      { message: 'Ruta no permitida.' },
      { status: 404 },
    );
  }

  const token = await getServerSessionToken();
  if (!token) {
    return NextResponse.json(
      { message: 'Sesión requerida.' },
      { status: 401 },
    );
  }

  const encodedPath = path.map((segment) => encodeURIComponent(segment)).join('/');
  const search = request.nextUrl.search ?? '';
  const targetUrl = `${getApiBaseUrl()}/${encodedPath}${search}`;

  const headers: Record<string, string> = {
    Authorization: `Bearer ${token}`,
  };

  let body: string | undefined;
  if (
    request.method === 'POST' ||
    request.method === 'PUT' ||
    request.method === 'PATCH'
  ) {
    body = await request.text();
    if (body) {
      headers['Content-Type'] = 'application/json';
    }
  }

  try {
    const backendRes = await fetch(targetUrl, {
      method: request.method,
      headers,
      body,
      cache: 'no-store',
    });

    const responseText = await backendRes.text();
    let payload: unknown = null;
    if (responseText) {
      try {
        payload = JSON.parse(responseText) as unknown;
      } catch {
        payload = { message: responseText };
      }
    }

    const nextRes = NextResponse.json(payload, { status: backendRes.status });

    if (backendRes.status === 401) {
      nextRes.cookies.set(SESSION_COOKIE_NAME, '', {
        httpOnly: true,
        sameSite: 'lax',
        secure: process.env.NODE_ENV === 'production',
        path: '/',
        maxAge: 0,
      });
    }

    return nextRes;
  } catch {
    return NextResponse.json(
      { message: 'No fue posible comunicarse con la API del catálogo.' },
      { status: 502 },
    );
  }
}

export const GET = handleProxy;
export const POST = handleProxy;
export const PUT = handleProxy;
export const PATCH = handleProxy;
export const DELETE = handleProxy;
