import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Min,
} from 'class-validator';
import { ListQueryDto } from '../../../common/pagination/list-query';
import { TrimString } from '../../../common/validation/validation.helpers';

export class ImageFilterDto extends ListQueryDto {
  @IsOptional()
  @IsUUID('4', { message: 'Identificador do banco inválido.' })
  @ApiPropertyOptional({ format: 'uuid' })
  databaseId?: string;

  @IsOptional()
  @IsUUID('4', { message: 'Identificador do tipo de exame inválido.' })
  @ApiPropertyOptional({ format: 'uuid' })
  examTypeId?: string;

  @IsOptional()
  @IsUUID('4', { message: 'Identificador do tipo de imagem inválido.' })
  @ApiPropertyOptional({ format: 'uuid' })
  imageTypeId?: string;

  @IsOptional()
  @TrimString()
  @IsString()
  @MaxLength(200)
  @ApiPropertyOptional({ maxLength: 200 })
  search?: string;

  @IsOptional()
  @Transform(({ value }) =>
    value === '' || value === undefined ? undefined : value,
  )
  @Type(() => Number)
  @IsInt({ message: 'Qualidade deve ser um inteiro.' })
  @Min(0)
  @ApiPropertyOptional({ type: 'integer' })
  quality?: number;
}
