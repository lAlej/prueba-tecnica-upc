import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { UserRole } from '@prisma/client';
import { RolesGuard } from './roles.guard';

describe('RolesGuard', () => {
  let reflector: Reflector;
  let guard: RolesGuard;

  beforeEach(() => {
    reflector = new Reflector();
    guard = new RolesGuard(reflector);
  });

  const buildContext = (role?: UserRole) =>
    ({
      getHandler: () => jest.fn(),
      getClass: () => jest.fn(),
      switchToHttp: () => ({
        getRequest: () => ({
          user: role ? { sub: 1, email: 'test@prueba.local', role } : undefined,
        }),
      }),
    }) as unknown as ExecutionContext;

  it('allows access when no @Roles metadata is required', () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(undefined);

    expect(guard.canActivate(buildContext(UserRole.manager))).toBe(true);
  });

  it('allows admin on admin-only routes', () => {
    jest
      .spyOn(reflector, 'getAllAndOverride')
      .mockReturnValue([UserRole.admin]);

    expect(guard.canActivate(buildContext(UserRole.admin))).toBe(true);
  });

  it('throws 403 Forbidden when manager tries to access admin-only route', () => {
    jest
      .spyOn(reflector, 'getAllAndOverride')
      .mockReturnValue([UserRole.admin]);

    expect(() => guard.canActivate(buildContext(UserRole.manager))).toThrow(
      ForbiddenException,
    );
  });

  it('allows manager on read routes shared with admin', () => {
    jest
      .spyOn(reflector, 'getAllAndOverride')
      .mockReturnValue([UserRole.admin, UserRole.manager]);

    expect(guard.canActivate(buildContext(UserRole.manager))).toBe(true);
  });
});
