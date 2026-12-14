import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  ArrayNotEmpty,
  IsArray,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUrl,
  IsUUID,
  MaxLength,
  Min,
} from 'class-validator';
import {
  EmptyStringToUndefined,
  SAFE_URL_OPTIONS,
  TrimString,
} from '../../../common/validation/validation.helpers';
import { uuidSchema } from '../../../docs/api-endpoint';

export class CreateDatabaseDto {
  @TrimString()
  @IsString({ message: 'Nome do banco de imagens deve ser uma string.' })
  @IsNotEmpty({ message: 'Nome do banco de imagens é obrigatório.' })
  @MaxLength(150, {
    message: 'Nome do banco de imagens deve ter no máximo 150 caracteres.',
  })
  @ApiProperty({ maxLength: 150 })
  name: string;

  @IsUUID('4', { message: 'Tipo de exame deve ser um UUID válido.' })
  @IsNotEmpty({ message: 'Tipo de exame é obrigatório.' })
  @ApiProperty(uuidSchema)
  examTypeId: string;

  @TrimString()
  @IsString({ message: 'Descrição deve ser uma string.' })
  @IsNotEmpty({ message: 'Descrição é obrigatória.' })
  @MaxLength(2000, {
    message: 'Descrição deve ter no máximo 2000 caracteres.',
  })
  @ApiProperty({ maxLength: 2000 })
  description: string;

  @IsArray({ message: 'Qualidade da imagem deve ser um array.' })
  @ArrayNotEmpty({ message: 'Informe pelo menos uma qualidade de imagem.' })
  @IsInt({ each: true, message: 'Cada qualidade deve ser um número inteiro.' })
  @Min(0, { each: true, message: 'Qualidade deve ser maior ou igual a zero.' })
  @ApiProperty({ type: [Number], minItems: 1, example: [1, 2] })
  imageQuality: number[];

  @IsUUID('4', { message: 'Tipo de imagem deve ser um UUID válido.' })
  @IsNotEmpty({ message: 'Tipo de imagem é obrigatório.' })
  @ApiProperty(uuidSchema)
  imageTypeId: string;

  @EmptyStringToUndefined()
  @IsOptional()
  @IsUrl(SAFE_URL_OPTIONS, {
    message: 'URL deve usar o protocolo HTTP ou HTTPS.',
  })
  @MaxLength(500, { message: 'URL deve ter no máximo 500 caracteres.' })
  @ApiPropertyOptional({ maxLength: 500 })
  url?: string;

  @IsOptional()
  @TrimString()
  @IsString({ message: 'Caminho do banco de imagens deve ser uma string.' })
  @MaxLength(500, { message: 'Caminho deve ter no máximo 500 caracteres.' })
  @ApiPropertyOptional({ maxLength: 500 })
  path?: string;
}
