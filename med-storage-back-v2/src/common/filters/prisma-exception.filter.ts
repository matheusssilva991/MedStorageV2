import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpStatus,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { Response } from 'express';

@Catch(Prisma.PrismaClientKnownRequestError)
export class PrismaExceptionFilter implements ExceptionFilter {
  catch(exception: Prisma.PrismaClientKnownRequestError, host: ArgumentsHost) {
    const response = host.switchToHttp().getResponse<Response>();

    let statusCode = HttpStatus.BAD_REQUEST;
    let message = 'Erro ao processar operação no banco de dados.';
    let error = 'Bad Request';

    switch (exception.code) {
      case 'P2002':
        statusCode = HttpStatus.CONFLICT;
        error = 'Conflict';
        message = 'Já existe um registro cadastrado com este valor único.';
        break;
      case 'P2003':
        statusCode = HttpStatus.CONFLICT;
        error = 'Conflict';
        message =
          'Não foi possível concluir a operação pois há registros vinculados.';
        break;
      case 'P2025':
        statusCode = HttpStatus.NOT_FOUND;
        error = 'Not Found';
        message = 'Registro não encontrado.';
        break;
      default:
        break;
    }

    response.status(statusCode).json({
      statusCode,
      message,
      error,
    });
  }
}
