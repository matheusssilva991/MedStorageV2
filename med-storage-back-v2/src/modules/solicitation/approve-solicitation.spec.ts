import assert from 'node:assert/strict';
import { describe, it, mock } from 'node:test';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { ClientSession, Connection, Model, Types } from 'mongoose';
import { SolicitationStatus } from '../../enum/solicitationStatus.enum';
import { SolicitationType } from '../../enum/solicitationType.enum';
import { approveSolicitation } from './approve-solicitation';
import { Solicitation } from './schema/solicitation.schema';

describe('approveSolicitation', () => {
  const id = new Types.ObjectId();
  const type = SolicitationType.NewDatabase;
  const data = { name: 'Banco de teste' };

  function setup(
    updated: { data: typeof data } | null,
    existing?: { type: SolicitationType },
  ) {
    const session = {} as ClientSession;
    const transaction = mock.fn(
      async (run: (session: ClientSession) => Promise<unknown>) => run(session),
    );
    const findOneAndUpdate = mock.fn(() => ({ exec: async () => updated }));
    const withSession = mock.fn(() => ({ exec: async () => existing }));
    const findById = mock.fn(() => ({ session: withSession }));
    const model = {
      findOneAndUpdate,
      findById,
    } as unknown as Model<Solicitation>;
    const connection = { transaction } as unknown as Connection;
    const create = mock.fn(async () => 'created');

    return {
      session,
      findOneAndUpdate,
      withSession,
      findById,
      create,
      approve: () => approveSolicitation(connection, model, id, type, create),
    };
  }

  it('updates only a pending request and creates the record in the same session', async () => {
    const fixture = setup({ data });
    assert.equal(await fixture.approve(), 'created');
    assert.deepEqual(fixture.findOneAndUpdate.mock.calls[0].arguments, [
      { _id: id, type, status: SolicitationStatus.Pending },
      { $set: { status: SolicitationStatus.Aproved } },
      { session: fixture.session },
    ]);
    assert.deepEqual(fixture.create.mock.calls[0].arguments, [
      data,
      fixture.session,
    ]);
    assert.equal(fixture.findById.mock.callCount(), 0);
  });

  it('reports a missing request', async () => {
    const fixture = setup(null);
    await assert.rejects(fixture.approve(), NotFoundException);
    assert.deepEqual(fixture.findById.mock.calls[0].arguments, [id]);
    assert.deepEqual(fixture.withSession.mock.calls[0].arguments, [
      fixture.session,
    ]);
    assert.equal(fixture.create.mock.callCount(), 0);
  });

  it('reports a request of the wrong type', async () => {
    const fixture = setup(null, { type: SolicitationType.NewUser });
    await assert.rejects(fixture.approve(), {
      name: BadRequestException.name,
      message: 'Tipo de solicitação inválido.',
    });
    assert.equal(fixture.create.mock.callCount(), 0);
  });

  it('reports a previously processed request', async () => {
    const fixture = setup(null, { type });
    await assert.rejects(fixture.approve(), {
      name: BadRequestException.name,
      message: 'Solicitação já atendida.',
    });
    assert.equal(fixture.create.mock.callCount(), 0);
  });

  it('propagates a creation failure so the transaction can roll back', async () => {
    const fixture = setup({ data });
    const error = new Error('Falha de gravação');
    fixture.create.mock.mockImplementationOnce(async () => {
      throw error;
    });
    await assert.rejects(fixture.approve(), (received) => received === error);
  });
});
