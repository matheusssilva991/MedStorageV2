import { applyDecorators, HttpStatus, Type } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiExtension,
  ApiOperation,
  ApiParam,
  ApiProperty,
  ApiResponse,
} from '@nestjs/swagger';
import { UserRole } from '../enum/userRole.enum';

export const objectIdSchema = {
  type: 'string',
  pattern: '^[a-fA-F0-9]{24}$',
  example: '507f1f77bcf86cd799439011',
} as const;

class ApiError {
  @ApiProperty()
  statusCode: number;

  @ApiProperty({
    oneOf: [{ type: 'string' }, { type: 'array', items: { type: 'string' } }],
  })
  message: string | string[];

  @ApiProperty({ required: false })
  error?: string;
}

type ErrorResponses = Partial<Record<HttpStatus, string>>;

function documentErrors(errors: ErrorResponses) {
  return Object.entries(errors).map(([status, description]) =>
    ApiResponse({ status: Number(status), description, type: ApiError }),
  );
}

export function ApiEndpoint(
  summary: string,
  response: Type<unknown>,
  options: {
    description?: string;
    created?: boolean;
    array?: boolean;
    id?: boolean;
    errors?: ErrorResponses;
  } = {},
) {
  const decorators = [
    ApiOperation({ summary, description: options.description }),
    ApiResponse({
      status: options.created ? HttpStatus.CREATED : HttpStatus.OK,
      type: response,
      isArray: options.array,
    }),
    ...documentErrors({
      ...(options.id && {
        [HttpStatus.BAD_REQUEST]: 'Identificador ou dados inválidos.',
      }),
      ...options.errors,
    }),
  ];

  if (options.id) {
    decorators.push(
      ApiParam({ name: 'id', required: true, schema: objectIdSchema }),
    );
  }

  return applyDecorators(...decorators);
}

export function ApiAuthenticated(roles: UserRole[] = []) {
  return applyDecorators(
    ApiBearerAuth(),
    ...documentErrors({
      [HttpStatus.UNAUTHORIZED]: 'Token ausente, inválido ou expirado.',
      ...(roles.length && {
        [HttpStatus.FORBIDDEN]: 'Usuário sem permissão para esta operação.',
      }),
    }),
    ...(roles.length ? [ApiExtension('x-roles', roles)] : []),
  );
}
