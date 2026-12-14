import assert from 'node:assert/strict';
import { before, describe, it, mock } from 'node:test';
import { BadRequestException, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { UserRole } from '../../common/enums/user-role.enum';
import type { PrismaService } from '../../prisma/prisma.service';
import type { AuditService } from '../audit/audit.service';
import type { UserService } from '../user/user.service';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  const email = 'pesquisador@example.test';
  const password = 'Senha-ficticia@42';
  const id = '550e8400-e29b-41d4-a716-446655440000';
  let passwordHash: string;

  before(async () => {
    passwordHash = await bcrypt.hash(password, 4);
  });

  function setup(overrides: {
    user?: Record<string, unknown> | null;
    refreshRecord?: Record<string, unknown> | null;
  } = {}) {
    const userRecord =
      overrides.user === undefined
        ? {
            id,
            name: 'Pesquisador',
            email,
            role: UserRole.user,
            institution: 'Inst',
            country: 'Brasil',
            city: null,
            lattes: null,
            tokenVersion: 1,
            passwordHash,
          }
        : overrides.user;

    const findCredentialsByEmail = mock.fn(async () => userRecord);
    const userService = { findCredentialsByEmail } as unknown as UserService;
    const auditLog = mock.fn(async () => {});
    const auditService = { log: auditLog } as unknown as AuditService;

    const refreshCreate = mock.fn(async () => ({ id: 'rt-new' }));
    const refreshUpdate = mock.fn(async () => ({}));
    const refreshUpdateMany = mock.fn(async () => ({ count: 1 }));
    const refreshFindUnique = mock.fn(async () => overrides.refreshRecord ?? null);
    const userUpdate = mock.fn(async () => ({
      id,
      name: 'Pesquisador',
      email,
      role: UserRole.user,
      institution: 'Inst',
      country: 'Brasil',
      city: null,
      lattes: null,
      tokenVersion: 2,
    }));
    const userFindUnique = mock.fn(async () =>
      userRecord ? { id, email, passwordHash } : null,
    );

    const tx = {
      refreshToken: {
        update: refreshUpdate,
        create: refreshCreate,
        updateMany: refreshUpdateMany,
      },
      user: { update: userUpdate },
    };

    const prisma = {
      refreshToken: {
        create: refreshCreate,
        update: refreshUpdate,
        updateMany: refreshUpdateMany,
        findUnique: refreshFindUnique,
      },
      user: {
        update: userUpdate,
        findUnique: userFindUnique,
      },
      $transaction: async (input: unknown) => {
        if (typeof input === 'function') {
          return input(tx);
        }
        return Promise.all(input as Promise<unknown>[]);
      },
    } as unknown as PrismaService;

    const jwt = new JwtService({
      secret: 'chave-de-teste-exclusiva-desta-suite',
      signOptions: { expiresIn: 60 },
    });
    const config = new ConfigService({ REFRESH_TOKEN_EXPIRATION_DAYS: 7 });

    return {
      service: new AuthService(prisma, userService, jwt, config, auditService),
      jwt,
      refreshCreate,
      refreshUpdateMany,
      userUpdate,
      auditLog,
    };
  }

  it('issues accessToken with sub/tv claims and persists hashed refreshToken on login', async () => {
    const { service, jwt, refreshCreate, auditLog } = setup();
    const result = await service.login('  PESQUISADOR@example.test ', password);

    const claims = await jwt.verifyAsync<{ sub: string; tv: number }>(
      result.accessToken,
    );
    assert.equal(claims.sub, id);
    assert.equal(claims.tv, 1);
    assert.ok(result.refreshToken.length >= 64);
    assert.equal(refreshCreate.mock.callCount(), 1);
    assert.equal(auditLog.mock.callCount(), 1);
    assert.equal(
      (result.user as Record<string, unknown>).passwordHash,
      undefined,
    );
  });

  it('rejects wrong password or missing user with identical error and logs failure', async () => {
    const wrongPass = setup();
    await assert.rejects(wrongPass.service.login(email, 'errada'), UnauthorizedException);
    assert.equal(wrongPass.auditLog.mock.callCount(), 1);

    const missingUser = setup({ user: null });
    await assert.rejects(
      missingUser.service.login(email, password),
      UnauthorizedException,
    );
    assert.equal(missingUser.auditLog.mock.callCount(), 1);
  });

  it('rotates valid refresh tokens and invalidates all sessions on reuse detection', async () => {
    const validRefresh = setup({
      refreshRecord: {
        id: 'rt-1',
        userId: id,
        revokedAt: null,
        expiresAt: new Date(Date.now() + 60_000),
        user: {
          id,
          name: 'Pesquisador',
          email,
          role: UserRole.user,
          institution: 'Inst',
          country: 'Brasil',
          city: null,
          lattes: null,
          tokenVersion: 1,
        },
      },
    });
    const rotated = await validRefresh.service.refresh('raw-token');
    assert.ok(rotated.accessToken);
    assert.ok(rotated.refreshToken);
    assert.equal(validRefresh.refreshCreate.mock.callCount(), 1);

    const reusedRefresh = setup({
      refreshRecord: {
        id: 'rt-1',
        userId: id,
        revokedAt: new Date(),
        expiresAt: new Date(Date.now() + 60_000),
        user: {
          id,
          name: 'Pesquisador',
          email,
          role: UserRole.user,
          institution: 'Inst',
          country: 'Brasil',
          city: null,
          lattes: null,
          tokenVersion: 1,
        },
      },
    });
    await assert.rejects(
      reusedRefresh.service.refresh('reused-token'),
      UnauthorizedException,
    );
    assert.equal(reusedRefresh.refreshUpdateMany.mock.callCount(), 1);
    assert.equal(reusedRefresh.userUpdate.mock.callCount(), 1);
  });

  it('rejects reusing the same password on changePassword and rotates tokens when valid', async () => {
    const { service, refreshUpdateMany, userUpdate } = setup();
    const actor = {
      id,
      name: 'Pesquisador',
      email,
      role: UserRole.user,
      institution: 'Inst',
      country: 'Brasil',
      city: null,
      lattes: null,
    };

    await assert.rejects(
      service.changePassword(actor, password, password),
      BadRequestException,
    );

    const changed = await service.changePassword(
      actor,
      password,
      'NovaSenha@99',
    );
    assert.ok(changed.accessToken);
    assert.ok(changed.refreshToken);
    assert.equal(refreshUpdateMany.mock.callCount(), 1);
    assert.equal(userUpdate.mock.callCount(), 1);
  });
});
