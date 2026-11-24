import {
  ApiHideProperty,
  ApiProperty,
  ApiPropertyOptional,
} from '@nestjs/swagger';
import {
  IsArray,
  IsEmpty,
  IsNotEmpty,
  IsOptional,
  IsString,
} from 'class-validator';

export class CreateImageTypeDto {
  @IsString({ message: 'Nome do tipo de imagem deve ser uma string.' })
  @IsNotEmpty({ message: 'Nome do tipo de imagem é obrigatório.' })
  @ApiProperty()
  name: string;

  @IsString({ message: 'Descrição deve ser uma string.' })
  @IsNotEmpty({ message: 'Descrição é obrigatória.' })
  @ApiProperty()
  description: string;

  @IsArray({ message: 'Dados obrigatórios é um array.' })
  @IsNotEmpty({ message: 'Dados obrigatórios não pode ser vázio.' })
  @ApiProperty({ type: [String], example: ['filename'] })
  requiredData: Array<string>;

  @IsArray({ message: 'Dados opcionais é um array.' })
  @IsOptional({ message: 'Dados opcionais é opcional.' })
  @ApiPropertyOptional({ type: [String] })
  optionalData: Array<string>;

  @IsEmpty({ message: 'Data de criação é gerada automaticamente.' })
  @ApiHideProperty()
  createdAt: Date;

  @IsEmpty({ message: 'Data de atualização é gerada automaticamente.' })
  @ApiHideProperty()
  updatedAt: Date;
}
