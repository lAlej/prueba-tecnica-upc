import { UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { UserRole } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../prisma/prisma.service';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  let authService: AuthService;
  let jwtService: JwtService;
  let prismaMock: {
    user: {
      findUnique: jest.Mock;
    };
  };

  beforeEach(() => {
    prismaMock = {
      user: {
        findUnique: jest.fn(),
      },
    };
    jwtService = new JwtService({
      secret: 'test-server-secret-32-chars-minimum',
      signOptions: { algorithm: 'HS256', expiresIn: '1h' },
    });
    authService = new AuthService(
      prismaMock as unknown as PrismaService,
      jwtService,
    );
  });

  it('returns an HS256 JWT with role and expiration when credentials are valid', async () => {
    const passwordHash = await bcrypt.hash('Admin123!', 4);
    prismaMock.user.findUnique.mockResolvedValue({
      id: 1,
      email: 'admin@prueba.local',
      passwordHash,
      role: UserRole.admin,
    });

    const result = await authService.login({
      username: 'ADMIN@prueba.local',
      password: 'Admin123!',
    });

    expect(result.user).toEqual({
      id: 1,
      email: 'admin@prueba.local',
      role: UserRole.admin,
    });
    expect(result.accessToken).toBeDefined();

    const decoded = jwtService.verify<{
      sub: number;
      email: string;
      role: UserRole;
      exp: number;
    }>(result.accessToken, {
      secret: 'test-server-secret-32-chars-minimum',
      algorithms: ['HS256'],
    });
    expect(decoded.sub).toBe(1);
    expect(decoded.role).toBe(UserRole.admin);
    expect(typeof decoded.exp).toBe('number');
  });

  it('returns the exact same generic 401 message for unknown user and wrong password (prevents enumeration)', async () => {
    prismaMock.user.findUnique.mockResolvedValueOnce(null);

    let unknownUserError: unknown;
    try {
      await authService.login({
        username: 'noexiste@prueba.local',
        password: 'Password123!',
      });
    } catch (error) {
      unknownUserError = error;
    }

    const passwordHash = await bcrypt.hash('Manager123!', 4);
    prismaMock.user.findUnique.mockResolvedValueOnce({
      id: 2,
      email: 'manager@prueba.local',
      passwordHash,
      role: UserRole.manager,
    });

    let wrongPasswordError: unknown;
    try {
      await authService.login({
        username: 'manager@prueba.local',
        password: 'WrongPassword!',
      });
    } catch (error) {
      wrongPasswordError = error;
    }

    expect(unknownUserError).toBeInstanceOf(UnauthorizedException);
    expect(wrongPasswordError).toBeInstanceOf(UnauthorizedException);
    expect((unknownUserError as UnauthorizedException).message).toBe(
      (wrongPasswordError as UnauthorizedException).message,
    );
  });

  it('returns user profile for getProfile and throws 401 if missing', async () => {
    prismaMock.user.findUnique.mockResolvedValueOnce({
      id: 2,
      email: 'manager@prueba.local',
      role: UserRole.manager,
    });

    await expect(authService.getProfile(2)).resolves.toEqual({
      id: 2,
      email: 'manager@prueba.local',
      role: UserRole.manager,
    });

    prismaMock.user.findUnique.mockResolvedValueOnce(null);
    await expect(authService.getProfile(999)).rejects.toThrow(
      UnauthorizedException,
    );
  });
});
