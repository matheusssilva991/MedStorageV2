import assert from 'node:assert/strict';
import { describe, it, mock } from 'node:test';
import { UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { UserRole } from '../../../common/enums/user-role.enum';
import type { UserService } from '../../user/user.service';
import { JwtStrategy } from './jwt.strategy';

describe('JwtStrategy.validate', () => {
  const sub = '550e8400-e29b-41d4-a716-446655440000';
  const exp = Math.floor(Date.now() / 1_000) + 60;
  const dbProfile = {
    id: sub,
    name: 'Pesquisador de teste',
    email: 'pesquisador@example.test',
    role: UserRole.user,
    institution: 'Inst',
    country: 'Brasil',
    city: null,
    lattes: null,
    tokenVersion: 3,
  };

  function setup(sessionUser: typeof dbProfile | null) {
    const findSessionUser = mock.fn(async () => sessionUser);
    const users = { findSessionUser } as unknown as UserService;
    const config = new ConfigService({
      SECRET_KEY: 'chave-de-teste-exclusiva-desta-suite',
    });
    return { strategy: new JwtStrategy(config, users), findSessionUser };
  }

  it('returns the current session profile when tokenVersion matches', async () => {
    const { strategy, findSessionUser } = setup(dbProfile);
    const result = await strategy.validate({ sub, tv: 3, exp });
    assert.deepEqual(result, {
      id: sub,
      name: dbProfile.name,
      email: dbProfile.email,
      role: dbProfile.role,
      institution: dbProfile.institution,
      country: dbProfile.country,
      city: null,
      lattes: null,
    });
    assert.deepEqual(findSessionUser.mock.calls[0].arguments, [sub]);
  });

  it('rejects invalid UUID, missing tokenVersion, or missing expiration before querying DB', async () => {
    const { strategy, findSessionUser } = setup(dbProfile);
    await assert.rejects(
      strategy.validate({ sub: 'invalid-id', tv: 3, exp }),
      UnauthorizedException,
    );
    await assert.rejects(
      strategy.validate({ sub, exp }),
      UnauthorizedException,
    );
    await assert.rejects(
      strategy.validate({ sub, tv: 3 }),
      UnauthorizedException,
    );
    assert.equal(findSessionUser.mock.callCount(), 0);
  });

  it('rejects when user is missing or tokenVersion was incremented', async () => {
    const missing = setup(null);
    await assert.rejects(
      missing.strategy.validate({ sub, tv: 3, exp }),
      UnauthorizedException,
    );

    const stale = setup(dbProfile);
    await assert.rejects(
      stale.strategy.validate({ sub, tv: 2, exp }),
      UnauthorizedException,
    );
  });
});
