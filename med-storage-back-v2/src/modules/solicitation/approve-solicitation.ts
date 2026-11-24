import { BadRequestException, NotFoundException } from '@nestjs/common';
import { ClientSession, Connection, Model, Types } from 'mongoose';
import { SolicitationStatus } from '../../enum/solicitationStatus.enum';
import { SolicitationType } from '../../enum/solicitationType.enum';
import { Solicitation } from './schema/solicitation.schema';

export function approveSolicitation<Result>(
  connection: Connection,
  model: Model<Solicitation>,
  id: Types.ObjectId,
  type: SolicitationType,
  create: (
    data: Record<string, unknown>,
    session: ClientSession,
  ) => Promise<Result>,
): Promise<Result> {
  return connection.transaction(async (session) => {
    const solicitation = await model
      .findOneAndUpdate(
        { _id: id, type, status: SolicitationStatus.Pending },
        { $set: { status: SolicitationStatus.Aproved } },
        { session },
      )
      .exec();

    if (!solicitation) {
      const existing = await model.findById(id).session(session).exec();
      if (!existing) throw new NotFoundException('Solicitação não encontrada.');
      if (existing.type !== type)
        throw new BadRequestException('Tipo de solicitação inválido.');
      throw new BadRequestException('Solicitação já atendida.');
    }

    return create(solicitation.data, session);
  });
}
