import assert from 'node:assert/strict';
import { before, describe, it, mock } from 'node:test';
import { UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { UserService } from '../user/user.service';
import { AuthService } from './auth.service';

describe('AuthService.login', () => {
  const email = 'pesquisador@example.test';
  const password = 'Senha-ficticia@42';
  const id = '507f1f77bcf86cd799439011';
  let passwordHash: string;

  before(async () => {
    passwordHash = await bcrypt.hash(password, 4);
  });

  function setup(user: { id: string; password: string } | null) {
    const findCredentials = mock.fn(async () => user);
    const users = { findCredentials } as unknown as UserService;
    const jwt = new JwtService({
      secret: 'chave-de-teste-exclusiva-desta-suite',
      signOptions: { expiresIn: 60 },
    });
    return { service: new AuthService(users, jwt), findCredentials, jwt };
  }

  it('emits a signed token with the user ID and an expiration', async () => {
    const { service, findCredentials, jwt } = setup({
      id,
      password: passwordHash,
    });
    const result = await service.login(email, password);
    const claims = await jwt.verifyAsync<{
      sub: string;
      iat: number;
      exp: number;
    }>(result.accessToken);
    assert.deepEqual(findCredentials.mock.calls[0].arguments, [email]);
    assert.deepEqual(Object.keys(result), ['accessToken']);
    assert.deepEqual(Object.keys(claims).sort(), ['exp', 'iat', 'sub']);
    assert.equal(claims.sub, id);
    assert.equal(claims.exp - claims.iat, 60);
  });

  it('rejects a wrong password', async () => {
    const { service } = setup({ id, password: passwordHash });
    await assert.rejects(service.login(email, 'senha-incorreta'), {
      name: UnauthorizedException.name,
      message: 'E-mail ou senha incorretos.',
    });
  });

  it('rejects a missing account with the same credentials error', async () => {
    const { service } = setup(null);
    await assert.rejects(service.login(email, password), {
      name: UnauthorizedException.name,
      message: 'E-mail ou senha incorretos.',
    });
  });
});
