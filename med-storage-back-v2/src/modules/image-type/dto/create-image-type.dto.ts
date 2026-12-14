import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import { TrimString } from '../../../common/validation/validation.helpers';

function normalizeStringArray(value: unknown): unknown {
  if (!Array.isArray(value)) return value;
  const result: string[] = [];
  const seen = new Set<string>();
  for (const item of value) {
    if (typeof item !== 'string') return value;
    const trimmed = item.trim();
    if (!trimmed || seen.has(trimmed)) continue;
    seen.add(trimmed);
    result.push(trimmed);
  }
  return result;
}

export class CreateImageTypeDto {
  @TrimString()
  @IsString({ message: 'Nome do tipo de imagem deve ser uma string.' })
  @IsNotEmpty({ message: 'Nome do tipo de imagem é obrigatório.' })
  @MaxLength(150, {
    message: 'Nome do tipo de imagem deve ter no máximo 150 caracteres.',
  })
  @ApiProperty({ maxLength: 150 })
  name: string;

  @TrimString()
  @IsString({ message: 'Descrição deve ser uma string.' })
  @IsNotEmpty({ message: 'Descrição é obrigatória.' })
  @MaxLength(2000, {
    message: 'Descrição deve ter no máximo 2000 caracteres.',
  })
  @ApiProperty({ maxLength: 2000 })
  description: string;

  @Transform(({ value }) => normalizeStringArray(value))
  @IsArray({ message: 'Dados obrigatórios devem ser um array.' })
  @ArrayMinSize(1, {
    message: 'Informe pelo menos um campo em dados obrigatórios.',
  })
  @IsString({
    each: true,
    message: 'Cada item de dados obrigatórios deve ser uma string.',
  })
  @IsNotEmpty({
    each: true,
    message: 'Dados obrigatórios não podem conter itens vazios.',
  })
  @MaxLength(100, {
    each: true,
    message: 'Cada campo deve ter no máximo 100 caracteres.',
  })
  @ApiProperty({ type: [String], example: ['filename', 'patientAge'] })
  requiredData: string[];

  @IsOptional()
  @Transform(({ value }) => normalizeStringArray(value))
  @IsArray({ message: 'Dados opcionais devem ser um array.' })
  @IsString({
    each: true,
    message: 'Cada item de dados opcionais deve ser uma string.',
  })
  @IsNotEmpty({
    each: true,
    message: 'Dados opcionais não podem conter itens vazios.',
  })
  @MaxLength(100, {
    each: true,
    message: 'Cada campo deve ter no máximo 100 caracteres.',
  })
  @ApiPropertyOptional({ type: [String], default: [] })
  optionalData?: string[];
}
