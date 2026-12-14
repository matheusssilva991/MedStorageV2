import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';
import { TrimString } from '../../../common/validation/validation.helpers';

export class RejectSolicitationDto {
  @TrimString()
  @IsString({ message: 'Justificativa deve ser uma string.' })
  @IsNotEmpty({ message: 'Informe a justificativa da rejeição.' })
  @MaxLength(1000, {
    message: 'Justificativa deve ter no máximo 1000 caracteres.',
  })
  @ApiProperty({ maxLength: 1000 })
  reviewNote: string;
}
