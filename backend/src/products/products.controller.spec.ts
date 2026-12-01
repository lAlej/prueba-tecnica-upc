import { Reflector } from '@nestjs/core';
import { UserRole } from '@prisma/client';
import { ROLES_KEY } from '../auth/decorators/roles.decorator';
import { ProductsController } from './products.controller';

describe('ProductsController RBAC metadata', () => {
  const reflector = new Reflector();

  const getMethodRoles = (methodName: keyof ProductsController) =>
    reflector.get<UserRole[]>(
      ROLES_KEY,
      ProductsController.prototype[methodName],
    );

  it('allows admin and manager on read endpoints (GET)', () => {
    expect(getMethodRoles('findAll')).toEqual([
      UserRole.admin,
      UserRole.manager,
    ]);
    expect(getMethodRoles('findOne')).toEqual([
      UserRole.admin,
      UserRole.manager,
    ]);
  });

  it('restricts create, update, replace and delete strictly to admin', () => {
    expect(getMethodRoles('create')).toEqual([UserRole.admin]);
    expect(getMethodRoles('update')).toEqual([UserRole.admin]);
    expect(getMethodRoles('replace')).toEqual([UserRole.admin]);
    expect(getMethodRoles('remove')).toEqual([UserRole.admin]);
  });
});
