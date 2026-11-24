import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  ExecutionContext,
  ForbiddenException,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Roles } from '../decorators/role.decorator';
import { UserRole } from '../enum/userRole.enum';
import { RolesGuard } from './role.guard';

describe('RolesGuard', () => {
  class Controller {
    list() {}
    @Roles(UserRole.Admin)
    manage() {}
    @Roles(UserRole.Admin, UserRole.User)
    read() {}
  }

  const guard = new RolesGuard(new Reflector());

  function request(handler: keyof Controller, role?: UserRole) {
    return {
      getHandler: () => Controller.prototype[handler],
      getClass: () => Controller,
      switchToHttp: () => ({
        getRequest: () => ({ user: role ? { role } : undefined }),
      }),
    } as unknown as ExecutionContext;
  }

  it('allows a route with no role restrictions', () => {
    assert.equal(guard.canActivate(request('list')), true);
  });

  it('allows either role when the route grants access to both', () => {
    assert.equal(guard.canActivate(request('read', UserRole.Admin)), true);
    assert.equal(guard.canActivate(request('read', UserRole.User)), true);
  });

  it('returns forbidden for a researcher on an administrator route', () => {
    assert.throws(
      () => guard.canActivate(request('manage', UserRole.User)),
      ForbiddenException,
    );
  });

  it('returns unauthorized when a protected request has no user', () => {
    assert.throws(
      () => guard.canActivate(request('manage')),
      UnauthorizedException,
    );
  });
});
