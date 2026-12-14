import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsArray,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Min,
} from 'class-validator';
import { ListQueryDto } from '../../../common/pagination/list-query';
import { TrimString } from '../../../common/validation/validation.helpers';

export class DatabaseFilterDto extends ListQueryDto {
  @IsOptional()
  @TrimString()
  @IsString()
  @MaxLength(200)
  @ApiPropertyOptional({ maxLength: 200 })
  name?: string;

  @IsOptional()
  @TrimString()
  @IsString()
  @MaxLength(200)
  @ApiPropertyOptional({ maxLength: 200 })
  description?: string;

  @IsOptional()
  @Transform(({ value }) => {
    try {
      const parsed: unknown =
        typeof value === 'string' ? JSON.parse(value) : value;
      return Array.isArray(parsed)
        ? parsed.map((entry) =>
            typeof entry === 'string' && entry.trim() ? Number(entry) : entry,
          )
        : parsed;
    } catch {
      return value;
    }
  })
  @IsArray()
  @IsInt({ each: true })
  @Min(0, { each: true })
  @ApiPropertyOptional({
    type: String,
    description: 'Array de inteiros codificado como JSON no parâmetro.',
    example: '[1,2]',
  })
  imageQuality?: number[];

  @IsOptional()
  @IsUUID('4', { message: 'Identificador do tipo de exame inválido.' })
  @ApiPropertyOptional({ format: 'uuid' })
  examTypeId?: string;

  @IsOptional()
  @TrimString()
  @IsString()
  @MaxLength(200)
  @ApiPropertyOptional({ maxLength: 200, description: 'Nome do tipo de exame.' })
  examType?: string;

  @IsOptional()
  @IsUUID('4', { message: 'Identificador do tipo de imagem inválido.' })
  @ApiPropertyOptional({ format: 'uuid' })
  imageTypeId?: string;

  @IsOptional()
  @TrimString()
  @IsString()
  @MaxLength(200)
  @ApiPropertyOptional({
    maxLength: 200,
    description: 'Nome do tipo de imagem.',
  })
  imageType?: string;
}
