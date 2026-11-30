import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { UserRole } from '@prisma/client';
import { JwtAuthGuard } from './jwt-auth.guard';

describe('JwtAuthGuard', () => {
  const serverSecret = 'server-only-jwt-secret-key';
  let jwtService: JwtService;
  let guard: JwtAuthGuard;

  beforeEach(() => {
    jwtService = new JwtService({
      secret: serverSecret,
      signOptions: { algorithm: 'HS256', expiresIn: '1h' },
    });
    const configService = {
      getOrThrow: jest.fn().mockReturnValue(serverSecret),
    } as unknown as ConfigService;

    guard = new JwtAuthGuard(jwtService, configService);
  });

  const buildContext = (
    headers: Record<string, string | undefined>,
    body?: Record<string, unknown>,
  ) => {
    const request: Record<string, unknown> = { headers, body };
    const ctx = {
      switchToHttp: () => ({
        getRequest: () => request,
      }),
    } as unknown as ExecutionContext;
    return { ctx, request };
  };

  it('allows valid Bearer token signed with server secret and attaches user', async () => {
    const token = await jwtService.signAsync({
      sub: 1,
      email: 'admin@prueba.local',
      role: UserRole.admin,
    });

    const { ctx, request } = buildContext({
      authorization: `Bearer ${token}`,
    });

    await expect(guard.canActivate(ctx)).resolves.toBe(true);
    expect(request.user).toEqual({
      sub: 1,
      email: 'admin@prueba.local',
      role: UserRole.admin,
    });
  });

  it('rejects requests without Authorization Bearer header (even if token is in body)', async () => {
    const token = await jwtService.signAsync({
      sub: 1,
      email: 'admin@prueba.local',
      role: UserRole.admin,
    });

    const { ctx } = buildContext({}, { token });

    await expect(guard.canActivate(ctx)).rejects.toThrow(UnauthorizedException);
  });

  it('ignores client-supplied X-Jwt-Secret header and rejects forged tokens', async () => {
    const attackerSecret = 'attacker-chosen-secret';
    const forgedToken = await jwtService.signAsync(
      {
        sub: 99,
        email: 'hacker@evil.local',
        role: UserRole.admin,
      },
      { secret: attackerSecret, algorithm: 'HS256' },
    );

    const { ctx } = buildContext({
      authorization: `Bearer ${forgedToken}`,
      'x-jwt-secret': attackerSecret,
    });

    await expect(guard.canActivate(ctx)).rejects.toThrow(UnauthorizedException);
  });

  it('rejects expired tokens with 401', async () => {
    const expiredToken = await jwtService.signAsync(
      {
        sub: 1,
        email: 'admin@prueba.local',
        role: UserRole.admin,
      },
      { expiresIn: -10 },
    );

    const { ctx } = buildContext({
      authorization: `Bearer ${expiredToken}`,
    });

    await expect(guard.canActivate(ctx)).rejects.toThrow(UnauthorizedException);
  });
});
