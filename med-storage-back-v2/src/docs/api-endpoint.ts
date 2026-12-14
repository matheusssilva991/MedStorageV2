import { applyDecorators, HttpStatus, Type } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiExtension,
  ApiOperation,
  ApiParam,
  ApiProperty,
  ApiResponse,
} from '@nestjs/swagger';
import { UserRole } from '../common/enums/user-role.enum';

export const uuidSchema = {
  type: 'string',
  format: 'uuid',
  example: '550e8400-e29b-41d4-a716-446655440000',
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
  response?: Type<unknown>,
  options: {
    description?: string;
    created?: boolean;
    array?: boolean;
    id?: boolean | string;
    errors?: ErrorResponses;
  } = {},
) {
  const decorators = [
    ApiOperation({ summary, description: options.description }),
    ...(response
      ? [
          ApiResponse({
            status: options.created ? HttpStatus.CREATED : HttpStatus.OK,
            type: response,
            isArray: options.array,
          }),
        ]
      : [
          ApiResponse({
            status: options.created ? HttpStatus.CREATED : HttpStatus.OK,
          }),
        ]),
    ...documentErrors({
      ...(options.id && {
        [HttpStatus.BAD_REQUEST]: 'Identificador ou dados inválidos.',
      }),
      ...options.errors,
    }),
  ];

  if (options.id) {
    decorators.push(
      ApiParam({
        name: typeof options.id === 'string' ? options.id : 'id',
        required: true,
        schema: uuidSchema,
      }),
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
