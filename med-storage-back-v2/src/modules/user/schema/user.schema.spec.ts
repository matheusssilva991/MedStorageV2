import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { model } from 'mongoose';
import { UserRole } from '../../../enum/userRole.enum';
import { User, UserSchema } from './user.schema';

describe('User serialization', () => {
  it('omits the password hash even when it is loaded on the document', () => {
    const TestUser = model<User>('UnitUserSerialization', UserSchema);
    const user = new TestUser({
      name: 'Pesquisador Teste',
      password: 'hash-de-exemplo',
      email: 'pesquisador@example.test',
      institution: 'Instituto Teste',
      country: 'Brasil',
      role: UserRole.User,
    });

    assert.equal(user.password, 'hash-de-exemplo');
    const serialized = user.toJSON();
    assert.equal(serialized.role, UserRole.User);
    assert.ok(!('password' in serialized));
    assert.equal(UserSchema.path('password').options.select, false);
  });
});
