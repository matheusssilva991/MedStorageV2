import { ApiProperty } from '@nestjs/swagger';
import { objectIdSchema } from '../../../docs/api-endpoint';
import { IsMongoId, IsNotEmpty } from 'class-validator';
import { Types } from 'mongoose';

export class CreateUserBySolicitationDto {
  @IsMongoId({ message: 'ID da solicitação é inválido.' })
  @IsNotEmpty({ message: 'ID da solicitação é obrigatório.' })
  @ApiProperty(objectIdSchema)
  solicitationId: Types.ObjectId;
}
