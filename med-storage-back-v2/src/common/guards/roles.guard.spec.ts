import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  ExecutionContext,
  ForbiddenException,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ROLES_KEY } from '../decorators/roles.decorator';
import { UserRole } from '../enums/user-role.enum';
import { RolesGuard } from './roles.guard';

function makeContext(role?: UserRole, requiredRoles?: UserRole[]) {
  const reflector = new Reflector();
  const handler = () => {};
  const controller = class {};

  if (requiredRoles) {
    Reflect.defineMetadata(ROLES_KEY, requiredRoles, handler);
  }

  const context = {
    getHandler: () => handler,
    getClass: () => controller,
    switchToHttp: () => ({
      getRequest: () => ({ user: role ? { id: 'u1', role } : undefined }),
    }),
  } as unknown as ExecutionContext;

  return { guard: new RolesGuard(reflector), context };
}

describe('RolesGuard', () => {
  it('allows access when no roles metadata is defined', () => {
    const { guard, context } = makeContext(undefined, undefined);
    assert.equal(guard.canActivate(context), true);
  });

  it('rejects unauthenticated requests when roles are required', () => {
    const { guard, context } = makeContext(undefined, [UserRole.admin]);
    assert.throws(() => guard.canActivate(context), UnauthorizedException);
  });

  it('rejects authenticated users without a matching role', () => {
    const { guard, context } = makeContext(UserRole.user, [UserRole.admin]);
    assert.throws(() => guard.canActivate(context), ForbiddenException);
  });

  it('allows authenticated users with an allowed role', () => {
    const { guard, context } = makeContext(UserRole.admin, [UserRole.admin]);
    assert.equal(guard.canActivate(context), true);
  });
});
