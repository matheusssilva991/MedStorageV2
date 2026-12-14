import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsObject, IsOptional, Min } from 'class-validator';

export class UpdateImageDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'Qualidade deve ser um inteiro.' })
  @Min(0)
  @ApiPropertyOptional({ type: 'integer', nullable: true })
  quality?: number | null;

  @IsOptional()
  @IsObject({ message: 'Metadados devem ser um objeto JSON.' })
  @ApiPropertyOptional({ type: 'object', additionalProperties: true })
  metadata?: Record<string, unknown>;
}
