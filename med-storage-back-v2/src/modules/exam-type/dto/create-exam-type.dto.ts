import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';
import { TrimString } from '../../../common/validation/validation.helpers';

export class CreateExamTypeDto {
  @TrimString()
  @IsString({ message: 'Nome do tipo de exame deve ser uma string.' })
  @IsNotEmpty({ message: 'Nome do tipo de exame é obrigatório.' })
  @MaxLength(150, {
    message: 'Nome do tipo de exame deve ter no máximo 150 caracteres.',
  })
  @ApiProperty({ maxLength: 150 })
  name: string;
}
