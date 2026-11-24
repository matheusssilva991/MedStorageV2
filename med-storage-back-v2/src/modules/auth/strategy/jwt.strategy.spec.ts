import assert from 'node:assert/strict';
import { describe, it, mock } from 'node:test';
import { UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { UserRole } from '../../../enum/userRole.enum';
import { UserService } from '../../user/user.service';
import { JwtStrategy } from './jwt.strategy';

describe('JwtStrategy.validate', () => {
  const sub = '507f1f77bcf86cd799439011';
  const exp = Math.floor(Date.now() / 1_000) + 60;
  const profile = {
    id: sub,
    name: 'Pesquisador de teste',
    role: UserRole.User,
  };

  function setup(sessionUser: typeof profile | null) {
    const findSessionUser = mock.fn(async () => sessionUser);
    const users = { findSessionUser } as unknown as UserService;
    const config = new ConfigService({
      SECRET_KEY: 'chave-de-teste-exclusiva-desta-suite',
    });
    return { strategy: new JwtStrategy(config, users), findSessionUser };
  }

  it('returns the current profile for the token subject', async () => {
    const { strategy, findSessionUser } = setup(profile);
    assert.equal(await strategy.validate({ sub, exp }), profile);
    assert.deepEqual(findSessionUser.mock.calls[0].arguments, [sub]);
  });

  it('rejects an invalid subject or a missing expiration before querying the user', async () => {
    const { strategy, findSessionUser } = setup(profile);
    await assert.rejects(
      strategy.validate({ sub: 'invalid-id', exp }),
      UnauthorizedException,
    );
    await assert.rejects(strategy.validate({ sub }), UnauthorizedException);
    assert.equal(findSessionUser.mock.callCount(), 0);
  });

  it('rejects a token for a user who no longer exists', async () => {
    const { strategy } = setup(null);
    await assert.rejects(
      strategy.validate({ sub, exp }),
      UnauthorizedException,
    );
  });
});
