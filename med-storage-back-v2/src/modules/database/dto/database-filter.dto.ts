import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsArray,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import { ListQuery } from '../../../list-query';

export class DatabaseFilterDto extends ListQuery {
  @IsString()
  @MaxLength(200)
  @IsOptional({ message: 'Nome do banco de imagens é opcional.' })
  @ApiPropertyOptional({ maxLength: 200 })
  name?: string;

  @IsString()
  @MaxLength(200)
  @IsOptional({ message: 'Descrição é opcional.' })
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
  @IsNumber({}, { each: true })
  @ApiPropertyOptional({
    type: String,
    description: 'Array de números codificado como JSON no parâmetro.',
    example: '[1,2]',
  })
  imageQuality?: number[];

  @IsString()
  @MaxLength(200)
  @IsOptional({ message: 'Nome do tipo de exame é opcional.' })
  @ApiPropertyOptional({
    maxLength: 200,
    description: 'Nome do tipo de exame.',
  })
  examType?: string;

  @IsString()
  @MaxLength(200)
  @IsOptional({ message: 'Nome do tipo de imagem é opcional.' })
  @ApiPropertyOptional({
    maxLength: 200,
    description: 'Nome do tipo de imagem.',
  })
  imageType?: string;
}
