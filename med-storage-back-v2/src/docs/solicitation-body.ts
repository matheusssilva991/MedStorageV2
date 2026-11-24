import { applyDecorators } from '@nestjs/common';
import {
  ApiBody,
  ApiExtraModels,
  ApiProperty,
  getSchemaPath,
} from '@nestjs/swagger';
import { SolicitationType } from '../enum/solicitationType.enum';
import { CreatePublicUserDto } from '../modules/user/dto/create-public-user.dto';
import { DatabaseRequestData } from './api-responses';
import { objectIdSchema } from './api-endpoint';

class UserSolicitationInput {
  @ApiProperty({ enum: [SolicitationType.NewUser] })
  type: SolicitationType.NewUser;

  @ApiProperty({ type: CreatePublicUserDto })
  data: CreatePublicUserDto;
}

class DatabaseSolicitationInput {
  @ApiProperty({ enum: [SolicitationType.NewDatabase] })
  type: SolicitationType.NewDatabase;

  @ApiProperty({ type: DatabaseRequestData })
  data: DatabaseRequestData;
}

export function ApiSolicitationBody() {
  return applyDecorators(
    ApiExtraModels(UserSolicitationInput, DatabaseSolicitationInput),
    ApiBody({
      schema: {
        oneOf: [
          { $ref: getSchemaPath(UserSolicitationInput) },
          { $ref: getSchemaPath(DatabaseSolicitationInput) },
        ],
        discriminator: {
          propertyName: 'type',
          mapping: {
            [SolicitationType.NewUser]: getSchemaPath(UserSolicitationInput),
            [SolicitationType.NewDatabase]: getSchemaPath(
              DatabaseSolicitationInput,
            ),
          },
        },
      },
      examples: {
        newUser: {
          summary: 'Cadastro de pesquisador',
          value: {
            type: SolicitationType.NewUser,
            data: {
              name: 'Pesquisador de exemplo',
              email: 'pesquisador@example.test',
              password: 'Exemplo@123',
              institution: 'Instituto de exemplo',
              country: 'Brasil',
            },
          },
        },
        newDatabase: {
          summary: 'Cadastro de banco de imagens',
          value: {
            type: SolicitationType.NewDatabase,
            data: {
              name: 'Banco de exemplo',
              description: 'Catálogo de demonstração',
              examType: objectIdSchema.example,
              imageType: '507f1f77bcf86cd799439012',
              imageQuality: [1, 2],
            },
          },
        },
      },
    }),
  );
}
