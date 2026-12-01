import { NextResponse } from 'next/server';
import {
  getClearSessionCookieOptions,
  SESSION_COOKIE_NAME,
} from '@/lib/server-api';

export async function POST() {
  const response = NextResponse.json({ ok: true }, { status: 200 });
  response.cookies.set(SESSION_COOKIE_NAME, '', getClearSessionCookieOptions());
  return response;
}
