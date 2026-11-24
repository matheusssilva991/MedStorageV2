import {
  ApiHideProperty,
  ApiProperty,
  ApiPropertyOptional,
} from '@nestjs/swagger';
import { objectIdSchema } from '../../../docs/api-endpoint';
import {
  ArrayNotEmpty,
  IsArray,
  IsNumber,
  IsEmpty,
  IsMongoId,
  IsNotEmpty,
  IsOptional,
  IsString,
} from 'class-validator';
import { Types } from 'mongoose';

export class CreateDatabaseDto {
  @IsString({ message: 'Nome do banco de imagens deve ser uma string.' })
  @IsNotEmpty({ message: 'Nome do banco de imagens é obrigatório.' })
  @ApiProperty()
  name: string;

  @IsMongoId({ message: 'Tipo de exame deve ser um id válido.' })
  @IsNotEmpty({ message: 'Tipo de exame é obrigatório.' })
  @ApiProperty(objectIdSchema)
  examType: Types.ObjectId;

  @IsString({ message: 'Descrição deve ser uma string.' })
  @IsNotEmpty({ message: 'Descrição é obrigatória.' })
  @ApiProperty()
  description: string;

  @IsArray({ message: 'Qualidade da imagem deve ser um array.' })
  @ArrayNotEmpty({ message: 'Qualidades das imagens é obrigatório.' })
  @IsNumber({}, { each: true })
  @ApiProperty({ type: [Number], minItems: 1, example: [1, 2] })
  imageQuality: Array<number>;

  @IsMongoId({ message: 'Tipo de imagem deve ser um id válido.' })
  @IsNotEmpty({ message: 'Tipo de imagem é obrigatório.' })
  @ApiProperty(objectIdSchema)
  imageType: Types.ObjectId;

  @IsString({ message: 'Url deve ser uma string.' })
  @IsOptional({ message: 'Url é opcional.' })
  @ApiPropertyOptional()
  url: string;

  @IsString({ message: 'Caminho do banco de imagens deve ser uma string.' })
  @IsOptional({ message: 'Caminho do banco de imagens é opcional.' })
  @ApiPropertyOptional()
  path: string;

  @IsEmpty({ message: 'As imagens é vazio.' })
  @ApiHideProperty()
  images: Array<object>;

  @IsEmpty({ message: 'Data de criação é gerada automaticamente.' })
  @ApiHideProperty()
  createdAt: Date;

  @IsEmpty({ message: 'Data de atualização é gerada automaticamente.' })
  @ApiHideProperty()
  updatedAt: Date;
}
