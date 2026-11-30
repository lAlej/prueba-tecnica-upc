import { UserRole } from '@prisma/client';

export interface UserProfileResponse {
  id: number;
  email: string;
  role: UserRole;
}

export interface LoginResponse {
  accessToken: string;
  user: UserProfileResponse;
}
