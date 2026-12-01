import { NextRequest, NextResponse } from 'next/server';
import {
  getApiBaseUrl,
  getClearSessionCookieOptions,
  getServerSessionToken,
  SESSION_COOKIE_NAME,
} from '@/lib/server-api';

const ALLOWED_ROOT_SEGMENTS = new Set(['products', 'categories']);
const SAFE_SEGMENT_REGEX = /^[a-zA-Z0-9_-]+$/;

function buildSafeTargetUrl(
  path: string[],
  search: string,
): string | null {
  if (!path || path.length === 0 || !ALLOWED_ROOT_SEGMENTS.has(path[0])) {
    return null;
  }

  // Bloquea path traversal intra-API (ej. ".", "..", "%2e%2e", barras)
  if (!path.every((segment) => SAFE_SEGMENT_REGEX.test(segment))) {
    return null;
  }

  const baseUrl = new URL(getApiBaseUrl());
  const normalizedPath = `/${path.join('/')}`;
  const targetUrl = new URL(`${normalizedPath}${search}`, baseUrl);

  const allowedPrefix =
    targetUrl.pathname === '/products' ||
    targetUrl.pathname.startsWith('/products/') ||
    targetUrl.pathname === '/categories' ||
    targetUrl.pathname.startsWith('/categories/');

  if (targetUrl.origin !== baseUrl.origin || !allowedPrefix) {
    return null;
  }

  return targetUrl.toString();
}

async function handleProxy(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> },
) {
  const { path } = await context.params;
  const targetUrl = buildSafeTargetUrl(path, request.nextUrl.search ?? '');

  if (!targetUrl) {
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
      redirect: 'manual',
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
      nextRes.cookies.set(
        SESSION_COOKIE_NAME,
        '',
        getClearSessionCookieOptions(),
      );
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
