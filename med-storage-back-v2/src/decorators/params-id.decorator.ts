import {
  BadRequestException,
  ExecutionContext,
  createParamDecorator,
} from '@nestjs/common';
import { Types, isObjectIdOrHexString } from 'mongoose';

export const ParamID = createParamDecorator(
  (_data: unknown, context: ExecutionContext) => {
    const request = context.switchToHttp().getRequest();
    const id = request.params.id;

    if (!isObjectIdOrHexString(id)) {
      throw new BadRequestException('ID inválido');
    }

    const objectId = new Types.ObjectId(id);

    return objectId;
  },
);
