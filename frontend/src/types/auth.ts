export type UserRole = 'admin' | 'manager';

export interface AuthUser {
  id: number;
  email: string;
  role: UserRole;
}

export interface ApiErrorPayload {
  statusCode?: number;
  error?: string;
  message?: string | string[];
  requestId?: string;
}
