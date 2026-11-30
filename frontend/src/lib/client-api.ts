import type { ApiErrorPayload } from '@/types/auth';

export class ClientApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly details?: string[],
  ) {
    super(message);
    this.name = 'ClientApiError';
  }
}

export async function clientApiFetch<T>(
  url: string,
  init?: RequestInit,
): Promise<T> {
  const headers = new Headers(init?.headers);
  if (init?.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const response = await fetch(url, {
    ...init,
    headers,
    credentials: 'same-origin',
  });

  const text = await response.text();
  let parsed: unknown = null;
  if (text) {
    try {
      parsed = JSON.parse(text) as unknown;
    } catch {
      parsed = null;
    }
  }

  if (!response.ok) {
    const payload = (parsed ?? {}) as ApiErrorPayload;
    const details = Array.isArray(payload.message)
      ? payload.message
      : undefined;
    const message = details
      ? details.join(' ')
      : typeof payload.message === 'string'
        ? payload.message
        : `Error de comunicación con el servidor (${response.status}).`;

    throw new ClientApiError(response.status, message, details);
  }

  return parsed as T;
}
