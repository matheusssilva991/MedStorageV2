import {
  BadRequestException,
  createParamDecorator,
  ExecutionContext,
} from '@nestjs/common';
import { isUUID } from 'class-validator';
import type { Request } from 'express';

export const ParamUUID = createParamDecorator(
  (paramName = 'id', context: ExecutionContext): string => {
    const request = context.switchToHttp().getRequest<Request>();
    const rawValue = request.params?.[paramName];
    const id = Array.isArray(rawValue) ? rawValue[0] : rawValue;

    if (typeof id !== 'string' || !isUUID(id)) {
      throw new BadRequestException('Identificador inválido.');
    }

    return id;
  },
);
